/**
 * LanceDB Vector Store Service
 * Manages local vector storage and similarity search for code chunks.
 */

import * as path from "path";
import * as fs from "fs";
import type { CodeChunk } from "./scanner";
import { resolveFromBackendRoot } from "../utils/paths";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface SearchResult {
  chunk: CodeChunk;
  score: number;
  _distance: number;
}

export interface IndexStats {
  totalVectors: number;
  tableName: string;
  dbPath: string;
  provider: string | null;
  createdAt: string | null;
  needsReindex: boolean;
}

interface IndexMetadata {
  provider: string;
  createdAt: string;
  indexedCount: number;
}

// ─────────────────────────────────────────────────────────────
// Vector Store
// ─────────────────────────────────────────────────────────────

export class VectorStore {
  private db: any = null;
  private table: any = null;
  private dbPath: string;
  private tableName: string;
  private metadataPath: string;
  private lancedb: any = null;

  constructor(dbPath?: string, tableName?: string) {
    this.dbPath = dbPath || resolveFromBackendRoot("data", "codeleaf-local.lance");
    this.tableName = tableName || "code_chunks";
    this.metadataPath = path.join(path.dirname(this.dbPath), `${this.tableName}.metadata.json`);
  }

  async initialize(): Promise<void> {
    if (this.db) return;

    try {
      this.lancedb = await import("@lancedb/lancedb");
    } catch {
      console.warn("[VectorStore] @lancedb/lancedb not installed, using in-memory fallback");
      return;
    }

    // Ensure data directory exists
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = await this.lancedb.connect(this.dbPath);
    console.log(`[VectorStore] ✅ Connected to LanceDB at ${this.dbPath}`);

    // Check if table already exists
    try {
      const tables = await this.db.tableNames();
      if (tables.includes(this.tableName)) {
        this.table = await this.db.openTable(this.tableName);
        const count = await this.table.countRows();
        console.log(`[VectorStore] Loaded existing table '${this.tableName}' with ${count} rows`);
      }
    } catch (err) {
      console.warn("[VectorStore] Could not check existing tables:", err);
    }
  }

  /**
   * Index code chunks with their embedding vectors.
   */
  async indexChunks(
    chunks: CodeChunk[],
    embeddings: number[][],
    metadata?: { provider?: string }
  ): Promise<{ indexed: number }> {
    if (!this.db) {
      // In-memory fallback
      this.inMemoryStore = chunks.map((chunk, i) => ({
        ...chunk,
        vector: embeddings[i],
      }));
      this.writeMetadata({
        provider: metadata?.provider || "mock",
        createdAt: new Date().toISOString(),
        indexedCount: chunks.length,
      });
      console.log(`[VectorStore] Stored ${chunks.length} chunks in memory`);
      return { indexed: chunks.length };
    }

    // Prepare records for LanceDB — vectors must be plain number arrays
    const records = chunks.map((chunk, i) => ({
      id: chunk.id,
      vector: Array.from(embeddings[i]),
      filePath: chunk.filePath,
      relativePath: chunk.relativePath,
      language: chunk.language,
      type: chunk.type,
      name: chunk.name,
      code: chunk.code,
      startLine: chunk.startLine,
      endLine: chunk.endLine,
      summary: chunk.summary,
    }));

    // Drop existing table and create new one
    try {
      const tables = await this.db.tableNames();
      if (tables.includes(this.tableName)) {
        await this.db.dropTable(this.tableName);
      }
    } catch {}

    this.table = await this.db.createTable(this.tableName, records);
    this.writeMetadata({
      provider: metadata?.provider || "mock",
      createdAt: new Date().toISOString(),
      indexedCount: records.length,
    });
    console.log(`[VectorStore] ✅ Indexed ${records.length} code chunks`);

    return { indexed: records.length };
  }

