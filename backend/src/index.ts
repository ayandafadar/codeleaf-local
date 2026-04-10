/**
 * CodeLeaf Local — Backend Entry Point
 * AMD-accelerated local semantic code search engine.
 *
 * "Your code never leaves your laptop. No cloud costs,
 *  no privacy leaks, and 80% less energy than a cloud LLM."
 */

import express from "express";
import cors from "cors";
import * as fs from "fs";
import * as path from "path";
import apiRoutes from "./routes/api";
import { resolveFromWorkspaceRoot } from "./utils/paths";

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || "development";

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// ─── Middleware ──────────────────────────────────────────────

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
  })
);
app.use(express.json({ limit: "50mb" }));

// ─── Routes ─────────────────────────────────────────────────

app.use("/api", apiRoutes);

if (NODE_ENV === "production") {
  const frontendDistDir = resolveFromWorkspaceRoot("frontend", "dist");
  const indexHtmlPath = path.join(frontendDistDir, "index.html");

  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(frontendDistDir));

    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      return res.sendFile(indexHtmlPath);
    });
  } else {
    console.warn(
      `[Server] Frontend build not found at ${frontendDistDir}. Build frontend before starting production server.`
    );
  }
}

// ─── Landing ────────────────────────────────────────────────

app.get("/", (_req, res) => {
  res.json({
    name: "CodeLeaf Local",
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
  ║     🌿 CodeLeaf Local                                 ║
  ║     AMD-Accelerated Local Semantic Code Search        ║
  ║                                                       ║
  ║     Server running on http://localhost:${PORT}           ║
  ║     100% Offline • Zero Cloud Costs • Private         ║
  ║                                                       ║
  ╚═══════════════════════════════════════════════════════╝
  `);
});

export default app;
