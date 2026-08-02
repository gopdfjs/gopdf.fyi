import { fileToBytes, filesToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.mergePdfs(await filesToBytes(files));
}
