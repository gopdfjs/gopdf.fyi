#!/usr/bin/env node
/**
 * Ensures each workspace package declares every external import in package.json.
 * Catches "works in vitest / hoisted node_modules, fails in Next transpile" gaps.
 */
import { readFileSync, readdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGES_DIR = join(ROOT, "packages");

/** Node built-ins and test runners — never listed in package.json. */
const IGNORE = new Set([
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

function listTsFiles(dir) {
  const out = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listTsFiles(p));
    else if (ent.name.endsWith(".ts") || ent.name.endsWith(".tsx")) out.push(p);
  }
  return out;
}

function extractImportSpecs(source) {
  const specs = new Set();
  for (const m of source.matchAll(/\bfrom\s+["']([^"']+)["']/g)) specs.add(m[1]);
  for (const m of source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']/g)) specs.add(m[1]);
  return specs;
}

/** Map import specifier → package name key in package.json. */
function toPackageName(spec) {
  if (spec.startsWith(".")) return null;
  if (spec.startsWith("@/")) return null;
  if (IGNORE.has(spec)) return null;
  if (spec.startsWith("node:")) return null;
  if (spec.startsWith("@")) {
    const parts = spec.split("/");
    if (parts.length < 2) return spec;
    return `${parts[0]}/${parts[1]}`;
  }
  return spec.split("/")[0];
}

function declaredDeps(pkgJson) {
  const names = new Set();
  for (const section of ["dependencies", "devDependencies", "peerDependencies"]) {
    const block = pkgJson[section];
    if (block) for (const name of Object.keys(block)) names.add(name);
  }
  return names;
}

let failed = false;

for (const ent of readdirSync(PACKAGES_DIR, { withFileTypes: true })) {
  if (!ent.isDirectory()) continue;
  const pkgDir = join(PACKAGES_DIR, ent.name);
  const pkgJsonPath = join(pkgDir, "package.json");
  if (!existsSync(pkgJsonPath)) continue;

  const pkgJson = JSON.parse(readFileSync(pkgJsonPath, "utf8"));
  const pkgName = pkgJson.name ?? ent.name;
  const srcDir = join(pkgDir, "src");
  if (!existsSync(srcDir)) continue;

  const declared = declaredDeps(pkgJson);
  const used = new Map();

  for (const file of listTsFiles(srcDir)) {
    const source = readFileSync(file, "utf8");
    for (const spec of extractImportSpecs(source)) {
      const pkg = toPackageName(spec);
      if (!pkg) continue;
      if (!used.has(pkg)) used.set(pkg, file.replace(ROOT + "/", ""));
    }
  }

  for (const [pkg, fromFile] of used) {
    if (declared.has(pkg)) continue;
    console.error(`[check-package-deps] ${pkgName}: missing "${pkg}" (imported in ${fromFile})`);
    failed = true;
  }
}

if (failed) {
  console.error("\ncheck-package-deps: add missing entries to dependencies or devDependencies.");
  process.exit(1);
}

console.log("check-package-deps: OK");
