import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type WatermarkPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export async function watermarkPdf(
  file: File,
  content: { text?: string; image?: File },
  opts: {
    fontSize: number;
    opacity: number;
    rotation: number;
    color: string;
    tile: boolean;
    position: WatermarkPosition;
  },
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  let imagePayload: { bytes: Uint8Array; mimeType: string } | undefined;
  if (content.image) {
    const bytes = await fileToBytes(content.image);
    imagePayload = { bytes, mimeType: content.image.type || "image/png" };
  }
  return engine.watermarkPdf(
    await fileToBytes(file),
    { text: content.text, image: imagePayload },
    opts,
  );
}
