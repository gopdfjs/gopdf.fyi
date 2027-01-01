// @vitest-environment node
import { createRequire } from "node:module";
import createQpdf, { type QpdfInstance } from "@neslinesli93/qpdf-wasm";
import { PDFDocument, StandardFonts } from "pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { linearizeWithQpdf, QpdfError } from "../helpers/linearize";

const require = createRequire(import.meta.url);
const WASM = require.resolve("@neslinesli93/qpdf-wasm/dist/qpdf.wasm");
const PAGES = 20;

const load = (): Promise<QpdfInstance> =>
  (createQpdf as unknown as (o: object) => Promise<QpdfInstance>)({ locateFile: () => WASM });

/** Pages carry enough incompressible text that page 1 is a small slice of the file. */
async function samplePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let seed = 1;
  const noise = () => ((seed = (seed * 48271) % 2147483647)).toString(36);
  for (let i = 0; i < PAGES; i++) {
    const page = doc.addPage();
    page.drawText(`page-${i}`, { x: 40, y: 800, font, size: 12 });
    for (let line = 0; line < 200; line++) {
      page.drawText(`${noise()} ${noise()} ${noise()}`, { x: 40, y: 780 - line * 3, font, size: 3 });
    }
  }
  return doc.save();
}

async function firstPageText(bytes: Uint8Array): Promise<string> {
  const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  try {
    const content = await (await doc.getPage(1)).getTextContent();
    return content.items.map((item) => ("str" in item ? item.str : "")).join("|");
  } finally {
    await doc.destroy();
  }
}

async function pageTexts(bytes: Uint8Array): Promise<string[]> {
  const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
  const texts: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    texts.push(content.items.map((item) => ("str" in item ? item.str : "")).join("|"));
  }
  await doc.destroy();
  return texts;
}

describe("linearizeWithQpdf (RFC 0042)", () => {
  it("writes a linearized file with unchanged page text", async () => {
    const input = await samplePdf();
    const { bytes, firstPageBytes } = linearizeWithQpdf(await load(), input);

    const head = Buffer.from(bytes.slice(0, 1024)).toString("latin1");
    expect(head).toContain("/Linearized");
    expect(Number(/\/L (\d+)/.exec(head)?.[1])).toBe(bytes.length);
    expect(firstPageBytes).toBeLessThan(bytes.length / 4);
    expect(await pageTexts(bytes)).toEqual(await pageTexts(input));
  }, 30_000);

  it("keeps everything page 1 needs inside the first /E bytes", async () => {
    const input = await samplePdf();
    const { bytes, firstPageBytes } = linearizeWithQpdf(await load(), input);

    expect(await firstPageText(bytes.slice(0, firstPageBytes))).toContain("page-0");
    // Control: the same-sized prefix of the unoptimized file is not enough.
    await expect(firstPageText(input.slice(0, firstPageBytes))).rejects.toThrow();
  }, 30_000);

  it("reports a password-protected input", async () => {
    const qpdf = await load();
    const fs = qpdf.FS as unknown as { writeFile(p: string, d: Uint8Array): void; readFile(p: string): Uint8Array };
    fs.writeFile("/plain.pdf", await samplePdf());
    qpdf.callMain(["--encrypt", "secret", "secret", "256", "--", "/plain.pdf", "/locked.pdf"]);
    const locked = fs.readFile("/locked.pdf");

    const fresh = await load();
    expect(() => linearizeWithQpdf(fresh, locked)).toThrowError(new QpdfError("password"));
  }, 30_000);

  it("rejects bytes that are not a PDF", async () => {
    const garbage = new TextEncoder().encode("not a pdf");
    const qpdf = await load();
    expect(() => linearizeWithQpdf(qpdf, garbage)).toThrowError(new QpdfError("failed"));
  });
});
