import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib"; // The standard one for creating tests
import { protectPdf } from "../protect"; // Uses @cantoo/pdf-lib
import { unlockPdf } from "../unlock";

async function createMockPdf(): Promise<File> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  const bytes = await doc.save();
  return new File([bytes.buffer], "mock.pdf", { type: "application/pdf" });
}

describe("protect and unlock", () => {
  it("should encrypt a PDF so it cannot be read without a password", async () => {
    const pdf = await createMockPdf();
    const protectedBytes = await protectPdf(pdf, "supersecret");

    // Attempting to read it with standard pdf-lib should throw an EncryptedPDFError
    await expect(PDFDocument.load(protectedBytes)).rejects.toThrow();
  });

  it("should unlock an encrypted PDF with the correct password", async () => {
    const pdf = await createMockPdf();
    const protectedBytes = await protectPdf(pdf, "supersecret");
    
    const protectedFile = new File([protectedBytes.buffer], "locked.pdf", { type: "application/pdf" });

    // Should throw with wrong password
    await expect(unlockPdf(protectedFile, "wrong")).rejects.toThrow();

    // Should succeed and return readable bytes with correct password
    const unlockedBytes = await unlockPdf(protectedFile, "supersecret");
    const doc = await PDFDocument.load(unlockedBytes);
    expect(doc.getPageCount()).toBe(1);
  });
});
