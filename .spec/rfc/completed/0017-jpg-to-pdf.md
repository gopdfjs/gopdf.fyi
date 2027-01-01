# RFC 0017 - JPG to PDF

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective
Convert raster image files into search-optimized PDF documents.

## 2. Technical Specification
- **Core Library**: `@pdf-lib/pdf-lib`
- **Processing Logic**: 
    - Detect image dimensions and bit-depth.
    - Embed images as native `PDFXObject` resources.
    - Match page size exactly to image aspect ratio (A4, Auto, or Custom).
    - Result is a clean PDF wrapper for image assets.

## 3. User Experience & Interface
- **Batching**: Support for up to 100 images per conversion.
- **Sorting**: Visual reorder via list or grid.
- **Page Settings**: Margin (small, medium, large) and Orientation (Portrait, Landscape).

## 4. Success Criteria
- [x] Image quality is preserved with no forced compression.
- [x] Resulting PDF size is proportional to total image sizes.
- [x] Multiple images are correctly combined into a single multi-page PDF.

## 5. Rust/WASM Acceleration

**Decision: Use Rust/WASM via Web Worker.**

With up to 100 images, the current JS path encodes each image sequentially on the main thread using Canvas `toBlob()`, which causes noticeable UI jank and is ~3–5x slower than native image encoding. The Rust `image` crate encodes JPEG/PNG in a tight loop without GC pauses, and the Worker thread keeps the main thread fully responsive.

**Integration**: Import `imagesToPdf` from `@pdf/pdf-wasm` (see RFC 0057).

```ts
import { imagesToPdf } from "@pdf/pdf-wasm";

const result = await imagesToPdf(imageBuffers, {
  pageSize: "auto" | "a4" | "letter",
  margin: "small" | "medium" | "large",
  orientation: "portrait" | "landscape",
});
```

**Scope of Rust work**: The Rust function receives raw image buffers (JPEG, PNG, WEBP), decodes each with the `image` crate, fits them to the target page geometry, and writes a valid PDF using manual object construction (no pdf-lib dependency in WASM). The output `Uint8Array` is a complete PDF ready for download.
