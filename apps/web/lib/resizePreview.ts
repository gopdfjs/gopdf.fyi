import { pdfjs } from "@/lib/pdfWorker";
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
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const page = await pdf.getPage(pageIndex + 1);

  const baseViewport = page.getViewport({ scale: 1 });
  const sw = baseViewport.width;
  const sh = baseViewport.height;

  const beforeScale = PREVIEW_WIDTH / sw;
  const beforeCanvas = document.createElement("canvas");
  const beforeVp = page.getViewport({ scale: beforeScale });
  beforeCanvas.width = beforeVp.width;
  beforeCanvas.height = beforeVp.height;
  const beforeCtx = beforeCanvas.getContext("2d");
  if (!beforeCtx) throw new Error("Canvas 2D context unavailable");
  await page.render({ canvasContext: beforeCtx, viewport: beforeVp, canvas: beforeCanvas }).promise;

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

  const srcCanvas = document.createElement("canvas");
  const srcVp = page.getViewport({ scale: 1 });
  srcCanvas.width = srcVp.width;
  srcCanvas.height = srcVp.height;
  const srcCtx = srcCanvas.getContext("2d");
  if (!srcCtx) throw new Error("Canvas 2D context unavailable");
  await page.render({ canvasContext: srcCtx, viewport: srcVp, canvas: srcCanvas }).promise;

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
