/**
 * AMD-Accelerated Embedding Service
 * Uses onnxruntime-node with DirectML (dml) execution provider
 * to generate embeddings on AMD hardware.
 *
 * Model: all-MiniLM-L6-v2 (quantized ONNX) – 384-dim embeddings
 */

import * as path from "path";
import * as fs from "fs";
import { Readable } from "stream";
import { resolveFromBackendRoot } from "../utils/paths";

const MODEL_REPO_BASE = "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main";
const MODEL_FILES = {
  model: {
    remote: `${MODEL_REPO_BASE}/onnx/model_quantized.onnx?download=true`,
    local: "model.onnx",
  },
  vocab: {
    remote: `${MODEL_REPO_BASE}/vocab.txt?download=true`,
    local: "vocab.txt",
  },
} as const;

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface EmbeddingResult {
  embedding: number[];
  tokensProcessed: number;
  inferenceTimeMs: number;
  provider: string; // 'dml' | 'cpu'
}

// ─────────────────────────────────────────────────────────────
// Tokenizer (simple whitespace + subword)
// ─────────────────────────────────────────────────────────────

/**
 * Minimal tokenizer – splits on whitespace & punctuation, maps to vocab IDs.
 * In production you'd use a proper WordPiece tokenizer from the model's
 * tokenizer.json. This lightweight approach works for hackathon demos.
 */
class SimpleTokenizer {
  private vocabMap: Map<string, number> = new Map();
  private PAD = 0;
  private UNK = 100;
  private CLS = 101;
  private SEP = 102;
  private MAX_LENGTH = 128;

  constructor(vocabPath?: string) {
    if (vocabPath && fs.existsSync(vocabPath)) {
      const lines = fs.readFileSync(vocabPath, "utf-8").split("\n");
      lines.forEach((token, idx) => {
        this.vocabMap.set(token.trim(), idx);
      });
    }
  }

  tokenize(text: string): {
    input_ids: BigInt64Array;
    attention_mask: BigInt64Array;
    token_type_ids: BigInt64Array;
  } {
    // Lowercase + basic cleanup
    const cleaned = text
      .toLowerCase()
      .replace(/[^a-z0-9\s_.]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const words = cleaned.split(" ").slice(0, this.MAX_LENGTH - 2);
    const ids: number[] = [this.CLS];

    for (const word of words) {
      const id = this.vocabMap.get(word) ?? this.vocabMap.get(`##${word}`) ?? this.UNK;
      ids.push(id);
    }
    ids.push(this.SEP);

    // Pad to MAX_LENGTH
    while (ids.length < this.MAX_LENGTH) {
      ids.push(this.PAD);
    }

    const input_ids = new BigInt64Array(ids.map((n) => BigInt(n)));
    const attention_mask = new BigInt64Array(
      ids.map((n) => (n !== this.PAD ? BigInt(1) : BigInt(0)))
    );
    const token_type_ids = new BigInt64Array(ids.length).fill(BigInt(0));

    return { input_ids, attention_mask, token_type_ids };
  }
}

// ─────────────────────────────────────────────────────────────
// Embedding Engine
// ─────────────────────────────────────────────────────────────

export class EmbeddingService {
  private session: any = null;
  private tokenizer: SimpleTokenizer;
  private provider: string = "mock";
  private modelDir: string;
  private ort: any = null;
  private initializing: Promise<void> | null = null;

  constructor(modelDir?: string) {
    this.modelDir = modelDir || resolveFromBackendRoot("models", "minilm");
    this.tokenizer = new SimpleTokenizer(path.join(this.modelDir, MODEL_FILES.vocab.local));
  }

  /**
   * Initialize the ONNX Runtime session.
   * Tries DirectML (AMD acceleration) first, falls back to CPU.
   */
  async initialize(): Promise<void> {
    if (this.session) return;
    if (this.initializing) {
      await this.initializing;
      return;
    }

    this.initializing = this.initializeInternal();
    try {
      await this.initializing;
    } finally {
      this.initializing = null;
    }
  }

