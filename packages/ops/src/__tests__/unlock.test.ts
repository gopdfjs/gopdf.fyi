import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { unlockPdf } from "../unlock";
import { protectPdf } from "../protect";

async function createMockPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  const bytes = await doc.save();
  return new File([bytes.buffer as ArrayBuffer], "mock.pdf", { type: "application/pdf" });
}

describe("unlockPdf", () => {
  it("should unlock a protected PDF", async () => {
    const pdf = await createMockPdf();
    const protectedBytes = await protectPdf(pdf, "testpass");
    const protectedFile = new File([protectedBytes.buffer as ArrayBuffer], "locked.pdf", { type: "application/pdf" });

    // Ensure it's locked
    await expect(PDFDocument.load(protectedBytes)).rejects.toThrow();

    // Unlock it
    const unlockedBytes = await unlockPdf(protectedFile, "testpass");
    const doc = await PDFDocument.load(unlockedBytes);
    
    expect(doc.getPageCount()).toBe(1);
    expect(doc.isEncrypted).toBe(false);
  });
});
