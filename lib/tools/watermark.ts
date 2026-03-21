import { PDFDocument, degrees, rgb } from "pdf-lib";
import { readFileAsArrayBuffer } from "../readFile";

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return rgb(r, g, b);
}

export async function watermarkPdf(
  file: File,
  text: string,
  opts: { fontSize: number; opacity: number; rotation: number; color: string; tile: boolean }
): Promise<Uint8Array> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  const color = hexToRgb(opts.color);

  for (const page of pages) {
    const { width, height } = page.getSize();
    if (opts.tile) {
      const step = opts.fontSize * 6;
      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          page.drawText(text, {
            x, y,
            size: opts.fontSize,
            color,
            opacity: opts.opacity,
            rotate: degrees(opts.rotation),
          });
        }
      }
    } else {
      page.drawText(text, {
        x: width / 4,
        y: height / 2,
        size: opts.fontSize,
        color,
        opacity: opts.opacity,
        rotate: degrees(opts.rotation),
      });
    }
  }
  return doc.save();
}
