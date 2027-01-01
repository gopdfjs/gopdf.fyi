import type { Pixels, Point } from "../types";

/** Solid background with a convex polygon of another tone. */
export function synthetic(width: number, height: number, polygon: Point[], paper = 235, background = 30): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const inside = polygon.length > 0 && polygon.every((a, i) => {
      const b = polygon[(i + 1) % polygon.length];
      return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0;
    });
    data.set([...Array<number>(3).fill(inside ? paper : background), 255], (y * width + x) * 4);
  }
  return { width, height, data };
}
