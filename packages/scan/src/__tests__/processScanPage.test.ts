import { describe, expect, it } from "vitest";
import { applyFilter, warpedSize, warpQuad } from "../transform";
import type { CropQuad, Pixels } from "../types";
import { synthetic } from "./fixtures";

const quad: CropQuad = { corners: [{ x: 60, y: 40 }, { x: 320, y: 60 }, { x: 340, y: 250 }, { x: 40, y: 260 }] };
const pixel = (r: number, g: number, b: number): Pixels => ({ width: 1, height: 1, data: new Uint8ClampedArray([r, g, b, 255]) });

describe("perspective and filters", () => {
  it("sizes output from the longer opposing edges and never upscales", () => {
    expect(warpedSize(quad, 5000)).toEqual({ width: 301, height: 222 });
    expect(warpedSize(quad, 100)).toEqual({ width: 100, height: 74 });
  });
  it("maps the quad onto the whole rectangle", () => {
    const out = warpQuad(synthetic(400, 300, quad.corners), quad, 2480);
    // Inset by 2px: the polygon edge itself is antialiased by sampling.
    for (const [x, y] of [[2, 2], [out.width - 3, 2], [out.width - 3, out.height - 3], [2, out.height - 3], [150, 111]]) {
      expect(out.data[(y * out.width + x) * 4]).toBe(235);
    }
  });
  it("applies grayscale, threshold and photo", () => {
    const gray = pixel(255, 0, 0);
    applyFilter(gray, "grayscale");
    expect([...gray.data]).toEqual([54, 54, 54, 255]);
    const light = pixel(200, 200, 200), dark = pixel(100, 100, 100), photo = pixel(1, 2, 3);
    applyFilter(light, "black-and-white");
    applyFilter(dark, "black-and-white");
    applyFilter(photo, "photo");
    expect([light.data[0], dark.data[0], ...photo.data]).toEqual([255, 0, 1, 2, 3, 255]);
  });
});
