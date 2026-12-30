# RFC 0057 - Rust/WASM Web Worker Architecture

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-21

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective

Define the canonical build pipeline and runtime integration pattern for Rust/WebAssembly modules used as Web Workers within GoPDF. This RFC is the shared reference for all tools that opt into WASM acceleration (see §6 for the tool decision matrix).

## 2. Why Rust/WASM (and When Not To)

### When WASM wins

Browser JavaScript is single-threaded and subject to garbage collection pauses. For operations that manipulate large byte buffers — recompressing image streams, converting pixel color spaces, or rewriting an entire PDF object graph — GC pressure and JS engine overhead cause measurable latency (often 5–10x slower than native speeds).

Rust compiled to WASM runs in a predictable linear-memory model with no GC, explicit ownership, and SIMD intrinsics. For compute-bound workloads on typed byte arrays, this eliminates both GC pauses and engine overhead.

### When to stay with JavaScript

Not every operation benefits. The rule: **if the bottleneck is I/O or algorithmic complexity rather than raw bytes-per-second throughput, stay in JS**.

See §6 for the per-tool decision matrix.

### SubtleCrypto exception

Browser `SubtleCrypto` (AES-GCM, SHA-256) runs on the browser's native crypto implementation, which is hardware-accelerated via AES-NI. A Rust WASM AES implementation will be slower. Always use `SubtleCrypto` for cryptographic operations.

## 3. Package Structure

The WASM module lives in its own workspace package so it can be versioned independently and consumed by the web app without coupling build steps.

```
packages/
  pdf-wasm/           ← Rust crate + wasm-pack output
    src/
      lib.rs          ← Public API exported to JS
      compress.rs     ← Deflate/zlib recompression
      image.rs        ← Pixel buffer ops (grayscale, JPEG re-encode)
      linearize.rs    ← PDF object graph rewrite
    Cargo.toml
    pkg/              ← wasm-pack output (gitignored, generated)
      pdf_wasm.js
      pdf_wasm_bg.wasm
      pdf_wasm.d.ts
    worker.ts         ← Worker entry point (imports WASM, routes messages)
    index.ts          ← Host-side proxy (creates Worker, wraps in Promise API)
```

## 4. Build Pipeline

### 4.1 Prerequisites

```bash
# Install Rust toolchain
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
rustup target add wasm32-unknown-unknown

# Install wasm-pack
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
```

### 4.2 Cargo.toml

```toml
[package]
name = "pdf-wasm"
version = "0.1.0"
edition = "2021"

[lib]
crate-type = ["cdylib"]

[dependencies]
wasm-bindgen = "0.2"
js-sys = "0.3"
flate2 = { version = "1", features = ["zlib"] }   # Deflate/zlib
image = { version = "0.25", default-features = false, features = ["jpeg", "png"] }

[profile.release]
opt-level = 3
lto = true
```

### 4.3 Build command

```bash
# Run from packages/pdf-wasm/
wasm-pack build --target web --out-dir pkg --release
```

`--target web` outputs ES module format (no Node.js glue), which is required for loading inside a Worker via `import`.

### 4.4 Turbopack / Next.js integration

Add to `apps/web/next.config.ts`:

```ts
const nextConfig: NextConfig = {
  turbopack: {
    resolveAlias: {
      canvas: "./lib/canvas-stub.ts",
    },
    // Treat .wasm files as assets served from /_next/static/wasm/
    rules: {
      "*.wasm": {
        loaders: ["@vercel/webpack-asset-loader"],
        as: "*.wasm",
      },
    },
  },
};
```

Add `@pdf/pdf-wasm` to `transpilePackages` and reference it in `packages/pdf-wasm/package.json`:

```json
{
  "name": "@pdf/pdf-wasm",
  "version": "0.1.0",
  "main": "./index.ts",
  "exports": {
    ".": "./index.ts",
    "./worker": "./worker.ts"
  }
}
```

## 5. Worker Integration Pattern

### 5.1 Worker entry point (`worker.ts`)

The Worker imports the WASM module synchronously (ES module Workers support top-level `await`) and handles typed message routing.

```ts
// packages/pdf-wasm/worker.ts
import init, { compress_pdf, images_to_pdf, pdf_to_images, grayscale_pdf, linearize_pdf } from "./pkg/pdf_wasm.js";

// Initialize WASM once when the Worker starts
await init();

self.onmessage = async (e: MessageEvent) => {
  const { id, op, payload } = e.data;

  try {
    let result: Uint8Array;

    switch (op) {
      case "compress":
        result = compress_pdf(payload.bytes, payload.level);
        break;
      case "images_to_pdf":
        result = images_to_pdf(payload.images, payload.options);
        break;
      case "pdf_to_images":
        result = pdf_to_images(payload.bytes, payload.dpi, payload.format);
        break;
      case "grayscale":
        result = grayscale_pdf(payload.bytes);
        break;
      case "linearize":
        result = linearize_pdf(payload.bytes);
        break;
      default:
        throw new Error(`Unknown op: ${op}`);
    }

    // Transfer the buffer back to the host without copying
    self.postMessage({ id, ok: true, result }, [result.buffer]);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err) });
  }
};
```

