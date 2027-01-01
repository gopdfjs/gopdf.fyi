import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type SlideLayout = "16x9" | "4x3";
export type PptTemplate = "background-image" | "editable-only";

export interface PdfToPptOptions {
  pageIndices: number[];
  slideLayout: SlideLayout;
  template: PptTemplate;
}

export interface PdfToPptProgress {
  current: number;
  total: number;
}

export async function pdfToPpt(
  file: File,
  options: PdfToPptOptions,
  onProgress?: (progress: PdfToPptProgress) => void,
): Promise<Blob> {
  const engine = await getPdfEngine();
  return engine.pdfToPpt(await fileToBytes(file), options, onProgress);
}
