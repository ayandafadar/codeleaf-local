/**
 * Repository Scanner Service
 * Recursively scans a folder, uses Tree-sitter to identify functions/classes,
 * and prepares them as text chunks for embedding.
 */

import * as fs from "fs";
import * as path from "path";
import { glob } from "glob";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface CodeChunk {
  id: string;
  filePath: string;
  relativePath: string;
  language: string;
  type: "function" | "class" | "method" | "module";
  name: string;
  code: string;
  startLine: number;
  endLine: number;
  summary: string; // human-readable label for UI
}

// ─────────────────────────────────────────────────────────────
// Language configuration
// ─────────────────────────────────────────────────────────────

const LANGUAGE_MAP: Record<string, { extensions: string[]; nodeTypes: string[] }> = {
  javascript: {
    extensions: [".js", ".jsx", ".mjs"],
    nodeTypes: [
      "function_declaration",
      "arrow_function",
      "function_expression",
      "class_declaration",
      "method_definition",
      "export_statement",
    ],
  },
  typescript: {
    extensions: [".ts"],
    nodeTypes: [
      "function_declaration",
      "arrow_function",
      "function_expression",
      "class_declaration",
      "method_definition",
      "export_statement",
      "interface_declaration",
      "type_alias_declaration",
    ],
  },
  tsx: {
    extensions: [".tsx"],
    nodeTypes: [
      "function_declaration",
      "arrow_function",
      "function_expression",
      "class_declaration",
      "method_definition",
      "export_statement",
      "interface_declaration",
      "type_alias_declaration",
    ],
  },
  python: {
    extensions: [".py"],
    nodeTypes: ["function_definition", "class_definition", "decorated_definition"],
  },
};

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "__pycache__",
  ".next",
  ".venv",
  "venv",
  ".cache",
  "coverage",
  ".nyc_output",
]);

// ─────────────────────────────────────────────────────────────
// Tree-sitter helpers
// ─────────────────────────────────────────────────────────────

let Parser: any = null;
const parsersCache: Record<string, any> = {};

async function getParser(language: string): Promise<any> {
  if (parsersCache[language]) return parsersCache[language];

  try {
    if (!Parser) {
      Parser = require("tree-sitter");
    }

    const parser = new Parser();
    let lang: any;

    switch (language) {
      case "javascript":
        lang = require("tree-sitter-javascript");
        break;
      case "typescript":
        lang = require("tree-sitter-typescript").typescript;
        break;
      case "tsx":
        lang = require("tree-sitter-typescript").tsx;
        break;
      case "python":
        lang = require("tree-sitter-python");
        break;
      default:
        return null;
    }

    parser.setLanguage(lang);
    parsersCache[language] = parser;
    return parser;
  } catch (err) {
    console.warn(`[Scanner] Tree-sitter parser for ${language} not available, using fallback chunking`);
    return null;
  }
}

function extractNodeName(node: any, source: string): string {
  // Try to find a name child node
  const nameNode =
    node.childForFieldName?.("name") ||
    node.childForFieldName?.("declarator") ||
    null;

  if (nameNode) return nameNode.text;

  // For arrow functions assigned to const/let/var
  if (node.parent?.type === "variable_declarator") {
    const id = node.parent.childForFieldName?.("name");
    if (id) return id.text;
  }

  // For export statements, dig into the declaration
  if (node.type === "export_statement") {
    const declaration = node.childForFieldName?.("declaration");
    if (declaration) {
      const inner = declaration.childForFieldName?.("name");
      if (inner) return inner.text;
    }
  }

  return "<anonymous>";
}

function classifyNodeType(nodeType: string): CodeChunk["type"] {
  if (nodeType.includes("class")) return "class";
  if (nodeType.includes("method")) return "method";
  if (
    nodeType.includes("function") ||
    nodeType.includes("arrow")
  )
    return "function";
  return "function";
}

function walkTree(node: any, targetTypes: string[], results: any[]): void {
  if (targetTypes.includes(node.type)) {
    results.push(node);
    // Don't descend into children of matched nodes to avoid
    // extracting tiny nested callbacks inside component functions.
    // Instead, if the matched node is large, we'll break it up separately.
    return;
  }
  for (let i = 0; i < node.childCount; i++) {
    walkTree(node.child(i), targetTypes, results);
  }
}

// ─────────────────────────────────────────────────────────────
// Fallback chunking (when tree-sitter is unavailable)
// ─────────────────────────────────────────────────────────────

function fallbackChunk(
  content: string,
  filePath: string,
  relativePath: string,
  language: string
): CodeChunk[] {
  const chunks: CodeChunk[] = [];
  const lines = content.split("\n");
  const CHUNK_SIZE = 30; // lines per chunk

  for (let i = 0; i < lines.length; i += CHUNK_SIZE) {
    const slice = lines.slice(i, i + CHUNK_SIZE);
    const code = slice.join("\n").trim();
    if (code.length < 10) continue;

    chunks.push({
      id: `${relativePath}:${i + 1}-${i + slice.length}`,
      filePath,
      relativePath,
      language,
      type: "module",
      name: `${path.basename(filePath)}:L${i + 1}`,
      code,
      startLine: i + 1,
      endLine: i + slice.length,
      summary: `${relativePath} lines ${i + 1}-${i + slice.length}`,
    });
  }

  return chunks;
}

