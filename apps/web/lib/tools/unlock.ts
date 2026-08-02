import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function unlockPdf(file: File, password: string): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.unlockPdf(await fileToBytes(file), password);
}
