import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WORKSPACE_MARKER = "pnpm-workspace.yaml";

/** Walk upward from a module URL until the monorepo root is found. */
export function resolveRepoRoot(fromUrl: string = import.meta.url): string {
  let dir = path.dirname(fileURLToPath(fromUrl));
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, WORKSPACE_MARKER))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  throw new Error("Could not find monorepo root (missing pnpm-workspace.yaml)");
}