// ─────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────

export function detectLanguage(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  for (const [lang, cfg] of Object.entries(LANGUAGE_MAP)) {
    if (cfg.extensions.includes(ext)) return lang;
  }
  return null;
}

export async function parseFile(
  filePath: string,
  rootDir: string
): Promise<CodeChunk[]> {
  const language = detectLanguage(filePath);
  if (!language) return [];

  const content = fs.readFileSync(filePath, "utf-8");
  if (content.length === 0) return [];

  const relativePath = path.relative(rootDir, filePath).replace(/\\/g, "/");
  const parser = await getParser(language);

  if (!parser) {
    return fallbackChunk(content, filePath, relativePath, language);
  }

  const tree = parser.parse(content);
  const nodeTypes = LANGUAGE_MAP[language].nodeTypes;
  const matchedNodes: any[] = [];
  walkTree(tree.rootNode, nodeTypes, matchedNodes);

  if (matchedNodes.length === 0) {
    return fallbackChunk(content, filePath, relativePath, language);
  }

  const chunks: CodeChunk[] = [];

  for (const node of matchedNodes) {
    const name = extractNodeName(node, content);
    const code = node.text as string;
    const startLine = node.startPosition.row + 1;
    const endLine = node.endPosition.row + 1;
    const type = classifyNodeType(node.type);
    const lineCount = endLine - startLine + 1;

    // Always add the full chunk
    chunks.push({
      id: `${relativePath}:${type}:${name}:${startLine}`,
      filePath,
      relativePath,
      language,
      type,
      name,
      code,
      startLine,
      endLine,
      summary: `${type} ${name} in ${relativePath}:${startLine}`,
    });

    // For large chunks (>80 lines), also create overlapping sub-chunks
    // so that text deep within long components is still searchable
    if (lineCount > 80) {
      const codeLines = code.split("\n");
      const SUB_SIZE = 40;
      const OVERLAP = 10;
      for (let offset = SUB_SIZE; offset < codeLines.length; offset += SUB_SIZE - OVERLAP) {
        const subLines = codeLines.slice(offset, offset + SUB_SIZE);
        const subCode = subLines.join("\n").trim();
        if (subCode.length < 20) continue;

        const subStart = startLine + offset;
        const subEnd = Math.min(startLine + offset + subLines.length - 1, endLine);
        chunks.push({
          id: `${relativePath}:${type}:${name}:${subStart}`,
          filePath,
          relativePath,
          language,
          type,
          name: `${name}:L${subStart}`,
          code: subCode,
          startLine: subStart,
          endLine: subEnd,
          summary: `${type} ${name} in ${relativePath}:${subStart}-${subEnd}`,
        });
      }
    }
  }

  return chunks;
}

export async function scanRepository(rootDir: string): Promise<{
  chunks: CodeChunk[];
  stats: { totalFiles: number; totalChunks: number; languages: Record<string, number> };
}> {
  const absoluteRoot = path.resolve(rootDir);

  if (!fs.existsSync(absoluteRoot)) {
    throw new Error(`Directory does not exist: ${absoluteRoot}`);
  }

  // Collect all supported extensions
  const allExtensions = Object.values(LANGUAGE_MAP).flatMap((cfg) => cfg.extensions);
  const patterns = allExtensions.map((ext) => `**/*${ext}`);

  // Use glob to find files
  const files: string[] = [];
  for (const pattern of patterns) {
    const matched = await glob(pattern, {
      cwd: absoluteRoot,
      absolute: true,
      ignore: [...IGNORED_DIRS].map((d) => `**/${d}/**`),
      nodir: true,
    });
    files.push(...matched);
  }

  // De-duplicate
  const uniqueFiles = [...new Set(files)];
  console.log(`[Scanner] Found ${uniqueFiles.length} source files in ${absoluteRoot}`);

  const allChunks: CodeChunk[] = [];
  const languageCounts: Record<string, number> = {};

  for (const file of uniqueFiles) {
    try {
      const chunks = await parseFile(file, absoluteRoot);
      allChunks.push(...chunks);

      const lang = detectLanguage(file);
      if (lang) {
        languageCounts[lang] = (languageCounts[lang] || 0) + 1;
      }
    } catch (err) {
      console.warn(`[Scanner] Failed to parse ${file}:`, err);
    }
  }

  console.log(`[Scanner] Extracted ${allChunks.length} code chunks`);

  return {
    chunks: allChunks,
    stats: {
      totalFiles: uniqueFiles.length,
      totalChunks: allChunks.length,
      languages: languageCounts,
    },
  };
}
