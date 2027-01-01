export type NUpLayoutId = "1x2" | "2x1" | "2x2" | "2x3" | "4x4";
export type NUpSortOrder = "z-order" | "n-order";

export type NUpGrid = { cols: number; rows: number };

export const NUP_LAYOUTS: Record<NUpLayoutId, NUpGrid> = {
  "1x2": { cols: 1, rows: 2 },
  "2x1": { cols: 2, rows: 1 },
  "2x2": { cols: 2, rows: 2 },
  "2x3": { cols: 2, rows: 3 },
  "4x4": { cols: 4, rows: 4 },
};

export type NUpPdfOptions = {
  layout: NUpLayoutId;
  sortOrder?: NUpSortOrder;
  margin?: number;
  outerMargin?: number;
};

export function pagesPerSheet(grid: NUpGrid): number {
  return grid.cols * grid.rows;
}

export function computeNUpOutputPageCount(
  sourcePageCount: number,
  layout: NUpLayoutId,
): number {
  const perSheet = pagesPerSheet(NUP_LAYOUTS[layout]);
  return Math.ceil(sourcePageCount / perSheet);
}
