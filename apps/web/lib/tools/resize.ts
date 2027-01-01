import { fileToBytes } from "@/lib/fileBytes";
import {
  computeResizeDrawRect,
  mmToPt,
  PAPER_PRESETS,
  resizePdf as resizePdfBytes,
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
  return resizePdfBytes(await fileToBytes(file), options);
}
