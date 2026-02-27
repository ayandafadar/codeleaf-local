/**
 * Express API Routes for EcoSync CodeSense
 * Provides endpoints for indexing repositories and performing semantic search.
 */

import { Router, Request, Response } from "express";
import { scanRepository } from "../services/scanner";
import { getEmbeddingService } from "../services/embedding";
import { getVectorStore } from "../services/vectorStore";
import { calculateCarbonSavings, carbonSummaryText } from "../services/carbon";

const router = Router();

// ─────────────────────────────────────────────────────────────
// State tracking
// ─────────────────────────────────────────────────────────────

let indexingState: {
  isIndexing: boolean;
  progress: number;
  total: number;
  currentFile: string;
  error?: string;
} = {
  isIndexing: false,
  progress: 0,
  total: 0,
  currentFile: "",
};

let queryCounter = 0;

// ─────────────────────────────────────────────────────────────
// POST /api/index — Index a repository
// ─────────────────────────────────────────────────────────────

router.post("/index", async (req: Request, res: Response) => {
  const { directory } = req.body;

  if (!directory) {
    return res.status(400).json({ error: "Missing 'directory' field" });
  }

  if (indexingState.isIndexing) {
    return res.status(409).json({
      error: "Indexing already in progress",
      progress: indexingState,
    });
  }

  try {
    indexingState = {
      isIndexing: true,
      progress: 0,
      total: 0,
      currentFile: "Scanning...",
    };

    // Step 1: Scan repository
    console.log(`\n[API] Indexing repository: ${directory}`);
    const { chunks, stats } = await scanRepository(directory);
    indexingState.total = chunks.length;

    if (chunks.length === 0) {
      indexingState.isIndexing = false;
      return res.json({
        success: true,
        message: "No code chunks found in directory",
        stats,
      });
    }

    // Step 2: Generate embeddings
    const embeddingService = getEmbeddingService();
    await embeddingService.initialize();

    const embeddings: number[][] = [];
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      indexingState.progress = i + 1;
      indexingState.currentFile = chunk.relativePath;

      // Embed the code + metadata as context
      const textToEmbed = [
        `${chunk.type} ${chunk.name}`,
        `file: ${chunk.relativePath}`,
        chunk.code.slice(0, 512), // Limit code length for embedding
      ].join("\n");

      const result = await embeddingService.embed(textToEmbed);
      embeddings.push(result.embedding);

      // Log progress every 50 chunks
      if ((i + 1) % 50 === 0) {
        console.log(
          `[API] Embedded ${i + 1}/${chunks.length} chunks (provider: ${result.provider})`
        );
      }
    }

    // Step 3: Store in vector DB
    const vectorStore = getVectorStore();
    await vectorStore.initialize();
    const { indexed } = await vectorStore.indexChunks(chunks, embeddings);

    indexingState.isIndexing = false;
    indexingState.currentFile = "Done";

    const response = {
      success: true,
      stats: {
        ...stats,
        indexed,
        provider: embeddingService.getProvider(),
      },
      carbon: calculateCarbonSavings(chunks.length, chunks.length),
    };

    console.log(`[API] ✅ Indexing complete: ${indexed} chunks indexed`);
    return res.json(response);
  } catch (err: any) {
    indexingState.isIndexing = false;
    indexingState.error = err.message;
    console.error("[API] Indexing error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/index/status — Check indexing progress
// ─────────────────────────────────────────────────────────────

router.get("/index/status", async (_req: Request, res: Response) => {
  const vectorStore = getVectorStore();
  try {
    await vectorStore.initialize();
    const stats = await vectorStore.getStats();
    return res.json({
      ...indexingState,
      indexed: stats.totalVectors,
    });
  } catch {
    return res.json({ ...indexingState, indexed: 0 });
  }
});

// ─────────────────────────────────────────────────────────────
// POST /api/search — Semantic code search
// ─────────────────────────────────────────────────────────────

router.post("/search", async (req: Request, res: Response) => {
  const { query, topK = 10, language, type } = req.body;

  if (!query) {
    return res.status(400).json({ error: "Missing 'query' field" });
  }

  try {
    const start = performance.now();

    // Step 1: Embed the query
    const embeddingService = getEmbeddingService();
    await embeddingService.initialize();
    const queryEmbedding = await embeddingService.embed(query);

    // Step 2: Vector search — fetch ALL candidates for hybrid re-ranking
    const vectorStore = getVectorStore();
    await vectorStore.initialize();
    const stats = await vectorStore.getStats();
    const candidateCount = Math.max(stats.totalVectors, 100); // Score ALL chunks
    const vectorResults = await vectorStore.search(queryEmbedding.embedding, candidateCount, {
      language,
      type,
    });

    // Use vector results directly as candidates (we're fetching all)
    const allCandidates = vectorResults;

    // Step 3: Hybrid re-ranking — combine vector similarity with keyword matching
    const queryWords = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w: string) => w.length > 2);
    const queryWordSet = new Set(queryWords);

    const hybridResults = allCandidates.map((r) => {
      const codeText = (r.chunk.code + " " + r.chunk.name + " " + r.chunk.summary)
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ");
      const codeWords = codeText.split(/\s+/).filter((w: string) => w.length > 2);
      const codeWordSet = new Set(codeWords);

      // Keyword overlap score (Jaccard-like)
      let matchedWords = 0;
      let matchedChars = 0;
      for (const qw of queryWordSet) {
        if (codeWordSet.has(qw)) {
          matchedWords++;
        }
        // Also check substring matches for partial word matching
        for (const cw of codeWords) {
          if (cw.includes(qw) || qw.includes(cw)) {
            matchedChars += Math.min(qw.length, cw.length);
            break;
          }
        }
      }

      const keywordScore = queryWordSet.size > 0
        ? (matchedWords / queryWordSet.size) * 0.5 +
          (matchedChars / (query.length || 1)) * 0.3
        : 0;

      // Exact substring match bonus (for literal text search)
      const queryLower = query.toLowerCase();
      const codeLower = r.chunk.code.toLowerCase();
      let substringBonus = 0;

      // Check for long substring matches
      const queryPhrases = queryLower.split(/[.!?,;]+/).map((s: string) => s.trim()).filter((s: string) => s.length > 10);
      for (const phrase of queryPhrases) {
        if (codeLower.includes(phrase)) {
          substringBonus += 0.5;
        }
        // Also check shorter fragments (5+ word sequences)
        const phraseWords = phrase.split(/\s+/);
        for (let len = Math.min(5, phraseWords.length); len >= 3; len--) {
          for (let start = 0; start <= phraseWords.length - len; start++) {
            const fragment = phraseWords.slice(start, start + len).join(" ");
            if (codeLower.includes(fragment)) {
              substringBonus += 0.1 * (len / 5);
            }
          }
        }
      }

      // Combined score: vector similarity + keyword boost + substring bonus
      const vectorScore = Math.max(r.score, 0); // clamp negatives
      const hybridScore = vectorScore * 0.3 + keywordScore * 0.4 + Math.min(substringBonus, 1.0) * 0.3;

      return {
        ...r,
        score: hybridScore,
        _keywordScore: keywordScore,
        _substringBonus: substringBonus,
        _vectorScore: r.score,
      };
    });

    // Re-sort by hybrid score
    hybridResults.sort((a, b) => b.score - a.score);
    const finalResults = hybridResults.slice(0, topK);

    const searchTimeMs = performance.now() - start;
    queryCounter++;

    // Step 4: Carbon savings for this session
    const carbon = calculateCarbonSavings(
      queryCounter,
      0,
      queryEmbedding.inferenceTimeMs
    );

    return res.json({
      results: finalResults.map((r) => ({
        ...r.chunk,
        score: Math.round(r.score * 1000) / 1000,
        distance: Math.round(r._distance * 1000) / 1000,
      })),
      meta: {
        query,
        totalResults: finalResults.length,
        searchTimeMs: Math.round(searchTimeMs * 100) / 100,
        inferenceTimeMs: Math.round(queryEmbedding.inferenceTimeMs * 100) / 100,
        provider: queryEmbedding.provider,
        totalQueries: queryCounter,
      },
      carbon: {
        savedPercent: carbon.energySavedPercent,
        savedCarbonG: carbon.carbonSavedG,
        localLatencyMs: carbon.localLatencyMs,
        cloudLatencyMs: carbon.cloudLatencyMs,
        offline: true,
      },
    });
  } catch (err: any) {
    console.error("[API] Search error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /api/carbon — Full carbon report
// ─────────────────────────────────────────────────────────────

router.get("/carbon", async (_req: Request, res: Response) => {
  const report = calculateCarbonSavings(queryCounter);
  return res.json({
    report,
    summary: carbonSummaryText(report),
  });
});

// ─────────────────────────────────────────────────────────────
// GET /api/health — Health check
// ─────────────────────────────────────────────────────────────

router.get("/health", async (_req: Request, res: Response) => {
  const embeddingService = getEmbeddingService();
  const vectorStore = getVectorStore();

  let indexStats = { totalVectors: 0, tableName: "", dbPath: "" };
  try {
    await vectorStore.initialize();
    indexStats = await vectorStore.getStats();
  } catch {}

  return res.json({
    status: "healthy",
    service: "EcoSync CodeSense",
    version: "1.0.0",
    provider: embeddingService.getProvider(),
    indexed: indexStats.totalVectors,
    totalQueries: queryCounter,
    offline: true,
    timestamp: new Date().toISOString(),
  });
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/index — Clear the index
// ─────────────────────────────────────────────────────────────

router.delete("/index", async (_req: Request, res: Response) => {
  try {
    const vectorStore = getVectorStore();
    await vectorStore.initialize();
    await vectorStore.clear();
    queryCounter = 0;
    return res.json({ success: true, message: "Index cleared" });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
