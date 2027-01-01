import { describe, expect, it } from "vitest";
import { validateCropQuad, type CropQuad } from "./index";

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
