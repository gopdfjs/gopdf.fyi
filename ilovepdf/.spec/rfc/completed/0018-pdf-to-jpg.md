# RFC 0018 - PDF to JPG

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective
Facilitate high-fidelity rendering of PDF pages into JPEG/PNG image formats.

## 2. Technical Specification
- **Core Library**: `pdfjs-dist`
- **Processing Logic**: 
    - Instantiate `pdfjsLib.getDocument()` and load page buffer.
    - Scale canvas output to target DPI (e.g., 200/300 DPI).
    - Stream output slices to avoid UI thread blocking.
    - Export using `canvas.toBlob()` or `toDataURL()`.

## 3. User Experience & Interface
- **Settings**: DPI picker (150, 300, 600) and Format selector (JPG, PNG).
- **Download**: Instant individual image download or bulk ZIP archive.

## 4. Success Criteria
- [x] Text rendering is sharp with correct anti-aliasing.
- [x] Support for highly complex PDFs with many vector paths.
- [x] Consistent color space mapping from PDF (CMYK/RGB) to JPG.

## 5. Rust/WASM Acceleration

**Decision: Use Rust/WASM via Web Worker for the image encoding step.**

`pdfjs-dist` renders PDF pages onto a Canvas — this rendering step must remain JS/Canvas since pdfjs has no WASM replacement yet. However, the bottleneck for high-DPI batch exports is the subsequent JPEG/PNG encoding: `canvas.toBlob()` is slow (sequential, blocks canvas) and produces larger files than a tuned Rust encoder.

**Split responsibility**:
1. **pdfjs (JS)** — render each page to an `ImageData` (pixel buffer via `getImageData()`).
2. **Rust/WASM Worker** — receive the raw RGBA pixel buffer + dimensions, encode as JPEG or PNG at the target quality, return compressed bytes.

```ts
import { pdfToImages } from "@pdf/pdf-wasm";

// pixelBuffers is an array of { data: Uint8ClampedArray, width, height }
// collected from pdfjs canvas renders
const jpegBuffers = await pdfToImages(pixelBuffers, { dpi: 300, format: "jpeg", quality: 0.92 });
```

**Scope of Rust work**: Accepts raw RGBA pixel data, uses the `image` crate to encode JPEG (with `mozjpeg`-compatible quality tuning) or PNG, and returns compressed bytes. No PDF parsing in Rust for this tool — that remains with pdfjs.
