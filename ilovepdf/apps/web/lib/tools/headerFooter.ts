import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function addHeaderFooter(
  file: File,
  opts: { header: string; footer: string; fontSize: number; color: string; margin: number },
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.addHeaderFooter(await fileToBytes(file), opts);
}
