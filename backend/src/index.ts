/**
 * EcoSync CodeSense — Backend Entry Point
 * AMD-accelerated local semantic code search engine.
 *
 * "Your code never leaves your laptop. No cloud costs,
 *  no privacy leaks, and 80% less energy than a cloud LLM."
 */

import express from "express";
import cors from "cors";
import apiRoutes from "./routes/api";

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ──────────────────────────────────────────────

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "50mb" }));

// ─── Routes ─────────────────────────────────────────────────

app.use("/api", apiRoutes);

// ─── Landing ────────────────────────────────────────────────

app.get("/", (_req, res) => {
  res.json({
    name: "EcoSync CodeSense",
    tagline: "AMD-accelerated local semantic code search",
    version: "1.0.0",
    endpoints: {
      "POST /api/index": "Index a repository (body: { directory: string })",
      "GET  /api/index/status": "Check indexing progress",
      "POST /api/search": "Semantic code search (body: { query: string, topK?: number })",
      "GET  /api/carbon": "View carbon savings report",
      "GET  /api/health": "Health check",
      "DELETE /api/index": "Clear the index",
    },
    offline: true,
    privacy: "Your code never leaves your device.",
  });
});

// ─── Start ──────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════════════╗
  ║                                                       ║
  ║     🌿 EcoSync CodeSense                              ║
  ║     AMD-Accelerated Local Semantic Code Search        ║
  ║                                                       ║
  ║     Server running on http://localhost:${PORT}           ║
  ║     100% Offline • Zero Cloud Costs • Private         ║
  ║                                                       ║
  ╚═══════════════════════════════════════════════════════╝
  `);
});

export default app;
