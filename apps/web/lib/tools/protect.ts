import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function protectPdf(file: File, password: string): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.protectPdf(await fileToBytes(file), password);
}
