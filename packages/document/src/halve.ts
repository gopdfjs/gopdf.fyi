import { PDFDocument } from "pdf-lib";

export type HalveOrientation = "vertical" | "horizontal";
export type HalvePdfOptions = { orientation: HalveOrientation; splitRatio?: number };
export type PageBox = { x: number; y: number; width: number; height: number };

export function clampSplitRatio(ratio = 0.5): number {
  return Number.isFinite(ratio) ? Math.min(0.95, Math.max(0.05, ratio)) : 0.5;
}

export function computeHalveBoxes(
  box: PageBox,
  orientation: HalveOrientation,
  splitRatio = 0.5,
): [PageBox, PageBox] {
  const ratio = clampSplitRatio(splitRatio);
  if (orientation === "vertical") {
    const firstWidth = box.width * ratio;
    return [
      { x: box.x, y: box.y, width: firstWidth, height: box.height },
      { x: box.x + firstWidth, y: box.y, width: box.width - firstWidth, height: box.height },
    ];
  }
  const firstHeight = box.height * ratio;
  return [
    { x: box.x, y: box.y + box.height - firstHeight, width: box.width, height: firstHeight },
    { x: box.x, y: box.y, width: box.width, height: box.height - firstHeight },
  ];
}

export async function halvePdf(input: Uint8Array, options: HalvePdfOptions): Promise<Uint8Array> {
  const source = await PDFDocument.load(input);
  const output = await PDFDocument.create();
  for (let index = 0; index < source.getPageCount(); index += 1) {
    const original = source.getPage(index);
    const media = original.getMediaBox();
    const boxes = computeHalveBoxes(media, options.orientation, options.splitRatio);
    for (const box of boxes) {
      const [page] = await output.copyPages(source, [index]);
      page.setMediaBox(box.x, box.y, box.width, box.height);
      page.setCropBox(box.x, box.y, box.width, box.height);
      output.addPage(page);
    }
  }
  return output.save();
}
