import type { GrayscalePdfOptions, GrayscalePdfResult } from "@gopdfjs/engine";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import {
  GRAYSCALE_MODE,
  renderPreviewPair,
  type GrayscaleMode,
  type PreviewPair,
} from "./helpers/grayscalePreview";

export type { GrayscalePdfOptions, GrayscalePdfResult, GrayscaleMode, PreviewPair };
export { GRAYSCALE_MODE, renderPreviewPair };

export async function grayscalePdf(
  file: File,
  options: GrayscalePdfOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<GrayscalePdfResult> {
  const engine = await getPdfEngine();
  return engine.grayscalePdf(await fileToBytes(file), options, onProgress);
}
