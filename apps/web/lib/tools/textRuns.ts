import type { PdfTextRun } from "./helpers/pdfTextRun";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type { PdfTextRun };

export async function extractPdfTextRuns(
  file: File,
  onProgress?: (current: number, total: number) => void,
): Promise<PdfTextRun[]> {
  const engine = await getPdfEngine();
  return engine.extractPdfTextRuns(await fileToBytes(file), onProgress);
}
