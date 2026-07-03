import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import test from "node:test";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SCRIPT = path.join(ROOT, "scripts/review-changes.mjs");

function runReview(args = []) {
  try {
    const out = execFileSync(process.execPath, [SCRIPT, ...args], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    });
    return { ok: true, out, err: "" };
  } catch (err) {
    const e = /** @type {Error & { stdout?: string; stderr?: string }} */ (err);
    return { ok: false, out: String(e.stdout ?? ""), err: String(e.stderr ?? e.message) };
  }
}

test("passes kebab-case e2e helper path", () => {
  const result = runReview(["--file", "e2e/tests/helpers/author-pdf.ts"]);
  assert.equal(result.ok, true);
  assert.match(result.out, /review:changes OK/);
});

test("flags camelCase e2e helper names", () => {
  const result = runReview(["--file", "e2e/tests/helpers/authorPdf.ts"]);
  assert.equal(result.ok, false);
  assert.match(result.err, /e2e-helper-kebab-case/);
});
