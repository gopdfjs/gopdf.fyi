import type { PdfAnalysisResult } from "@gopdfjs/engine";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type { PdfAnalysisResult };

export type PdfAnalysisMeta = {
  fileName?: string;
  fileSizeBytes?: number;
};

export async function analyzePdf(
  file: File,
  meta?: PdfAnalysisMeta,
): Promise<PdfAnalysisResult> {
  const engine = await getPdfEngine();
  return engine.analyzePdf(await fileToBytes(file), {
    fileName: meta?.fileName ?? file.name,
    fileSizeBytes: meta?.fileSizeBytes ?? file.size,
  });
}
