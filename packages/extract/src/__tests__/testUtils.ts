import { PDFDocument, StandardFonts } from "pdf-lib";

/** Build a real PDF with selectable text (pdf.js + pdf-lib). */
export async function createTextPdf(linesByPage: string[]): Promise<File> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (let index = 0; index < linesByPage.length; index++) {
    const page = doc.addPage([420, 320]);
    page.drawText(linesByPage[index], { x: 48, y: 260, size: 14, font });
  }

  const bytes = await doc.save();
  return new File([bytes], "text-sample.pdf", { type: "application/pdf" });
}

export async function createSingleLineTextPdf(text: string): Promise<File> {
  return createTextPdf([text]);
}
