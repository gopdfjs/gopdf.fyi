import { validateCropQuad } from "./crop";
import type { CropQuad, Pixels, Point } from "./types";

const ANALYSIS_MAX = 640;
const MIN_AREA = 0.08;
const MAX_AREA = 0.98;

/** Otsu threshold over a 256-bin histogram. */
function otsu(values: Uint8Array): number {
  const histogram = new Array<number>(256).fill(0);
  for (const v of values) histogram[v]++;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];
  let count = 0, partial = 0, best = 0, threshold = 127;
  for (let i = 0; i < 256; i++) {
    count += histogram[i];
    partial += i * histogram[i];
    const rest = values.length - count;
    if (!count || !rest) continue;
    const variance = count * rest * (partial / count - (sum - partial) / rest) ** 2;
    if (variance > best) { best = variance; threshold = i; }
  }
  return threshold;
}

/**
 * Advisory candidate: the largest region whose tone differs from the frame border.
 * ponytail: corners are the extremes of x+y and x-y, which degrades near 45 degrees of
 * rotation, and global thresholding misses patterned backgrounds. The user confirms or
 * drags corners; a contour tracer is the upgrade path.
 */
export function detectDocumentQuad(image: Pixels): CropQuad | null {
  const { width, height, data } = image;
  if (width < 3 || height < 3) return null;
  const step = Math.max(1, Math.ceil(Math.max(width, height) / ANALYSIS_MAX));
  const w = Math.floor(width / step), h = Math.floor(height / step);
  const gray = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * step * width + x * step) * 4;
    gray[y * w + x] = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
  }
  const threshold = otsu(gray);
  let brightBorder = 0, border = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x && y && x < w - 1 && y < h - 1) continue;
    border++;
    if (gray[y * w + x] > threshold) brightBorder++;
  }
  const documentIsBright = brightBorder * 2 < border;
  const isDocument = (i: number) => (gray[i] > threshold) === documentIsBright;

  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  let bestSize = 0;
  let best: Point[] = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !isDocument(start)) continue;
    seen[start] = 1;
    stack.push(start);
    let size = 0;
    const start2 = { x: start % w, y: Math.floor(start / w) };
    const corners = [start2, start2, start2, start2];
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w, y = (i - x) / w;
      size++;
      const p = { x, y };
      if (x + y < corners[0].x + corners[0].y) corners[0] = p;
      if (x - y > corners[1].x - corners[1].y) corners[1] = p;
      if (x + y > corners[2].x + corners[2].y) corners[2] = p;
      if (x - y < corners[3].x - corners[3].y) corners[3] = p;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n >= 0 && n < w * h && !seen[n] && isDocument(n)) { seen[n] = 1; stack.push(n); }
      }
    }
    if (size > bestSize) { bestSize = size; best = corners; }
  }
  if (bestSize < w * h * MIN_AREA || bestSize > w * h * MAX_AREA) return null;
  const crop = { corners: best.map(({ x, y }) => ({ x: x * step, y: y * step })) as CropQuad["corners"] };
  return validateCropQuad(crop, width, height) ? crop : null;
}