  /**
   * Perform vector similarity search.
   */
  async search(
    queryVector: number[],
    topK: number = 10,
    filter?: { language?: string; type?: string }
  ): Promise<SearchResult[]> {
    if (!this.table && !this.inMemoryStore) {
      throw new Error("No index loaded. Please index a repository first.");
    }

    // ── In-memory fallback (cosine similarity) ──
    if (!this.table) {
      return this.inMemorySearch(queryVector, topK, filter);
    }

    // ── LanceDB vector search ──
    let query = this.table
      .vectorSearch(Array.from(queryVector))
      .limit(topK);

    // Apply filters if provided
    if (filter?.language) {
      query = query.where(`language = '${filter.language}'`);
    }
    if (filter?.type) {
      query = query.where(`type = '${filter.type}'`);
    }

    const results = await query.toArray();

    return results.map((row: any) => ({
      chunk: {
        id: row.id,
        filePath: row.filePath,
        relativePath: row.relativePath,
        language: row.language,
        type: row.type,
        name: row.name,
        code: row.code,
        startLine: row.startLine,
        endLine: row.endLine,
        summary: row.summary,
      },
      score: 1 - (row._distance || 0), // Convert distance to similarity
      _distance: row._distance || 0,
    }));
  }

  /**
   * Get index statistics.
   */
  async getStats(): Promise<IndexStats> {
    let totalVectors = 0;

    if (this.table) {
      totalVectors = await this.table.countRows();
    } else if (this.inMemoryStore) {
      totalVectors = this.inMemoryStore.length;
    }

    const metadata = this.readMetadata();
    const needsReindex = totalVectors > 0 && (!metadata || metadata.provider === "mock");

    return {
      totalVectors,
      tableName: this.tableName,
      dbPath: this.dbPath,
      provider: metadata?.provider || null,
      createdAt: metadata?.createdAt || null,
      needsReindex,
    };
  }

  /**
   * Clear the entire index.
   */
  async clear(): Promise<void> {
    if (this.db) {
      try {
        const tables = await this.db.tableNames();
        if (tables.includes(this.tableName)) {
          await this.db.dropTable(this.tableName);
        }
      } catch {}
    }
    this.table = null;
    this.inMemoryStore = [];
    if (fs.existsSync(this.metadataPath)) {
      fs.unlinkSync(this.metadataPath);
    }
  }

  /**
   * Get all chunk records for full-text search.
   */
  async getAllChunks(): Promise<CodeChunk[]> {
    if (this.table) {
      const rows = await this.table.query().limit(10000).toArray();
      return rows.map((row: any) => ({
        id: row.id,
        filePath: row.filePath,
        relativePath: row.relativePath,
        language: row.language,
        type: row.type,
        name: row.name,
        code: row.code,
        startLine: row.startLine,
        endLine: row.endLine,
        summary: row.summary,
      }));
    }
    if (this.inMemoryStore) {
      return this.inMemoryStore.map(({ vector, ...chunk }) => chunk);
    }
    return [];
  }

  // ── In-memory search fallback ──

  private inMemoryStore: Array<CodeChunk & { vector: number[] }> = [];

  private inMemorySearch(
    queryVector: number[],
    topK: number,
    filter?: { language?: string; type?: string }
  ): SearchResult[] {
    let candidates = this.inMemoryStore;

    if (filter?.language) {
      candidates = candidates.filter((c) => c.language === filter.language);
    }
    if (filter?.type) {
      candidates = candidates.filter((c) => c.type === filter.type);
    }

    const scored = candidates.map((item) => {
      const similarity = this.cosineSimilarity(queryVector, item.vector);
      return {
        chunk: {
          id: item.id,
          filePath: item.filePath,
          relativePath: item.relativePath,
          language: item.language,
          type: item.type,
          name: item.name,
          code: item.code,
          startLine: item.startLine,
          endLine: item.endLine,
          summary: item.summary,
        } as CodeChunk,
        score: similarity,
        _distance: 1 - similarity,
      };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    let dot = 0,
      normA = 0,
      normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
  }

  private readMetadata(): IndexMetadata | null {
    try {
      if (!fs.existsSync(this.metadataPath)) {
        return null;
      }
      return JSON.parse(fs.readFileSync(this.metadataPath, "utf-8")) as IndexMetadata;
    } catch {
      return null;
    }
  }

  private writeMetadata(metadata: IndexMetadata): void {
    const dir = path.dirname(this.metadataPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.metadataPath, JSON.stringify(metadata, null, 2), "utf-8");
  }
}

// Singleton
let _instance: VectorStore | null = null;
export function getVectorStore(dbPath?: string): VectorStore {
  if (!_instance) {
    _instance = new VectorStore(dbPath);
  }
  return _instance;
}
