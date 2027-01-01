import { PDFDocument } from "pdf-lib";
import { validateCropQuad } from "./crop";
import { applyFilter, warpQuad } from "./transform";
import type { ScanOptions, ScanPage } from "./types";

const DEFAULT_QUALITY = 0.82;
const DEFAULT_MAX_DIMENSION = 2480;
const MAX_SOURCE_PIXELS = 40_000_000;

/** Crop, perspective-correct, filter and JPEG-encode one capture. Preview and export share it. */
export async function processScanPage(page: ScanPage, options: ScanOptions = {}): Promise<Blob> {
  const max = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const bitmap = await createImageBitmap(page.image);
  const canvas = document.createElement("canvas");
  try {
    if (bitmap.width * bitmap.height > MAX_SOURCE_PIXELS) throw new Error("Image too large");
    if (page.crop && !validateCropQuad(page.crop, bitmap.width, bitmap.height)) throw new Error("Invalid crop");
    // A crop samples the full-resolution source; warpQuad applies the size limit afterwards.
    const scale = page.crop ? 1 : Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    if (page.crop || page.filter !== "photo") {
      let pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      if (page.crop) {
        const warped = warpQuad(pixels, page.crop, max);
        canvas.width = warped.width;
        canvas.height = warped.height;
        pixels = context.createImageData(warped.width, warped.height);
        pixels.data.set(warped.data);
      }
      applyFilter(pixels, page.filter);
      context.putImageData(pixels, 0, 0);
    }
    return await new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Image encoding failed"))),
        "image/jpeg",
        options.quality ?? DEFAULT_QUALITY,
      ),
    );
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}

/** One PDF page per capture, in queue order, sized to the processed image. */
export async function buildScannedPdf(
  pages: ScanPage[],
  options: ScanOptions = {},
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  if (!pages.length) throw new Error("At least one scan page is required");
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pages.length; i++) {
    const blob = await processScanPage(pages[i], options);
    const image = await pdf.embedJpg(await blob.arrayBuffer());
    pdf.addPage([image.width, image.height]).drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
    onProgress?.(i + 1, pages.length);
  }
  return new Blob([(await pdf.save()) as BlobPart], { type: "application/pdf" });
}