  private async initializeInternal(): Promise<void> {
    if (this.session) return;

    try {
      this.ort = require("onnxruntime-node");
    } catch {
      console.warn("[Embedding] onnxruntime-node not installed, using mock embeddings");
      this.provider = "mock";
      return;
    }

    const modelPath = path.join(this.modelDir, MODEL_FILES.model.local);

    try {
      await this.ensureModelAssets();
      this.tokenizer = new SimpleTokenizer(path.join(this.modelDir, MODEL_FILES.vocab.local));
    } catch (err) {
      console.warn("[Embedding] Could not prepare model assets, using mock embeddings");
      console.warn(err);
      this.provider = "mock";
      return;
    }

    // ── Try DirectML (AMD GPU acceleration) ──
    try {
      const dmlOptions: any = {
        executionProviders: [
          { name: "dml", deviceId: 0 },
        ],
        graphOptimizationLevel: "all",
      };
      this.session = await this.ort.InferenceSession.create(modelPath, dmlOptions);
      this.provider = "dml";
      console.log("[Embedding] ✅ Using DirectML (AMD hardware acceleration)");
      return;
    } catch (err) {
      console.warn("[Embedding] DirectML not available, trying CPU...");
    }

    // ── Fallback to CPU ──
    try {
      const cpuOptions: any = {
        executionProviders: ["cpu"],
        graphOptimizationLevel: "all",
        intraOpNumThreads: 4,
      };
      this.session = await this.ort.InferenceSession.create(modelPath, cpuOptions);
      this.provider = "cpu";
      console.log("[Embedding] ✅ Using CPU execution provider");
    } catch (err) {
      console.warn("[Embedding] ONNX model not found at", modelPath);
      console.warn("[Embedding] Using deterministic mock embeddings for demo");
      this.provider = "mock";
    }
  }

  private async ensureModelAssets(): Promise<void> {
    if (!fs.existsSync(this.modelDir)) {
      fs.mkdirSync(this.modelDir, { recursive: true });
    }

    await Promise.all(
      Object.values(MODEL_FILES).map(async ({ remote, local }) => {
        const destination = path.join(this.modelDir, local);
        if (fs.existsSync(destination) && fs.statSync(destination).size > 0) {
          return;
        }
        console.log(`[Embedding] Downloading ${local}...`);
        await this.downloadFile(remote, destination);
      })
    );
  }

  private async downloadFile(url: string, destination: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok || !response.body) {
      throw new Error(`Failed to download model asset from ${url}: ${response.status} ${response.statusText}`);
    }

    await new Promise<void>((resolve, reject) => {
      const fileStream = fs.createWriteStream(destination);
      const readable = Readable.fromWeb(response.body as globalThis.ReadableStream<Uint8Array>);
      readable.pipe(fileStream);
      readable.on("error", reject);
      fileStream.on("finish", () => resolve());
      fileStream.on("error", reject);
    });
  }

  /**
   * Generate an embedding vector for the given text.
   */
  async embed(text: string): Promise<EmbeddingResult> {
    const start = performance.now();

    if (!this.session || !this.ort) {
      // Deterministic mock embedding for demo/development
      const embedding = this.mockEmbed(text);
      return {
        embedding,
        tokensProcessed: text.split(/\s+/).length,
        inferenceTimeMs: performance.now() - start,
        provider: "mock",
      };
    }

    const { input_ids, attention_mask, token_type_ids } = this.tokenizer.tokenize(text);
    const ORT = this.ort;

    const feeds: Record<string, any> = {
      input_ids: new ORT.Tensor("int64", input_ids, [1, input_ids.length]),
      attention_mask: new ORT.Tensor("int64", attention_mask, [1, attention_mask.length]),
      token_type_ids: new ORT.Tensor("int64", token_type_ids, [1, token_type_ids.length]),
    };

    const output = await this.session.run(feeds);

    // Model output: last_hidden_state [1, seq_len, 384]
    // We mean-pool over the token dimension
    const outputName = Object.keys(output)[0];
    const data = output[outputName].data as Float32Array;
    const hiddenSize = 384;
    const seqLen = data.length / hiddenSize;

    // Count non-padded tokens for masked mean pooling
    const tokenCount = Array.from(attention_mask).filter((v) => v === BigInt(1)).length;

    const embedding = new Array(hiddenSize).fill(0);
    for (let t = 0; t < tokenCount; t++) {
      for (let d = 0; d < hiddenSize; d++) {
        embedding[d] += data[t * hiddenSize + d];
      }
    }
    for (let d = 0; d < hiddenSize; d++) {
      embedding[d] /= tokenCount;
    }

    // L2 normalize
    const norm = Math.sqrt(embedding.reduce((sum: number, v: number) => sum + v * v, 0));
    for (let d = 0; d < hiddenSize; d++) {
      embedding[d] /= norm || 1;
    }

    return {
      embedding,
      tokensProcessed: tokenCount,
      inferenceTimeMs: performance.now() - start,
      provider: this.provider,
    };
  }

