import type { CropQuad } from "./types";

/** In bounds, convex, clockwise (so it cannot mirror or self-cross). */
export function validateCropQuad(crop: CropQuad, width: number, height: number): boolean {
  const p = crop.corners;
  if (width <= 0 || height <= 0) return false;
  if (p.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > width - 1 || y > height - 1)) return false;
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4];
    // y grows downward, so a clockwise turn on screen has a positive cross product.
    if ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) < 1) return false;
  }
  return true;
}
