import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function organizePdf(file: File, order: number[]): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.organizePdf(await fileToBytes(file), order);
}
