import type { RedactRegion } from "@gopdfjs/engine";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import { pdfRegionToCanvasRect, viewportRectToPdfRegion } from "./helpers/pdfCoords";
import {
  findPatternRegions,
  matchAllPatterns,
  REDACT_PATTERNS,
  type RedactPatternKey,
} from "./helpers/redactPatterns";

export const REDACT_RENDER_SCALE = 2;

export type RedactPdfOptions = {
  scrubMetadata?: boolean;
};

export type { RedactRegion, RedactPatternKey };
export { pdfRegionToCanvasRect, viewportRectToPdfRegion };
export { findPatternRegions, matchAllPatterns, REDACT_PATTERNS };

export async function redactPdf(
  file: File,
  regions: RedactRegion[],
  options?: RedactPdfOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.redactPdf(await fileToBytes(file), regions, options, onProgress);
}
