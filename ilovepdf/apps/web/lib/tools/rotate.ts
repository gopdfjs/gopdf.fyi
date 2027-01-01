import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function rotatePdf(
  file: File,
  rotation: 90 | 180 | 270,
  pageIndices: number[] | "all",
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.rotatePdf(await fileToBytes(file), rotation, pageIndices);
}
