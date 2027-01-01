import type { CropQuad, Pixels, Point, ScanFilter } from "./types";

const BLACK_AND_WHITE_THRESHOLD = 170;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Longer of each opposing edge pair, scaled down (never up) to `maxDimension`. */
export function warpedSize({ corners: [tl, tr, br, bl] }: CropQuad, maxDimension: number) {
  const width = Math.max(distance(tl, tr), distance(bl, br)) + 1;
  const height = Math.max(distance(tl, bl), distance(tr, br)) + 1;
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Projective map of the quad onto a rectangle, bilinear sampled. */
export function warpQuad(source: Pixels, crop: CropQuad, maxDimension: number): Pixels {
  const { width, height } = warpedSize(crop, maxDimension);
  const [p0, p1, p2, p3] = crop.corners;
  // Heckbert unit-square-to-quad homography.
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, sx = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, sy = p0.y - p1.y + p2.y - p3.y;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + k * p3.x;
  const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + k * p3.y;

  const data = new Uint8ClampedArray(width * height * 4);
  const src = source.data, sw = source.width, sh = source.height;
  for (let y = 0; y < height; y++) {
    const v = height === 1 ? 0 : y / (height - 1);
    for (let x = 0; x < width; x++) {
      const u = width === 1 ? 0 : x / (width - 1);
      const z = g * u + k * v + 1;
      const px = Math.min(sw - 1, Math.max(0, (a * u + b * v + p0.x) / z));
      const py = Math.min(sh - 1, Math.max(0, (d * u + e * v + p0.y) / z));
      const x0 = Math.floor(px), y0 = Math.floor(py);
      const x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1);
      const fx = px - x0, fy = py - y0;
      const o = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const top = src[(y0 * sw + x0) * 4 + c] * (1 - fx) + src[(y0 * sw + x1) * 4 + c] * fx;
        const bottom = src[(y1 * sw + x0) * 4 + c] * (1 - fx) + src[(y1 * sw + x1) * 4 + c] * fx;
        data[o + c] = top * (1 - fy) + bottom * fy;
      }
      data[o + 3] = 255;
    }
  }
  return { width, height, data };
}

/** Mutates `pixels` in place. */
export function applyFilter({ data }: Pixels, filter: ScanFilter): void {
  if (filter === "photo") return;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    data[i] = data[i + 1] = data[i + 2] = filter === "grayscale" ? gray : gray > BLACK_AND_WHITE_THRESHOLD ? 255 : 0;
  }
}
