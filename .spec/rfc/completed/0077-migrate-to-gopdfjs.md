# RFC 0077 - Migrate Product to GOPDFJS

- **Status**: Completed
- **Author**: Antigravity
- **Date**: 2026-07-26
- **Completed**: 2026-08-02

## 1. Objective

Migrate the product application (`ilovepdf`) from duplicate local workspace packages (`@gopdf/*` algorithm packages) to the published **`@gopdfjs/engine`** + **`@gopdfjs/adapter-browser`** consumer API.

Goals:

- One browser entry: `getPdfEngine()` → `Gopdf` facade (compress, merge, OCR, compare, …).
- No direct `@gopdfjs/plugin-*` or legacy `@gopdf/{document,extract,…}` imports in `apps/web`.
- UI-only helpers (Fabric scale, redact pattern scan, compare canvas clone, form-filler descriptors) live under `apps/web/lib/tools/helpers/`.
- Remove `pdfjs-dist` from `apps/web` direct dependencies; rasterize via `engine.pdfToJpeg()` / `engine.analyzePdf()`.

## 2. Architecture & Design Principles

| Rule | Detail |
|------|--------|
| **Pure engine API** | App imports only `@gopdfjs/engine`, `@gopdfjs/adapter-browser` (init), and `@gopdf/i18n` / `@gopdf/component`. |
| **No plugin imports** | `@gopdfjs/plugin-*` are engine-internal (`private: true`). Never `export * from "@gopdfjs/plugin-extract/ocr"` — that subpath does not exist. |
| **Thin tool wrappers** | `apps/web/lib/tools/*.ts` adapt `File` ↔ `Uint8Array` and call `engine.*()` (or local pdf-lib helpers where npm `0.1.0` lacks engine methods); preserve page import paths (`@/lib/tools/merge`, etc.). |
| **Singleton engine** | `createBrowserAdapter()` is async (WASM + pdf.js + tesseract). Reuse one `getPdfEngine()` promise per tab. |
| **Client-only** | All `getPdfEngine()` usage in `"use client"` code. SSR guard returns a never-resolving promise. |
| **UI helpers** | Fabric/compare/redact/form helpers: vendored under `apps/web/lib/tools/helpers/` when not exported from `@gopdfjs/engine@0.1.0`. |

### Anti-patterns (do not ship)

```ts
// WRONG — plugin subpaths are not a public API
export * from "@gopdfjs/plugin-extract/ocr";

// WRONG — bypasses engine facade
import { mergePdfs } from "@gopdfjs/plugin-struct";

// WRONG — legacy package re-export after web migration
export * from "@gopdf/extract/ocr";

// WRONG — app-level pdf.js
import { pdfjs } from "pdfjs-dist";
```

### Correct pattern

```ts
import { getPdfEngine } from "@/lib/pdfEngine";
import { fileToBytes } from "@/lib/fileBytes";

const engine = await getPdfEngine();
const bytes = await fileToBytes(file);
return engine.ocr(bytes, "eng", onProgress);
```

Reference implementation: `gopdfjs/apps/demo` (`getBrowserEngine()` + `runToolDemo()`).

## 3. Package & File Placement

| Layer | Path | Responsibility |
|-------|------|----------------|
| Dependencies | `apps/web/package.json` | `@gopdfjs/engine@^0.1.0`, `@gopdfjs/adapter-browser@^0.1.0`; `@gopdf/i18n`, `@gopdf/component` workspace |
| Engine manager | `apps/web/lib/pdfEngine.ts` | `getPdfEngine()` singleton |
| File I/O | `apps/web/lib/fileBytes.ts` | `fileToBytes`, `filesToBytes` |
| Page render (no app pdf.js) | `apps/web/lib/pdfPageRender.ts` | `getPdfPageCount`, `renderPdfPageToCanvas` via `engine.analyzePdf` / `engine.pdfToJpeg` |
| Local helpers | `apps/web/lib/tools/helpers/` | Fabric, resize/reverse pdf-lib, pdfToExcel table pipeline, redact patterns, form-filler, etc. |
| Tool wrappers | `apps/web/lib/tools/*.ts` | `engine.*()` adapters for every tool page |
| Next bundler | `apps/web/next.config.ts` | `transpilePackages`, `outputFileTracingRoot` = monorepo root, `canvas` stub alias |
| Removed | `apps/web/lib/pdfWorker.ts` | Deleted — app never imports pdf.js directly |

