import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const REGISTRY = path.join(ROOT, "apps/web/lib/toolSlugRegistry.json");
const SCAN_SCRIPT = path.join(ROOT, "scripts/scan-i18n-gaps.mjs");

test("scan-i18n-gaps reads toolSlugRegistry.json (includes pdf-to-excel and pdf-to-ppt)", () => {
  const registry = JSON.parse(fs.readFileSync(REGISTRY, "utf8"));
  assert.equal(registry["pdf-to-excel"], "pdfToExcel");
  assert.equal(registry["pdf-to-ppt"], "pdfToPpt");

  const source = fs.readFileSync(SCAN_SCRIPT, "utf8");
  assert.match(source, /toolSlugRegistry\.json/);
  assert.doesNotMatch(source, /pdf-to-excel:\s*"pdfToExcel"/);
});
