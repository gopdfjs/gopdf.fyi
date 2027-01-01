import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveRepoRoot } from "./resolve-repo-root.js";

const IGNORED_SPECS = new Set([
  "vitest",
  "fs",
  "path",
  "node:assert",
  "node:fs",
  "node:path",
  "node:url",
  "node:buffer",
  "node:stream",
  "node:crypto",
  "node:util",
]);

const DEP_SECTIONS = ["dependencies", "devDependencies", "peerDependencies"] as const;

const WORKSPACE_DIRS = ["packages", "tools"] as const;
const SRC_DIR = "src";

function listTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...listTsFiles(entryPath));
    } else if (ent.name.endsWith(".ts") || ent.name.endsWith(".tsx")) {
      out.push(entryPath);
    }
  }
  return out;
}

function extractImportSpecs(source: string): Set<string> {
  const specs = new Set<string>();
  for (const match of source.matchAll(/\bfrom\s+["']([^"']+)["']/g)) {
    specs.add(match[1]);
  }
  for (const match of source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']/g)) {
    specs.add(match[1]);
  }
  return specs;
}

function toPackageName(spec: string): string | null {
  if (spec.startsWith(".")) return null;
  if (spec.startsWith("@/")) return null;
  if (IGNORED_SPECS.has(spec)) return null;
  if (spec.startsWith("node:")) return null;
  if (spec.startsWith("@")) {
    const parts = spec.split("/");
    if (parts.length < 2) return spec;
    return `${parts[0]}/${parts[1]}`;
  }
  return spec.split("/")[0];
}

function declaredDeps(pkgJson: Record<string, Record<string, string>>): Set<string> {
  const names = new Set<string>();
  for (const section of DEP_SECTIONS) {
    const block = pkgJson[section];
    if (block) {
      for (const name of Object.keys(block)) {
        names.add(name);
      }
    }
  }
  return names;
}

/**
 * Ensures each workspace package declares every external import in package.json.
 * @returns exit code (0 = OK, 1 = missing deps)
 */
export function runCheckDeps(root: string = resolveRepoRoot()): number {
  let failed = false;

  for (const workspaceDir of WORKSPACE_DIRS) {
    const parentDir = join(root, workspaceDir);
    if (!existsSync(parentDir)) continue;

    for (const ent of readdirSync(parentDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;

      const pkgDir = join(parentDir, ent.name);
      const pkgJsonPath = join(pkgDir, "package.json");
      if (!existsSync(pkgJsonPath)) continue;

      const pkgJson = JSON.parse(readFileSync(pkgJsonPath, "utf8")) as Record<
        string,
        Record<string, string>
      >;
      const pkgName = (pkgJson.name as string | undefined) ?? ent.name;
      const srcDir = join(pkgDir, SRC_DIR);
      if (!existsSync(srcDir)) continue;

      const declared = declaredDeps(pkgJson);
      const used = new Map<string, string>();

      for (const file of listTsFiles(srcDir)) {
        const source = readFileSync(file, "utf8");
        for (const spec of extractImportSpecs(source)) {
          const pkg = toPackageName(spec);
          if (!pkg) continue;
          if (!used.has(pkg)) {
            used.set(pkg, file.replace(`${root}/`, ""));
          }
        }
      }

      for (const [pkg, fromFile] of used) {
        if (declared.has(pkg)) continue;
        console.error(
          `[check-package-deps] ${pkgName}: missing "${pkg}" (imported in ${fromFile})`,
        );
        failed = true;
      }
    }
  }

  if (failed) {
    console.error(
      "\ncheck-package-deps: add missing entries to dependencies or devDependencies.",
    );
    return 1;
  }

  console.log("check-package-deps: OK");
  return 0;
}
