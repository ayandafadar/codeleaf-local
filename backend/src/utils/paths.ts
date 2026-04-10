import * as path from "path";

// Resolves to the backend project root in both ts-node (src/*) and compiled (dist/*) runs.
const BACKEND_ROOT = path.resolve(__dirname, "..", "..");

export function resolveFromBackendRoot(...parts: string[]): string {
  return path.join(BACKEND_ROOT, ...parts);
}

export function resolveFromWorkspaceRoot(...parts: string[]): string {
  return path.resolve(BACKEND_ROOT, "..", ...parts);
}
