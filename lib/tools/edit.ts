import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { readFileAsArrayBuffer } from "../readFile";

export type Annotation = {
  pageIndex: number;
  x: number; // PDF points from left
  y: number; // PDF points from bottom
  text: string;
  fontSize: number;
  color: string; // hex
};

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return rgb(r, g, b);
}

export async function applyEdits(file: File, annotations: Annotation[]): Promise<Uint8Array> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();

  for (const ann of annotations) {
    const page = pages[ann.pageIndex];
    if (!page) continue;
    page.drawText(ann.text, {
      x: ann.x,
      y: ann.y,
      size: ann.fontSize,
      font,
      color: hexToRgb(ann.color),
    });
  }

  return doc.save();
}
