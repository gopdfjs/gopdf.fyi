import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function pdfToWord(
  file: File,
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  const engine = await getPdfEngine();
  return engine.pdfToWord(await fileToBytes(file), onProgress);
}
