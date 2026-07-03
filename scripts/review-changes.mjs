#!/usr/bin/env node
/**
 * Local code-review gate for changed files.
 * Used by: husky pre-push, .cursor/hooks/review-changes.sh
 *
 * Exit 0 = pass. Exit 1 = blocking findings.
 * Bypass (emergency only): SKIP_REVIEW=1
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

/** @typedef {{ severity: string, file: string, line: number, rule: string, message: string }} Finding */

/** File-path rules (no file read). */
const FILE_RULES = [
  {
    id: "e2e-helper-kebab-case",
    test: (file) =>
      file.startsWith("e2e/tests/helpers/") && /[A-Z]/.test(path.basename(file)),
    message: "E2e helper filenames must be kebab-case (e.g. author-pdf.ts).",
  },
];

function mergeBase() {
  for (const cmd of [
    "git merge-base HEAD origin/main",
    "git merge-base HEAD main",
  ]) {
    try {
      return execSync(cmd, { cwd: ROOT, encoding: "utf8" }).trim();
    } catch {
      /* try next */
    }
  }
  return "HEAD~1";
}

function gitLines(cmd) {
  try {
    return execSync(cmd, { cwd: ROOT, encoding: "utf8" })
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function collectChangedFiles() {
  const fileArgIdx = process.argv.indexOf("--file");
  if (fileArgIdx !== -1 && process.argv[fileArgIdx + 1]) {
    return [process.argv[fileArgIdx + 1].replace(/^\.\//, "")];
  }

  const base = mergeBase();
  return [
    ...new Set([
      ...gitLines(`git diff --name-only ${base}`),
      ...gitLines("git diff --name-only --cached"),
      ...gitLines("git diff --name-only"),
    ]),
  ];
}

/** Content rules scanned line-by-line on disk. */
function scanFileContent(file) {
  /** @type {Finding[]} */
  const findings = [];
  const fullPath = path.join(ROOT, file);
  if (!fs.existsSync(fullPath)) return findings;
  if (fs.statSync(fullPath).isDirectory()) return findings;

  const lines = fs.readFileSync(fullPath, "utf8").split("\n");
  const isAppPage = /^apps\/web\/app\/.*\/page\.tsx$/.test(file);

  lines.forEach((line, i) => {
    const lineNo = i + 1;
    if (isAppPage && /await import\s*\(/.test(line)) {
      findings.push({
        severity: "error",
        file,
        line: lineNo,
        rule: "no-await-import-pages",
        message:
          "No await import() in app pages — fix shared packages (e.g. @gopdf/page-render worker lazy load).",
      });
    }
    if (isAppPage && /dynamic\s*\(\s*\(\)\s*=>\s*import/.test(line)) {
      findings.push({
        severity: "error",
        file,
        line: lineNo,
        rule: "no-dynamic-import-pages",
        message:
          "No dynamic(() => import(...)) in tool pages unless explicitly approved.",
      });
    }
  });

  if (file === "packages/page-render/src/worker.ts") {
    const body = lines.join("\n");
    if (/^import \* as pdfjs from ["']pdfjs-dist["']/m.test(body)) {
      findings.push({
        severity: "error",
        file,
        line: 1,
        rule: "no-top-level-pdfjs",
        message: "Do not top-level import pdfjs-dist; use lazy getPdfjs().",
      });
    }
  }

  return findings;
}

function review() {
  /** @type {Finding[]} */
  const findings = [];
  const files = collectChangedFiles();

  for (const file of files) {
    if (!file || file.startsWith("node_modules/")) continue;

    for (const rule of FILE_RULES) {
      if (rule.test(file)) {
        findings.push({
          severity: "error",
          file,
          line: 0,
          rule: rule.id,
          message: rule.message,
        });
      }
    }

    findings.push(...scanFileContent(file));
  }

  return findings;
}

function main() {
  if (process.env.SKIP_REVIEW === "1") {
    console.log("review:changes SKIPPED (SKIP_REVIEW=1)");
    return;
  }

  const findings = review();
  if (findings.length === 0) {
    console.log("review:changes OK");
    return;
  }

  console.error("review:changes FAILED\n");
  for (const f of findings) {
    const loc = f.line ? `${f.file}:${f.line}` : f.file;
    console.error(`${loc}: error: [${f.rule}] ${f.message}`);
  }
  console.error(
    `\n${findings.length} blocking finding(s). Fix, or SKIP_REVIEW=1 to bypass (not for main).`,
  );
  process.exit(1);
}

main();
