import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import {
  computeNUpOutputPageCount,
  NUP_LAYOUTS,
  pagesPerSheet,
  type NUpLayoutId,
  type NUpPdfOptions,
  type NUpSortOrder,
} from "./helpers/nUpHelpers";

export {
  computeNUpOutputPageCount,
  NUP_LAYOUTS,
  pagesPerSheet,
  type NUpLayoutId,
  type NUpPdfOptions,
  type NUpSortOrder,
};

export async function nUpPdf(file: File, opts: NUpPdfOptions): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.nUpPdf(await fileToBytes(file), opts);
}
