import { describe, it, expect } from "vitest";
import { getToolCatalogKey } from "../toolSlugToMessageKey";

describe("getToolCatalogKey", () => {
  it("should map known slugs correctly", () => {
    expect(getToolCatalogKey("merge")).toBe("merge");
    expect(getToolCatalogKey("split")).toBe("split");
    expect(getToolCatalogKey("compress")).toBe("compress");
  });

  it("should handle multi-word slugs", () => {
    expect(getToolCatalogKey("jpg-to-pdf")).toBe("jpgToPdf");
    expect(getToolCatalogKey("pdf-to-word")).toBe("pdfToWord");
    expect(getToolCatalogKey("pdf-to-excel")).toBe("pdfToExcel");
    expect(getToolCatalogKey("pdf-to-ppt")).toBe("pdfToPpt");
    expect(getToolCatalogKey("redact")).toBe("redact");
    expect(getToolCatalogKey("repair")).toBe("repair");
    expect(getToolCatalogKey("grayscale")).toBe("grayscale");
    expect(getToolCatalogKey("n-up")).toBe("nUp");
    expect(getToolCatalogKey("form-filler")).toBe("formFiller");
    expect(getToolCatalogKey("native-text-edit")).toBe("nativeTextEdit");
    expect(getToolCatalogKey("pdf-to-text")).toBe("pdfToText");
    expect(getToolCatalogKey("pdf-to-epub")).toBe("pdfToEpub");
    expect(getToolCatalogKey("resize")).toBe("resize");
    expect(getToolCatalogKey("reverse")).toBe("reverse");
  });

  it("should map compare slug", () => {
    expect(getToolCatalogKey("compare")).toBe("compare");
  });

  it("should map author tool slugs", () => {
    expect(getToolCatalogKey("html-to-pdf")).toBe("htmlToPdf");
    expect(getToolCatalogKey("markdown-to-pdf")).toBe("markdownToPdf");
  });

  it("should throw if no mapping exists", () => {
    expect(() => getToolCatalogKey("unknown-tool")).toThrow();
  });
});
