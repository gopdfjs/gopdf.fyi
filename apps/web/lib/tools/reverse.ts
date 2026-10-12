import { fileToBytes } from "@/lib/fileBytes";
import { reversePageOrder, reversePdf as reversePdfBytes } from "./helpers/reverseHelpers";

export { reversePageOrder };

export async function reversePdf(file: File): Promise<Uint8Array> {
  return reversePdfBytes(await fileToBytes(file));
}
