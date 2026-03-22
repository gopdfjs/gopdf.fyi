import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { splitPdf } from "../split";

async function createMockPdf(pageCount: number): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    doc.addPage([200, 200]);
  }
  const bytes = await doc.save();
  return new File([bytes.buffer], `mock-${pageCount}.pdf`, { type: "application/pdf" });
}

describe("splitPdf", () => {
  it("should split a PDF into two chunks based on ranges", async () => {
    // 5-page PDF
    const pdf = await createMockPdf(5);
    
    // Split into [Page 1-2] and [Page 3-5]
    // Note: Ranges are 0-indexed internally: [[0, 1], [2, 3, 4]]
    const ranges = [[0, 1], [2, 3, 4]];
    
    const chunks = await splitPdf(pdf, ranges);
    expect(chunks.length).toBe(2);

    const doc1 = await PDFDocument.load(chunks[0]);
    expect(doc1.getPageCount()).toBe(2);

    const doc2 = await PDFDocument.load(chunks[1]);
    expect(doc2.getPageCount()).toBe(3);
  });
});
