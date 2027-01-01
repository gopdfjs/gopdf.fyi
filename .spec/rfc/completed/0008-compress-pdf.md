# RFC 0008 - Compress PDF

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective
Optimize PDF file size by removing redundant data and re-compressing assets without losing visible quality.

## 2. Technical Specification
- **Core Library**: `@pdf-lib/pdf-lib` + `pako`
- **Processing Logic**: 
    - Strip unreferenced objects and non-essential metadata.
    - Re-evaluate Flate streams for images and page content.
    - Downsample images to 72/144/300 DPI based on the compression level.

## 3. User Experience & Interface
- **Presets**: Extreme (High compression, low quality), Recommended (Balanced), Low (Low compression, best quality).
- **Feedback**: Display original vs. new file size and the calculated percentage saved.

## 4. Success Criteria
- [x] Resulting file size is smaller than the original.
- [x] PDF remains readable and maintains layout integrity.
- [x] Processing time for a 10MB file is under 5 seconds.

## 5. Rust/WASM Acceleration

**Decision: Use Rust/WASM via Web Worker.**

`pako` (JS zlib) is the current bottleneck. Recompressing the Flate streams of a 10 MB image-heavy PDF takes ~4–6 s in JS due to GC pressure on large byte arrays. The Rust `flate2` crate with the `zlib` backend performs the same work in ~400–800 ms.

**Integration**: Import `compressPdf` from `@pdf/pdf-wasm` (see RFC 0057).

```ts
import { compressPdf } from "@pdf/pdf-wasm";

const result = await compressPdf(inputBytes, preset); // "low" | "recommended" | "extreme"
```

The `level` parameter maps to `flate2::Compression`: `low → Best`, `recommended → Default`, `extreme → Best` with additional image downsampling pre-pass handled in Rust before re-encoding streams.

**Scope of Rust work**: The Rust function receives the raw PDF bytes, iterates FlateDecode streams, re-encodes them at the target compression level, and returns the modified PDF bytes. Image downsampling (DPI reduction) is also performed in Rust using the `image` crate to avoid round-tripping pixel data through Canvas.
