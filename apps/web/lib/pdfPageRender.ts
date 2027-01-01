import { getPdfEngine } from "@/lib/pdfEngine";

export type PageDimensions = { width: number; height: number };

/** Page count via engine metadata (no pdf.js in the app). */
export async function getPdfPageCount(bytes: Uint8Array): Promise<number> {
  const engine = await getPdfEngine();
  const analysis = await engine.analyzePdf(bytes);
  return analysis.pages;
}

/** Per-page dimensions in PDF points from engine analysis. */
export async function getPdfPageDimensions(bytes: Uint8Array): Promise<PageDimensions[]> {
  const engine = await getPdfEngine();
  const analysis = await engine.analyzePdf(bytes);
  return analysis.pageDetails.map((d) => ({ width: d.width, height: d.height }));
}

/** Rasterize one page to a canvas via engine.pdfToJpeg. */
export async function renderPdfPageToCanvas(
  bytes: Uint8Array,
  pageIndex: number,
  scale: number,
): Promise<HTMLCanvasElement> {
  const engine = await getPdfEngine();
  const pages = await engine.pdfToJpeg(bytes, { scale, quality: 0.92 });
  const target = pages.find((p) => p.page === pageIndex + 1);
  if (!target) throw new Error(`Page ${pageIndex + 1} render failed`);

  const url = URL.createObjectURL(new Blob([new Uint8Array(target.bytes)], { type: "image/jpeg" }));
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.drawImage(img, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Fit-width scale for thumbnail rendering. */
export function scaleForWidth(pageWidthPt: number, targetWidthPx: number): number {
  return targetWidthPx / pageWidthPt;
}
