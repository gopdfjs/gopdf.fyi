import { describe, expect, it } from "vitest";
import { detectDocumentQuad } from "../detect";
import { synthetic } from "./fixtures";

const sheet = [{ x: 60, y: 40 }, { x: 320, y: 60 }, { x: 340, y: 250 }, { x: 40, y: 260 }];
const near = (actual: { x: number; y: number }[], expected: { x: number; y: number }[], tolerance: number) =>
  expected.forEach((p, i) => expect(Math.hypot(actual[i].x - p.x, actual[i].y - p.y)).toBeLessThanOrEqual(tolerance));

describe("detectDocumentQuad", () => {
  it("finds a skewed bright sheet on a dark background", () => {
    near(detectDocumentQuad(synthetic(400, 300, sheet))!.corners, sheet, 6);
  });
  it("finds a dark sheet on a bright background", () => {
    near(detectDocumentQuad(synthetic(400, 300, sheet, 40, 220))!.corners, sheet, 6);
  });
  it("returns null for a blank frame or a speck", () => {
    expect(detectDocumentQuad(synthetic(400, 300, []))).toBeNull();
    expect(detectDocumentQuad(synthetic(400, 300, [{ x: 1, y: 1 }, { x: 20, y: 1 }, { x: 20, y: 20 }, { x: 1, y: 20 }]))).toBeNull();
  });
  it("analyses a large frame downsampled and reports source coordinates", () => {
    const big = sheet.map(({ x, y }) => ({ x: x * 5, y: y * 5 }));
    near(detectDocumentQuad(synthetic(2000, 1500, big))!.corners, big, 24);
  });
});
