import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { watermarkPdf } from "../watermark";

async function createMockPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  const bytes = await doc.save();
  return new File([bytes.buffer as ArrayBuffer], "mock.pdf", { type: "application/pdf" });
}

describe("watermarkPdf", () => {
  it("should add a text watermark to the PDF", async () => {
    const pdf = await createMockPdf();
    
    const watermarkedBytes = await watermarkPdf(
      pdf,
      { text: "DRAFT" },
      {
        fontSize: 40,
        opacity: 0.5,
        rotation: 45,
        color: "#ff0000",
        tile: false,
        position: "center",
      }
    );

    const doc = await PDFDocument.load(watermarkedBytes);
    expect(doc.getPageCount()).toBe(1);
    
    // Watermarked file should be slightly larger than original due to added text stream
    expect(watermarkedBytes.length).toBeGreaterThan(pdf.size);
  });
});
