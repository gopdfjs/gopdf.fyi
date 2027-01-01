import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export async function jpgToPdf(files: File[]): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  const images = await Promise.all(
    files.map(async (file) => ({
      bytes: await fileToBytes(file),
      mimeType: file.type || "image/jpeg",
    })),
  );
  return engine.jpgToPdf(images);
}
