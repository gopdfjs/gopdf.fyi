#!/usr/bin/env node
/**
 * gopdf-pdf — monorepo dev tooling and PDF diagnostics.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runCheckDeps } from "./check-deps.js";
import { runReview } from "./review.js";
import { runValidate } from "./validate.js";

const PKG_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIAG_BIN = path.join(PKG_ROOT, "dist/diag.mjs");

const HELP = `Usage: gopdf-pdf <command> [options]

Commands:
  diag         Inspect a PDF file (requires: pnpm --filter @gopdf/pdf-cli build)
  check-deps   Verify workspace packages declare all external imports
  review       Local code-review gate for changed files (--file=PATH for single file)
  validate     Run check-deps, i18n check, test, lint, and build

Environment:
  SKIP_REVIEW=1  Bypass review command (emergency only)
`;

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(HELP);
  process.exit(0);
}

let exitCode = 0;

try {
  switch (cmd) {
    case "diag": {
      const pdfPath = args[1];
      if (!pdfPath) {
        console.error("Usage: gopdf-pdf diag <path/to/file.pdf>");
        process.exit(1);
      }
      if (!fs.existsSync(DIAG_BIN)) {
        console.error(
          "PDF diag binary not built. Run: pnpm --filter @gopdf/pdf-cli build",
        );
        process.exit(1);
      }
      const result = spawnSync(process.execPath, [DIAG_BIN, pdfPath], {
        stdio: "inherit",
      });
      process.exit(result.status ?? 1);
    }
    case "check-deps":
      exitCode = runCheckDeps();
      break;
    case "review":
      exitCode = runReview(undefined, process.argv);
      break;
    case "validate":
      exitCode = runValidate();
      break;
    default:
      console.error(`Unknown command: ${cmd}\n\n${HELP}`);
      process.exit(1);
  }
} catch (e) {
  const err = e as Error;
  console.error(err.message || err);
  process.exit(1);
}

process.exit(exitCode);