  /**
   * Batch embed multiple texts.
   */
  async embedBatch(texts: string[]): Promise<EmbeddingResult[]> {
    const results: EmbeddingResult[] = [];
    for (const text of texts) {
      results.push(await this.embed(text));
    }
    return results;
  }

  /**
   * Deterministic mock embedding based on text content.
   * Uses position-independent word hashing + bigram features
   * so that similar text produces similar vectors (bag-of-words style).
   */
  private mockEmbed(text: string): number[] {
    const DIM = 384;
    const embedding = new Array(DIM).fill(0);

    // Normalize: lowercase, strip punctuation, split into words
    const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
    const words = clean.split(/\s+/).filter(w => w.length > 0);

    // ── Unigram features (position-independent) ──
    for (const word of words) {
      // Hash each word to 3 dimensions (spread activation)
      const h1 = this.stableHash(word) % DIM;
      const h2 = this.stableHash(word + '_2') % DIM;
      const h3 = this.stableHash(word + '_3') % DIM;
      const weight = 1.0 / Math.sqrt(words.length || 1);
      embedding[h1] += weight;
      embedding[h2] += weight * 0.7;
      embedding[h3] += weight * 0.4;

      // Also hash character trigrams within each word for partial matching
      for (let c = 0; c <= word.length - 3; c++) {
        const tri = word.substring(c, c + 3);
        const tIdx = this.stableHash(tri) % DIM;
        embedding[tIdx] += weight * 0.3;
      }
    }

    // ── Bigram features (word pairs, position-independent) ──
    for (let i = 0; i < words.length - 1; i++) {
      const bigram = words[i] + ' ' + words[i + 1];
      const bIdx = this.stableHash(bigram) % DIM;
      const weight = 0.5 / Math.sqrt(words.length || 1);
      embedding[bIdx] += weight;
    }

    // ── Keyword boost: common code-related terms get extra signal ──
    const keywords = [
      'function', 'class', 'const', 'let', 'var', 'return', 'import', 'export',
      'async', 'await', 'interface', 'type', 'if', 'else', 'for', 'while',
      'carbon', 'energy', 'saved', 'savings', 'privacy', 'cloud', 'local',
      'search', 'embed', 'vector', 'index', 'query', 'code', 'file', 'scan',
      'parse', 'chunk', 'calculate', 'cost', 'watt', 'power', 'amd',
      'leaves', 'laptop', 'never', 'intelligence',
    ];
    for (const word of words) {
      if (keywords.includes(word)) {
        const kIdx = this.stableHash('kw_' + word) % DIM;
        embedding[kIdx] += 2.0 / Math.sqrt(words.length || 1);
      }
    }

    // L2 normalize
    const norm = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
    if (norm > 0) {
      for (let d = 0; d < DIM; d++) {
        embedding[d] /= norm;
      }
    }

    return embedding;
  }

  /**
   * Stable hash: same string always produces the same positive integer.
   * Uses DJB2 hash algorithm.
   */
  private stableHash(str: string): number {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash + str.charCodeAt(i)) & 0x7fffffff;
    }
    return hash;
  }

  getProvider(): string {
    return this.provider;
  }
}

// Singleton
let _instance: EmbeddingService | null = null;
export function getEmbeddingService(modelDir?: string): EmbeddingService {
  if (!_instance) {
    _instance = new EmbeddingService(modelDir);
  }
  return _instance;
}
