import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { mergePdfs } from "../merge";

async function createMockPdf(pageCount: number): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    doc.addPage([200, 200]);
  }
  const bytes = await doc.save();
  return new File([bytes.buffer], `mock-${pageCount}.pdf`, { type: "application/pdf" });
}

describe("mergePdfs", () => {
  it("should merge two PDFs and sum up their page counts", async () => {
    const pdf1 = await createMockPdf(2);
    const pdf2 = await createMockPdf(3);

    const mergedBytes = await mergePdfs([pdf1, pdf2]);
    const mergedDoc = await PDFDocument.load(mergedBytes);

    expect(mergedDoc.getPageCount()).toBe(5);
  });
});
