import { describe, it, expect } from "vitest";
import { TEXT_EXPORT_FORMAT } from "../pdfToText/formatters";
import {
  extractPdfPagesText,
  pdfToText,
} from "../pdfToText";
import { extractPdfTextRuns } from "../textRuns";
import { pdfToEpub } from "../pdfToEpub";
import { createSingleLineTextPdf, createTextPdf } from "./testUtils";
import { applyNativeTextEdits, buildNativeTextEdit } from "@gopdf/document";
import JSZip from "jszip";
import { EPUB_MIMETYPE } from "../pdfToEpub/buildEpub";

describe("TEXT_EXPORT_FORMAT", () => {
  it("exports stable format string constants", () => {
    expect(TEXT_EXPORT_FORMAT.TXT).toBe("txt");
    expect(TEXT_EXPORT_FORMAT.RTF).toBe("rtf");
    expect(TEXT_EXPORT_FORMAT.HTML).toBe("html");
  });
});

describe("extractPdfTextRuns (real PDF)", () => {
  it("finds selectable text lines from a pdf-lib document", async () => {
    const file = await createSingleLineTextPdf("Hello RFC 0032");
    const runs = await extractPdfTextRuns(file);
    expect(runs.length).toBeGreaterThan(0);
    expect(runs.some((run) => run.text.includes("Hello"))).toBe(true);
  });
});

describe("extractPdfPagesText (real PDF)", () => {
  it("returns ordered page lines", async () => {
    const file = await createTextPdf(["Alpha line", "Beta line"]);
    const pages = await extractPdfPagesText(file);
    expect(pages).toHaveLength(2);
    expect(pages[0].lines.join(" ")).toContain("Alpha");
    expect(pages[1].lines.join(" ")).toContain("Beta");
  });
});

describe("pdfToText (real PDF)", () => {
  it("exports TXT blob and preview text", async () => {
    const file = await createSingleLineTextPdf("Export me now");
    const result = await pdfToText(file, { format: TEXT_EXPORT_FORMAT.TXT });
    expect(result.previewText).toContain("Export me now");
    expect(result.blob.type).toContain("text/plain");
    const body = await result.blob.text();
    expect(body).toContain("Export me now");
  });

  it("exports RTF blob containing escaped body text", async () => {
    const file = await createSingleLineTextPdf("RTF {sample}");
    const result = await pdfToText(file, { format: TEXT_EXPORT_FORMAT.RTF });
    const body = await result.blob.text();
    expect(body.startsWith("{\\rtf1")).toBe(true);
    expect(body).toContain("\\{sample\\}");
    expect(result.previewText).toContain("RTF");
  });

  it("exports HTML blob with escaped tags", async () => {
    const file = await createSingleLineTextPdf("<script>alert(1)</script>");
    const result = await pdfToText(file, { format: TEXT_EXPORT_FORMAT.HTML });
    const body = await result.blob.text();
    expect(body).toContain("&lt;script&gt;");
    expect(body).not.toContain("<script>");
    expect(result.previewText).toContain("alert(1)");
  });

  it("returns empty preview for image-only PDFs", async () => {
    const { readFileSync } = await import("node:fs");
    const { fileURLToPath } = await import("node:url");
    const { dirname, resolve } = await import("node:path");
    const imagePdfPath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "../../../document/src/__tests__/data/image-based-pdf-sample.pdf",
    );
    const file = new File([readFileSync(imagePdfPath)], "scan.pdf", { type: "application/pdf" });
    const result = await pdfToText(file, { format: TEXT_EXPORT_FORMAT.TXT });
    expect(result.previewText.trim()).toBe("");
  });
});

describe("pdfToEpub (real PDF)", () => {
  it("builds an epub zip from extracted text", async () => {
    const file = await createTextPdf(["Chapter one", "Chapter two"]);
    const blob = await pdfToEpub(file, {
      metadata: { title: "Demo Book", author: "Tester" },
    });
    expect(blob.type).toBe("application/epub+zip");
    expect(blob.size).toBeGreaterThan(500);
  });

  it("includes EPUB 3 mimetype, container, and OPF metadata", async () => {
    const file = await createTextPdf(["Chapter body"]);
    const blob = await pdfToEpub(file, {
      metadata: { title: "Zip Audit Book", author: "Zip Author" },
    });
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());

    expect(await zip.file("mimetype")?.async("string")).toBe(EPUB_MIMETYPE);
    expect(await zip.file("META-INF/container.xml")?.async("string")).toContain("rootfile");

    const opfPath = Object.keys(zip.files).find((name) => name.endsWith(".opf"));
    expect(opfPath).toBeTruthy();
    const opf = await zip.file(opfPath!)?.async("string");
    expect(opf).toContain("<dc:title>Zip Audit Book</dc:title>");
    expect(opf).toContain("<dc:creator>Zip Author</dc:creator>");
  });
});

describe("native text edit roundtrip (real PDF)", () => {
  it("overlays replacement text discoverable by pdf.js", async () => {
    const file = await createSingleLineTextPdf("Original line");
    const runs = await extractPdfTextRuns(file);
    expect(runs.length).toBeGreaterThan(0);

    const target = runs[0];
    const edit = buildNativeTextEdit(
      {
        pageIndex: target.pageIndex,
        x: target.x,
        y: target.y,
        width: target.width,
        height: target.height,
        fontSize: target.fontSize,
      },
      "Edited visible text",
    );

    const outputBytes = await applyNativeTextEdits(file, [edit]);
    const editedFile = new File([outputBytes], "edited.pdf", { type: "application/pdf" });
    const editedRuns = await extractPdfTextRuns(editedFile);
    const merged = editedRuns.map((run) => run.text).join(" ");

    expect(merged).toContain("Edited visible text");
  });
});
