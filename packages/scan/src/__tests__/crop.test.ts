import { describe, expect, it } from "vitest";
import { validateCropQuad } from "../crop";
import type { CropQuad } from "../types";

describe("validateCropQuad", () => {
  it("accepts an in-bounds clockwise rectangle", () => {
    const crop: CropQuad = { corners: [{ x: 10, y: 10 }, { x: 90, y: 10 }, { x: 90, y: 90 }, { x: 10, y: 90 }] };
    expect(validateCropQuad(crop, 100, 100)).toBe(true);
  });
  it("rejects out-of-bounds and crossing corners", () => {
    expect(validateCropQuad({ corners: [{ x: -1, y: 0 }, { x: 90, y: 0 }, { x: 90, y: 90 }, { x: 0, y: 90 }] }, 100, 100)).toBe(false);
    expect(validateCropQuad({ corners: [{ x: 0, y: 0 }, { x: 90, y: 90 }, { x: 90, y: 0 }, { x: 0, y: 90 }] }, 100, 100)).toBe(false);
  });
});

describe("validateCropQuad degenerate shapes", () => {
  it("rejects collinear, concave and counter-clockwise quads", () => {
    const q = (points: number[][]): CropQuad => ({ corners: points.map(([x, y]) => ({ x, y })) as CropQuad["corners"] });
    expect(validateCropQuad(q([[0, 0], [50, 0], [90, 0], [0, 90]]), 100, 100)).toBe(false);
    expect(validateCropQuad(q([[0, 0], [90, 0], [20, 20], [0, 90]]), 100, 100)).toBe(false);
    expect(validateCropQuad(q([[0, 0], [0, 90], [90, 90], [90, 0]]), 100, 100)).toBe(false);
  });
});
