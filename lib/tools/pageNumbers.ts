import { PDFDocument, StandardFonts } from "pdf-lib";
import { readFileAsArrayBuffer } from "../readFile";

export type PageNumberPosition = "bottom-center" | "bottom-right" | "top-center" | "top-right";

export async function addPageNumbers(
  file: File,
  opts: { position: PageNumberPosition; startNumber: number; fontSize: number; prefix: string; suffix: string }
): Promise<Uint8Array> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const margin = 24;

  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const num = i + opts.startNumber;
    const text = `${opts.prefix}${num}${opts.suffix}`;
    const textWidth = font.widthOfTextAtSize(text, opts.fontSize);
    let x: number, y: number;

    if (opts.position === "bottom-center") { x = (width - textWidth) / 2; y = margin; }
    else if (opts.position === "bottom-right") { x = width - textWidth - margin; y = margin; }
    else if (opts.position === "top-center") { x = (width - textWidth) / 2; y = height - margin - opts.fontSize; }
    else { x = width - textWidth - margin; y = height - margin - opts.fontSize; }

    page.drawText(text, { x, y, size: opts.fontSize, font });
  });

  return doc.save();
}
