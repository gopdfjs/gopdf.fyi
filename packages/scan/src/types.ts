export type Point = { x: number; y: number };
/** Source-image pixels; order: top-left, top-right, bottom-right, bottom-left. */
export type CropQuad = { corners: [Point, Point, Point, Point] };
export type ScanFilter = "photo" | "grayscale" | "black-and-white";
export type ScanPage = { id: string; image: Blob; width: number; height: number; crop: CropQuad | null; filter: ScanFilter };
export type ScanOptions = { quality?: number; maxDimension?: number };
/** Structural subset of `ImageData`, so pixel functions run without a DOM. */
export type Pixels = { width: number; height: number; data: Uint8ClampedArray };
