import { PDFDocument } from "pdf-lib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildScannedPdf } from "../pdf";
import type { ScanPage } from "../types";

/** 1x1 JPEG; the stubbed canvas rewrites its frame header to the canvas size. */
const JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  "base64",
);

function jpegOf(width: number, height: number) {
  const bytes = new Uint8Array(JPEG);
  const frame = bytes.findIndex((b, i) => b === 0xff && bytes[i + 1] === 0xc2);
  new DataView(bytes.buffer).setUint16(frame + 5, height);
  new DataView(bytes.buffer).setUint16(frame + 7, width);
  return bytes;
}

const qualities: number[] = [];
function stubCanvas() {
  vi.stubGlobal("createImageBitmap", async (blob: Blob) => {
    const [width, height] = (await blob.text()).split("x").map(Number);
    return { width, height, close: vi.fn() };
  });
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ drawImage: vi.fn() }),
        toBlob: (done: (blob: Blob) => void, _type: string, quality: number) => {
          qualities.push(quality);
          done(new Blob([jpegOf(canvas.width, canvas.height)]));
        },
      };
      return canvas;
    },
  });
}

const page = (width: number, height: number): ScanPage => ({
  id: `${width}x${height}`, image: new Blob([`${width}x${height}`]), width, height, crop: null, filter: "photo",
});

describe("buildScannedPdf", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("writes one page per capture in order, within limits, reporting progress", async () => {
    stubCanvas();
    const progress: string[] = [];
    const blob = await buildScannedPdf([page(800, 600), page(3000, 4000)], {}, (c, t) => progress.push(`${c}/${t}`));
    const pdf = await PDFDocument.load(await blob.arrayBuffer());
    expect(pdf.getPages().map((p) => [p.getWidth(), p.getHeight()])).toEqual([[800, 600], [1860, 2480]]);
    expect(progress).toEqual(["1/2", "2/2"]);
    expect(qualities).toEqual([0.82, 0.82]);
  });
  it("rejects an empty queue and an oversized source", async () => {
    stubCanvas();
    await expect(buildScannedPdf([])).rejects.toThrow("At least one");
    await expect(buildScannedPdf([page(10000, 10000)])).rejects.toThrow("too large");
  });
});
