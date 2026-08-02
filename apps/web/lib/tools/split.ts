import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function splitPdf(file: File, ranges: number[][]): Promise<Uint8Array[]> {
  const engine = await getPdfEngine();
  return engine.splitPdf(await fileToBytes(file), ranges);
}
