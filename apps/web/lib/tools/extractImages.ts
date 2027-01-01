import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function extractImages(file: File) {
  const engine = await getPdfEngine();
  return engine.extractImages(await fileToBytes(file));
}
