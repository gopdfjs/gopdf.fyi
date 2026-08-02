import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import {
  computeResizeDrawRect,
  mmToPt,
  PAPER_PRESETS,
  resolveTargetSize,
  resolveTargetSizeForPage,
  type PaperPresetId,
  type PdfRect,
  type ResizeMode,
  type ResizePdfOptions,
  type ResizeScope,
  type ResizeTarget,
} from "./helpers/resizeHelpers";

export {
  computeResizeDrawRect,
  mmToPt,
  PAPER_PRESETS,
  resolveTargetSize,
  resolveTargetSizeForPage,
  type PaperPresetId,
  type PdfRect,
  type ResizeMode,
  type ResizePdfOptions,
  type ResizeScope,
  type ResizeTarget,
};

export async function resizePdf(file: File, options: ResizePdfOptions): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.resizePdf(await fileToBytes(file), options);
}
