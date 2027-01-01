import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function pdfToImages(
  file: File,
  quality = 0.92,
  scale = 2,
): Promise<{ blob: Blob; page: number }[]> {
  const engine = await getPdfEngine();
  const pages = await engine.pdfToJpeg(await fileToBytes(file), { quality, scale });
  return pages.map((p) => ({
    blob: new Blob([new Uint8Array(p.bytes)], { type: "image/jpeg" }),
    page: p.page,
  }));
}