### 5.2 Host-side proxy (`index.ts`)

The host creates the Worker once (singleton per page lifecycle) and wraps each call in a Promise keyed by a message ID. Transferable objects (`ArrayBuffer`) avoid data copying across the thread boundary.

```ts
// packages/pdf-wasm/index.ts
let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, { resolve: (v: Uint8Array) => void; reject: (e: Error) => void }>();

function getWorker(): Worker {
  if (!worker) {
    // new URL(..., import.meta.url) is the standard pattern for bundler-aware Worker paths
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent) => {
      const { id, ok, result, error } = e.data;
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      ok ? p.resolve(result) : p.reject(new Error(error));
    };
  }
  return worker;
}

function call(op: string, payload: Record<string, unknown>, transfer: Transferable[] = []): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, op, payload }, transfer);
  });
}

export function compressPdf(bytes: Uint8Array, level: "low" | "recommended" | "extreme"): Promise<Uint8Array> {
  return call("compress", { bytes, level }, [bytes.buffer]);
}

export function imagesToPdf(images: Uint8Array[], options: object): Promise<Uint8Array> {
  const transfer = images.map((i) => i.buffer);
  return call("images_to_pdf", { images, options }, transfer);
}

export function pdfToImages(bytes: Uint8Array, dpi: number, format: "jpeg" | "png"): Promise<Uint8Array> {
  return call("pdf_to_images", { bytes, dpi, format }, [bytes.buffer]);
}

export function grayscalePdf(bytes: Uint8Array): Promise<Uint8Array> {
  return call("grayscale", { bytes }, [bytes.buffer]);
}

export function linearizePdf(bytes: Uint8Array): Promise<Uint8Array> {
  return call("linearize", { bytes }, [bytes.buffer]);
}
```

### 5.3 Usage in a tool page

```ts
import { compressPdf } from "@pdf/pdf-wasm";

const compressed = await compressPdf(inputBytes, "recommended");
```

No Worker lifecycle management needed in the tool — the singleton handles it.

## 6. Tool Decision Matrix

This is the authoritative record of WASM vs. JS decisions for every tool. These decisions are deliberate and should not be changed without updating this RFC.

| RFC | Tool | Decision | Reason |
|-----|------|----------|--------|
| 0008 | Compress PDF | **Rust/WASM** | Deflate/zlib recompression of byte streams; 5–10x faster than `pako` |
| 0017 | JPG to PDF | **Rust/WASM** | Batch JPEG/PNG re-encode of up to 100 images; avoids GC thrash |
| 0018 | PDF to JPG | **Rust/WASM** | Per-pixel buffer ops at 300–600 DPI; Canvas API is too slow for batches |
| 0028 | Grayscale PDF | **Rust/WASM** | Per-pixel RGB→Gray conversion on embedded image streams |
| 0042 | Web Optimize | **Rust/WASM** | Full PDF object graph rewrite (linearization); memory-intensive |
| 0006 | Merge PDF | **JS (pdf-lib)** | `copyPages()` is I/O bound (reading buffers), not CPU bound |
| 0007 | Split PDF | **JS (pdf-lib)** | Same as merge — structural op, not compute-intensive |
| 0019 | PDF to Word | **JS (pdfjs + docx)** | Bottleneck is spatial text clustering algorithm, not byte throughput |
| 0020 | OCR PDF | **JS (tesseract.js)** | Tesseract.js is already WASM internally; adding another WASM layer adds no benefit |
| 0021 | Protect PDF | **JS (SubtleCrypto)** | Browser SubtleCrypto is hardware-accelerated (AES-NI); WASM AES is slower |
| all others | Various | **JS** | No evidence of compute-bound bottleneck; benchmark before adding WASM |

## 7. Progress Reporting from WASM

For long-running operations (compress on large files, batch image conversion), the Worker should emit progress events before the final result:

```ts
// In worker.ts, inside a long operation:
self.postMessage({ id, ok: true, progress: 0.45 }); // 45% done
// ... continue work ...
self.postMessage({ id, ok: true, result }, [result.buffer]); // done
```

The host proxy distinguishes progress events (no `result` key) from completion events.

## 8. Testing Strategy

- Unit tests for Rust functions using `wasm-bindgen-test` run via `wasm-pack test --headless --chrome`
- Integration tests in the web app use `vitest` with `jsdom` and a mock Worker that runs synchronously
- Benchmark harness: `criterion` crate in Rust for micro-benchmarks; `performance.now()` in the tool page for end-to-end timing

## 9. Success Criteria

- [ ] `wasm-pack build` completes without errors; `pkg/` is generated
- [ ] Worker initializes and processes a 10 MB PDF without crashing
- [ ] Compress tool processes a 10 MB PDF in under 1 second (vs. current ~5 s target)
- [ ] No main-thread jank (zero `requestAnimationFrame` drops) during WASM processing
- [ ] WASM binary size is under 1 MB gzipped