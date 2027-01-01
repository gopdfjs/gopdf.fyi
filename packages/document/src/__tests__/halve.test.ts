import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { clampSplitRatio, computeHalveBoxes, halvePdf } from "../halve";

describe("halve geometry", () => {
  it("clamps invalid and out-of-range split ratios", () => {
    expect(clampSplitRatio(-1)).toBe(0.05);
    expect(clampSplitRatio(2)).toBe(0.95);
    expect(clampSplitRatio(Number.NaN)).toBe(0.5);
  });

  it("creates adjacent vertical halves whose union is the source box", () => {
    const [left, right] = computeHalveBoxes({ x: 10, y: 20, width: 200, height: 300 }, "vertical", 0.4);
    expect(left).toEqual({ x: 10, y: 20, width: 80, height: 300 });
    expect(right).toEqual({ x: 90, y: 20, width: 120, height: 300 });
  });

  it("creates top then bottom horizontal halves without gaps", () => {
    const [top, bottom] = computeHalveBoxes({ x: 4, y: 8, width: 100, height: 200 }, "horizontal", 0.25);
    expect(top).toEqual({ x: 4, y: 158, width: 100, height: 50 });
    expect(bottom).toEqual({ x: 4, y: 8, width: 100, height: 150 });
    expect(top.y).toBe(bottom.y + bottom.height);
  });
});

describe("halvePdf", () => {
  it("outputs exactly two constrained pages per input page in source order", async () => {
    const source = await PDFDocument.create();
    source.addPage([200, 300]);
    source.addPage([400, 500]);
    const result = await PDFDocument.load(await halvePdf(await source.save(), { orientation: "vertical" }));
    expect(result.getPageCount()).toBe(4);
    expect(result.getPage(0).getMediaBox().width).toBe(100);
    expect(result.getPage(1).getMediaBox().width).toBe(100);
    expect(result.getPage(2).getMediaBox().width).toBe(200);
    expect(result.getPage(3).getMediaBox().width).toBe(200);
    expect(result.getPage(0).getMediaBox().x + result.getPage(0).getMediaBox().width).toBe(result.getPage(1).getMediaBox().x);
  });
});
