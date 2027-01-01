import type { RedactRegion } from "@gopdfjs/engine";

export type ViewportRect = { left: number; top: number; width: number; height: number };
export type PageInfoDim = { width: number; height: number };

export function viewportRectToPdfRegion(
  pageIndex: number,
  rect: ViewportRect,
  pageInfo: PageInfoDim,
  scale: number,
): RedactRegion {
  const pdfX = rect.left / scale;
  const pdfY = pageInfo.height - (rect.top + rect.height) / scale;
  return {
    pageIndex,
    x: pdfX,
    y: pdfY,
    width: rect.width / scale,
    height: rect.height / scale,
  };
}

export function pdfRegionToCanvasRect(
  region: RedactRegion,
  pageInfo: PageInfoDim,
  scale: number,
): ViewportRect {
  const left = region.x * scale;
  const top = (pageInfo.height - (region.y + region.height)) * scale;
  return {
    left,
    top,
    width: region.width * scale,
    height: region.height * scale,
  };
}
