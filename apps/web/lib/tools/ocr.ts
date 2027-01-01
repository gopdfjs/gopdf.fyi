import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

/** OCR every page via engine (browser adapter provides tesseract.js port). */
export async function ocrPdf(
  file: File,
  lang = "eng",
  onProgress?: (fraction: number) => void,
): Promise<string> {
  const engine = await getPdfEngine();
  const bytes = await fileToBytes(file);
  return engine.ocr(bytes, lang, onProgress);
}
