import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export function mmToPt(mm: number): number {
  return mm * 2.8346;
}

export async function cropPdf(
  file: File,
  margins: { top: number; bottom: number; left: number; right: number },
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.cropPdf(await fileToBytes(file), margins);
}
