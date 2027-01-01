import type { GrayscalePdfOptions } from "@gopdfjs/engine";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export const GRAYSCALE_MODE = {
  GRAYSCALE: "grayscale",
  BW: "bw",
} as const;

export type GrayscaleMode = (typeof GRAYSCALE_MODE)[keyof typeof GRAYSCALE_MODE];

export type PreviewPair = {
  colorDataUrl: string;
  grayDataUrl: string;
};

const FILTER_GRAYSCALE = "grayscale(100%)";
const FILTER_BW = "grayscale(100%) contrast(200%) brightness(110%)";

function jpegBytesToDataUrl(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:image/jpeg;base64,${btoa(binary)}`;
}

function canvasFilterForMode(mode: GrayscaleMode): string {
  return mode === GRAYSCALE_MODE.BW ? FILTER_BW : FILTER_GRAYSCALE;
}

/** Render page 1 color vs filtered thumbs for the UI preview. */
export async function renderPreviewPair(
  file: File,
  options: GrayscalePdfOptions,
  pageNumber = 1,
): Promise<PreviewPair> {
  const engine = await getPdfEngine();
  const bytes = await fileToBytes(file);
  const pages = await engine.pdfToJpeg(bytes, { scale: 1, quality: 0.85 });
  const target = pages.find((p) => p.page === pageNumber);
  if (!target) throw new Error("Preview page render failed");

  const url = URL.createObjectURL(new Blob([new Uint8Array(target.bytes)], { type: "image/jpeg" }));
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });

    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = img.naturalWidth;
    colorCanvas.height = img.naturalHeight;
    colorCanvas.getContext("2d")!.drawImage(img, 0, 0);

    const grayCanvas = document.createElement("canvas");
    grayCanvas.width = img.naturalWidth;
    grayCanvas.height = img.naturalHeight;
    const grayCtx = grayCanvas.getContext("2d")!;
    grayCtx.filter = canvasFilterForMode(options.mode);
    grayCtx.drawImage(img, 0, 0);

    return {
      colorDataUrl: colorCanvas.toDataURL("image/jpeg", 0.85),
      grayDataUrl: grayCanvas.toDataURL("image/jpeg", 0.85),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
