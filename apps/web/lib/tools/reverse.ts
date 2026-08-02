import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import { reversePageOrder } from "./helpers/reverseHelpers";

export { reversePageOrder };

export async function reversePdf(file: File): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.reversePdf(await fileToBytes(file));
}
