import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type HalveOrientation = "vertical" | "horizontal";

export type HalvePdfOptions = {
  orientation: HalveOrientation;
  splitRatio?: number;
};

export async function halvePdf(file: File, opts: HalvePdfOptions): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.halvePdf(await fileToBytes(file), opts);
}