### Removed packages (2026-08-02)

Deleted from `packages/`: `shrink`, `grayscale`, `annotate`, `author`, `diff`, `extract`, `inspect`, `redact`, `repair`, `page-render`, `browser-files`, `document`.

Keep: `packages/i18n`, `packages/component`; dev CLIs: `tools/locale-cli`, `tools/pdf-cli`.

### npm `0.1.0` gaps (vendored in app)

Published `@gopdfjs/engine@0.1.0` does not export or implement everything the migrated app needs. Shipped workarounds:

| Feature | App location | Notes |
|---------|--------------|-------|
| Fabric annotate helpers | `helpers/fabricAnnotations.ts`, `editCanvasScale.ts`, `scaleSerializedFabricObjects.ts` | Types from `@gopdfjs/engine` |
| `resizePdf` / `reversePdf` | `helpers/resizeHelpers.ts`, `reverseHelpers.ts` | pdf-lib; not on `Gopdf` in 0.1.0 |
| pdf→Excel table UI | `helpers/pdfToExcel/*`, `pdfToExcelAnalysis.ts` | Uses `engine.extractPdfTextRuns` + local detect/export |

Upgrade path: publish `@gopdfjs/engine` > `0.1.0` with missing exports/methods, then delete vendored copies.

## 4. Engine Manager

```typescript
// apps/web/lib/pdfEngine.ts
import { createEngine } from "@gopdfjs/engine";
import { createBrowserAdapter } from "@gopdfjs/adapter-browser";
import type { Gopdf } from "@gopdfjs/engine";

let enginePromise: Promise<Gopdf> | null = null;

export function getPdfEngine(): Promise<Gopdf> {
  if (typeof window === "undefined") return new Promise(() => {});
  enginePromise ??= createBrowserAdapter().then((adapter) => createEngine(adapter));
  return enginePromise;
}
```

`createBrowserAdapter()` wires: WASM engine, pdf.js runtime, canvas port, **OCR port** (`tesseract.js` in Web Workers). Browser OCR does **not** require Node adapter.

## 5. Tool Wrapper Patterns

### 5.1 OCR (`apps/web/lib/tools/ocr.ts`)

RFC 0020 searchable-PDF overlay is out of scope; `engine.ocr()` returns **plain text** (same as legacy `@gopdf/extract/ocr`).

Pipeline (inside engine): `pdfToJpeg` per page → `adapter.ocr.recognize()` → join with `\n\n`.

### 5.2 Compress (`apps/web/lib/tools/compress.ts`)

UI `CompressLevel` maps to engine `CompressionLevel`: `low` → `low`, `med` → `recommended`, `high` → `extreme`.

### 5.3 Structural tools

Most: `fileToBytes` / `filesToBytes` + `engine.*()`.

**Exceptions (local pdf-lib):** `resize.ts`, `reverse.ts` → `helpers/resizeHelpers.ts`, `helpers/reverseHelpers.ts`.

### 5.4 Extract / convert

| Wrapper | Implementation |
|---------|----------------|
| `pdfToJpg` | `engine.pdfToJpeg` |
| `pdfToText` | `engine.pdfToText` + `helpers/pdfToTextFormatters.ts` |
| `pdfToWord` | `engine.pdfToWord` |
| `pdfToExcel` | `helpers/pdfToExcelAnalysis.ts` (`extractPdfTextRuns` + local table detect) |
| `pdfToPpt` | `engine.pdfToPpt` |
| `pdfToEpub` | `engine.pdfToEpub` |
| `extractImages` | `engine.extractImages` |
| `textRuns` | `engine.extractPdfTextRuns` |

