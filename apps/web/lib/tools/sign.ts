import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type SignPlacement = {
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

export async function signPdf(
  file: File,
  dataUrl: string,
  placement: SignPlacement,
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  const base64 = dataUrl.split(",")[1];
  const pngBytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return engine.signPdf(await fileToBytes(file), pngBytes, placement);
}
