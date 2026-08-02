import { fileToBytes } from "@/lib/fileBytes";
import {
  getPdfPageDimensions,
  renderPdfPageToCanvas,
  scaleForWidth,
} from "@/lib/pdfPageRender";
import {
  computeResizeDrawRect,
  resolveTargetSizeForPage,
  type ResizePdfOptions,
} from "@/lib/tools/resize";

const PREVIEW_WIDTH = 200;

function canvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}

/** Render page 1 original vs simulated resize for the UI preview row. */
export async function renderResizePreviewPair(
  file: File,
  options: ResizePdfOptions,
  pageIndex = 0,
): Promise<{ beforeDataUrl: string; afterDataUrl: string }> {
  const bytes = await fileToBytes(file);
  const dims = await getPdfPageDimensions(bytes);
  const dim = dims[pageIndex];
  if (!dim) throw new Error("Page not found");

  const sw = dim.width;
  const sh = dim.height;

  const beforeScale = scaleForWidth(sw, PREVIEW_WIDTH);
  const beforeCanvas = await renderPdfPageToCanvas(bytes, pageIndex, beforeScale);

  const { width: tw, height: th } = resolveTargetSizeForPage(
    options.target,
    sw,
    sh,
    options.scope,
  );
  const draw = computeResizeDrawRect(options.mode, sw, sh, tw, th);

  const afterScale = PREVIEW_WIDTH / tw;
  const afterCanvas = document.createElement("canvas");
  afterCanvas.width = Math.round(tw * afterScale);
  afterCanvas.height = Math.round(th * afterScale);
  const afterCtx = afterCanvas.getContext("2d");
  if (!afterCtx) throw new Error("Canvas 2D context unavailable");
  afterCtx.fillStyle = "white";
  afterCtx.fillRect(0, 0, afterCanvas.width, afterCanvas.height);

  const srcCanvas = await renderPdfPageToCanvas(bytes, pageIndex, 1);

  const dx = draw.x * afterScale;
  const dy = (th - draw.y - draw.height) * afterScale;
  const dw = draw.width * afterScale;
  const dh = draw.height * afterScale;
  afterCtx.drawImage(srcCanvas, 0, 0, sw, sh, dx, dy, dw, dh);

  return {
    beforeDataUrl: canvasToDataUrl(beforeCanvas),
    afterDataUrl: canvasToDataUrl(afterCanvas),
  };
}
