import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { rotatePdf } from "../rotate";

async function createMockPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]); // 0 rot initially
  doc.addPage([200, 200]); // 0 rot initially
  const bytes = await doc.save();
  return new File([bytes.buffer], "rot-mock.pdf", { type: "application/pdf" });
}

describe("rotatePdf", () => {
  it("should rotate all pages by 90 degrees", async () => {
    const pdf = await createMockPdf();
    const rotatedBytes = await rotatePdf(pdf, 90, "all");
    const rotatedDoc = await PDFDocument.load(rotatedBytes);
    
    const pages = rotatedDoc.getPages();
    expect(pages[0].getRotation().angle).toBe(90);
    expect(pages[1].getRotation().angle).toBe(90);
  });

  it("should rotate only specific pages", async () => {
    const pdf = await createMockPdf();
    // Rotate only the first page (index 0) by 180 degrees
    const rotatedBytes = await rotatePdf(pdf, 180, [0]);
    const rotatedDoc = await PDFDocument.load(rotatedBytes);
    
    const pages = rotatedDoc.getPages();
    expect(pages[0].getRotation().angle).toBe(180);
    expect(pages[1].getRotation().angle).toBe(0); // Should be untouched
  });
});
