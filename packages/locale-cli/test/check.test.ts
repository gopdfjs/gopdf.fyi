import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REGISTRY_REL } from "../src/constants.js";
import { resolveRepoRoot } from "../src/resolve-repo-root.js";

const ROOT = resolveRepoRoot(import.meta.url);
const REGISTRY = path.join(ROOT, REGISTRY_REL);
const CHECK_SRC = path.join(ROOT, "packages/locale-cli/src/check.ts");
const CONSTANTS_SRC = path.join(ROOT, "packages/locale-cli/src/constants.ts");

describe("runCheck registry wiring", () => {
  it("reads toolSlugRegistry.json (includes pdf-to-excel and pdf-to-ppt)", () => {
    const registry = JSON.parse(fs.readFileSync(REGISTRY, "utf8")) as Record<
      string,
      string
    >;
    expect(registry["pdf-to-excel"]).toBe("pdfToExcel");
    expect(registry["pdf-to-ppt"]).toBe("pdfToPpt");

    const checkSource = fs.readFileSync(CHECK_SRC, "utf8");
    const constantsSource = fs.readFileSync(CONSTANTS_SRC, "utf8");
    assert.match(checkSource, /REGISTRY_REL/);
    assert.match(constantsSource, /toolSlugRegistry\.json/);
    assert.doesNotMatch(checkSource, /pdf-to-excel:\s*"pdfToExcel"/);
  });
});
