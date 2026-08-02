import { describe, expect, it } from "vitest";
import { runReview } from "../src/review.js";

describe("runReview", () => {
  it("passes kebab-case e2e helper path", () => {
    const code = runReview(undefined, ["node", "gopdf-pdf", "review", "--file", "e2e/tests/helpers/author-pdf.ts"]);
    expect(code).toBe(0);
  });

  it("flags camelCase e2e helper names", () => {
    const code = runReview(undefined, ["node", "gopdf-pdf", "review", "--file", "e2e/tests/helpers/authorPdf.ts"]);
    expect(code).toBe(1);
  });
});
