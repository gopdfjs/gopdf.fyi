import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { resolveRepoRoot } from "./resolve-repo-root.js";

export type Finding = {
  severity: string;
  file: string;
  line: number;
  rule: string;
  message: string;
};

type FileRule = {
  id: string;
  test: (file: string) => boolean;
  message: string;
};

const FILE_RULES: FileRule[] = [
  {
    id: "e2e-helper-kebab-case",
    test: (file) =>
      file.startsWith("e2e/tests/helpers/") && /[A-Z]/.test(path.basename(file)),
    message: "E2e helper filenames must be kebab-case (e.g. author-pdf.ts).",
  },
];

const MERGE_BASE_COMMANDS = [
  "git merge-base HEAD origin/main",
  "git merge-base HEAD main",
] as const;

const PAGE_FILE_PATTERN = /^apps\/web\/app\/.*\/page\.tsx$/;
const WORKER_FILE = "packages/page-render/src/worker.ts";

function mergeBase(root: string): string {
  for (const cmd of MERGE_BASE_COMMANDS) {
    try {
      return execSync(cmd, { cwd: root, encoding: "utf8" }).trim();
    } catch {
      /* try next */
    }
  }
  return "HEAD~1";
}

function gitLines(root: string, cmd: string): string[] {
  try {
    return execSync(cmd, { cwd: root, encoding: "utf8" })
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function collectChangedFiles(root: string, argv: string[] = process.argv): string[] {
  const fileArgIdx = argv.indexOf("--file");
  if (fileArgIdx !== -1 && argv[fileArgIdx + 1]) {
    return [argv[fileArgIdx + 1].replace(/^\.\//, "")];
  }

  const base = mergeBase(root);
  return [
    ...new Set([
      ...gitLines(root, `git diff --name-only ${base}`),
      ...gitLines(root, "git diff --name-only --cached"),
      ...gitLines(root, "git diff --name-only"),
    ]),
  ];
}

function scanFileContent(root: string, file: string): Finding[] {
  const findings: Finding[] = [];
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) return findings;
  if (fs.statSync(fullPath).isDirectory()) return findings;

  const lines = fs.readFileSync(fullPath, "utf8").split("\n");
  const isAppPage = PAGE_FILE_PATTERN.test(file);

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

  if (file === WORKER_FILE) {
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

/** Collect review findings for changed files. */
export function reviewChanges(
  root: string = resolveRepoRoot(),
  argv: string[] = process.argv,
): Finding[] {
  const findings: Finding[] = [];
  const files = collectChangedFiles(root, argv);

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

    findings.push(...scanFileContent(root, file));
  }

  return findings;
}

/**
 * Local code-review gate for changed files.
 * @returns exit code (0 = pass, 1 = findings)
 */
export function runReview(
  root: string = resolveRepoRoot(),
  argv: string[] = process.argv,
): number {
  if (process.env.SKIP_REVIEW === "1") {
    console.log("review:changes SKIPPED (SKIP_REVIEW=1)");
    return 0;
  }

  const findings = reviewChanges(root, argv);
  if (findings.length === 0) {
    console.log("review:changes OK");
    return 0;
  }

  console.error("review:changes FAILED\n");
  for (const f of findings) {
    const loc = f.line ? `${f.file}:${f.line}` : f.file;
    console.error(`${loc}: error: [${f.rule}] ${f.message}`);
  }
  console.error(
    `\n${findings.length} blocking finding(s). Fix, or SKIP_REVIEW=1 to bypass (not for main).`,
  );
  return 1;
}
