#!/usr/bin/env node
/** @deprecated Use `gopdf-locale translate` or `pnpm locale translate` instead. */
import { spawnSync } from "node:child_process";

const specPath = process.argv[2];
if (!specPath) {
  console.error("Usage: node translate_locales.js <translations-spec.json>");
  process.exit(1);
}

const result = spawnSync("gopdf-locale", ["translate", specPath], {
  stdio: "inherit",
  env: process.env,
});

process.exit(result.status ?? 1);