### 5.5 Edit / annotate

- `edit.ts` → `engine.applyEdits`
- `fabricAnnotations.ts`, `editCanvasScale.ts`, `scaleSerializedFabricObjects.ts` → thin re-exports of `helpers/*`
- Edit page background: `engine.pdfToJpeg`

### 5.6 Compare

- `openCompareSession` → `engine.createCompareSession`
- `cloneCanvas` in `helpers/cloneCanvas.ts`

### 5.7 Redact

- `redactPdf` → `engine.redactPdf`
- `findPatternRegions` → `helpers/redactPatterns.ts`

### 5.8 Inspect / repair / author

- `understand` → `engine.analyzePdf`
- `repair` → `engine.repairPdf` / `repairPdfBatch`
- `htmlToPdf`, `markdownToPdf` → `engine.htmlToPdf`, `engine.markdownToHtml`
- `grayscale` → `engine.grayscalePdf`

## 6. Next.js Bundler

```typescript
// apps/web/next.config.ts — monorepo tracing root (Vercel / pnpm workspace)
const monorepoRoot = path.resolve(appDir, "../..");

transpilePackages: ["react-pdf", "@gopdf/component", "@gopdfjs/engine", "@gopdfjs/adapter-browser"],
outputFileTracingRoot: monorepoRoot,
turbopack: {
  resolveAlias: { canvas: path.join(appDir, "lib/canvas-stub.ts") },
},
```

Dev port: **5192** (`apps/web/package.json`, `ws/prj/port.md`).

## 7. Implementation Status

| Area | Status |
|------|--------|
| `pdfEngine.ts`, `fileBytes.ts`, `pdfPageRender.ts` | Done |
| All `apps/web/lib/tools/*` wrappers | Done |
| `apps/web/lib/tools/helpers/*` | Done |
| Tool pages off `pdfjs` / `@/lib/pdfWorker` | Done |
| Compare → `CompareSession` | Done |
| Delete obsolete `packages/*` algorithm dirs | Done |
| CI: npm `@gopdfjs/*@^0.1.0` (no sibling `link:`) | Done |
| `pnpm --filter @gopdf/web build` | Done |

## 8. Success Criteria

- [x] `apps/web` tool layer uses `getPdfEngine()` only (no `@gopdfjs/plugin-*`, no algorithm `@gopdf/*`).
- [x] OCR via `engine.ocr()` (not plugin-extract, not local tesseract).
- [x] `pdfjs-dist` removed from `apps/web/package.json` direct dependencies.
- [x] UI components compile; `pnpm --filter @gopdf/web build` succeeds.
- [x] Obsolete `packages/{shrink,extract,…}` deleted; `pnpm check:deps` / package tests updated.
- [x] CI uses published `@gopdfjs/engine` + `@gopdfjs/adapter-browser` (no `../../gopdfjs/…` workspace path).
- [x] Manual smoke: OCR, edit, compare, redact, compress on `http://localhost:5192/en-US/tools/*`.

## 9. Verification

```bash
pnpm install
pnpm --filter @gopdf/web build
pnpm --filter @gopdf/web dev   # http://localhost:5192/en-US/tools/ocr
```

Grep guards (no hits in `apps/web` source; exclude `.next/`, `node_modules/`, `build-error.log`):

```bash
rg '@gopdfjs/plugin-' apps/web --glob '!**/.next/**' --glob '!**/node_modules/**' --glob '!**/build-error.log'
rg '@gopdf/(document|extract|page-render|shrink)' apps/web --glob '!**/.next/**' --glob '!**/node_modules/**'
rg 'pdfjs-dist' apps/web/package.json
```

## 10. Follow-up RFCs

- **0059**: OCR searchable PDF (invisible text layer) — `engine.ocr()` is text-only today.
- **Housekeeping** (no RFC): remove unused `react-pdf` dep; update `README.md` package table; publish `@gopdfjs/engine` > `0.1.0` to drop vendored resize/reverse/fabric helpers.
