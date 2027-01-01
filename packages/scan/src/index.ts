import { PDFDocument } from "pdf-lib";

export type Point = { x: number; y: number };
export type CropQuad = { corners: [Point, Point, Point, Point] };
export type ScanFilter = "photo" | "grayscale" | "black-and-white";
export type ScanPage = { id: string; image: Blob; width: number; height: number; crop: CropQuad | null; filter: ScanFilter };
export type ScanOptions = { quality?: number; maxDimension?: number };

export function validateCropQuad(crop: CropQuad, width: number, height: number): boolean {
  const p = crop.corners;
  if (width <= 0 || height <= 0 || p.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x >= width || y >= height)) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) < 1) return false;
    if (sign && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}

export function detectDocumentQuad(image: ImageData): CropQuad | null {
  const { width, height, data } = image;
  if (!width || !height) return null;
  const step = Math.max(1, Math.ceil(Math.max(width, height) / 640));
  const luminance = (x: number, y: number) => { const i = (y * width + x) * 4; return .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]; };
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = step; y < height - step; y += step) for (let x = step; x < width - step; x += step) {
    const edge = Math.abs(luminance(x + step, y) - luminance(x - step, y)) + Math.abs(luminance(x, y + step) - luminance(x, y - step));
    if (edge > 90) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  }
  if (maxX < 0 || (maxX - minX) * (maxY - minY) < width * height * .08) return null;
  return { corners: [{ x: minX, y: minY }, { x: maxX, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }] };
}

export async function processScanPage(page: ScanPage, options: ScanOptions = {}): Promise<Blob> {
  const max = options.maxDimension ?? 2480;
  const bitmap = await createImageBitmap(page.image);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: page.filter !== "photo" });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  if (page.filter !== "photo") {
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const gray = .2126 * pixels.data[i] + .7152 * pixels.data[i + 1] + .0722 * pixels.data[i + 2];
      const value = page.filter === "grayscale" ? gray : gray > 170 ? 255 : 0;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    }
    ctx.putImageData(pixels, 0, 0);
  }
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image encoding failed")), "image/jpeg", options.quality ?? .82));
}

export async function buildScannedPdf(pages: ScanPage[], options: ScanOptions = {}, onProgress?: (current: number, total: number) => void): Promise<Blob> {
  if (!pages.length) throw new Error("At least one scan page is required");
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pages.length; i++) {
    const blob = await processScanPage(pages[i], options);
    const image = await pdf.embedJpg(await blob.arrayBuffer());
    const sheet = pdf.addPage([image.width, image.height]);
    sheet.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
    onProgress?.(i + 1, pages.length);
  }
  return new Blob([await pdf.save()], { type: "application/pdf" });
}
