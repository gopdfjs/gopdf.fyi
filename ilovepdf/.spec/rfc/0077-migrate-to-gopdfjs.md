# RFC 0077 - Migrate Product to GOPDFJS

- **Status**: In Progress
- **Author**: Antigravity
- **Date**: 2026-07-26
- **Updated**: 2026-08-02

## 1. Objective

Migrate the product application (`ilovepdf`) from duplicate local workspace packages (`@gopdf/*` algorithm packages) to the published **`@gopdfjs/engine`** + **`@gopdfjs/adapter-browser`** consumer API.

Goals:

- One browser entry: `getPdfEngine()` → `Gopdf` facade (compress, merge, OCR, compare, …).
- No direct `@gopdfjs/plugin-*` or legacy `@gopdf/{document,extract,…}` imports in `apps/web`.
- UI-only helpers (Fabric scale, redact pattern scan, compare canvas clone, form-filler descriptors) live under `apps/web/lib/tools/helpers/`.
- Remove `pdfjs-dist` from `apps/web` dependencies; rasterize via `engine.pdfToJpeg()` / `engine.analyzePdf()`.

## 2. Architecture & Design Principles

| Rule | Detail |
|------|--------|
| **Pure engine API** | App imports only `@gopdfjs/engine`, `@gopdfjs/adapter-browser` (init), and `@gopdf/i18n` / `@gopdf/component`. |
| **No plugin imports** | `@gopdfjs/plugin-*` are engine-internal (`private: true`). Never `export * from "@gopdfjs/plugin-extract/ocr"` — that subpath does not exist. |
| **Thin tool wrappers** | `apps/web/lib/tools/*.ts` adapt `File` ↔ `Uint8Array` and call `engine.*()`; preserve existing page import paths (`@/lib/tools/merge`, etc.). |
| **Singleton engine** | `createBrowserAdapter()` is async (WASM + pdf.js + tesseract). Reuse one `getPdfEngine()` promise per tab. |
| **Client-only** | All `getPdfEngine()` usage in `"use client"` code. SSR guard returns a never-resolving promise. |
| **UI helpers** | Fabric/compare/redact/form helpers: re-export from `@gopdfjs/engine` when available; otherwise copy pure functions into `apps/web/lib/tools/helpers/`. |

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
| Workspace link | `pnpm-workspace.yaml` | `'../../gopdfjs/gopdfjs/packages/*'` (dev); publish as `workspace:*` → npm `^0.1.0` for CI |
| Dependencies | `apps/web/package.json` | `@gopdfjs/engine`, `@gopdfjs/adapter-browser`; remove algorithm `@gopdf/*`; keep `@gopdf/i18n`, `@gopdf/component` |
| Engine manager | `apps/web/lib/pdfEngine.ts` | `getPdfEngine()` singleton |
| File I/O | `apps/web/lib/fileBytes.ts` | `fileToBytes`, `filesToBytes` |
| Page render (no pdf.js) | `apps/web/lib/pdfPageRender.ts` | `getPdfPageCount`, `renderPdfPageToCanvas` via `engine.analyzePdf` / `engine.pdfToJpeg` |
| Local helpers | `apps/web/lib/tools/helpers/` | Redact patterns, compare `cloneCanvas`, pdfToText formatters, form-filler descriptors, etc. |
| Tool wrappers | `apps/web/lib/tools/*.ts` | `engine.*()` adapters for every tool page |
| Next bundler | `apps/web/next.config.ts` | `transpilePackages`, `turbopack.root` = `ws/prj` (resolve symlinked gopdfjs outside repo) |
| Removed | `apps/web/lib/pdfWorker.ts` | Deleted — app never imports pdf.js directly |

### Removed packages (2026-08-02)

Deleted from `packages/`: `shrink`, `grayscale`, `annotate`, `author`, `diff`, `extract`, `inspect`, `redact`, `repair`, `page-render`, `browser-files`, `document`.

Keep: `packages/i18n`, `packages/component`; dev CLIs: `tools/locale-cli`, `tools/pdf-cli`.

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

```typescript
export async function ocrPdf(
  file: File,
  lang = "eng",
  onProgress?: (fraction: number) => void,
): Promise<string> {
  const engine = await getPdfEngine();
  return engine.ocr(await fileToBytes(file), lang, onProgress);
}
```

### 5.2 Compress (`apps/web/lib/tools/compress.ts`)

UI `CompressLevel` maps to engine `CompressionLevel`:

| UI | Engine |
|----|--------|
| `low` | `low` |
| `med` | `recommended` |
| `high` | `extreme` |

### 5.3 Structural tools

`merge`, `split`, `rotate`, `protect`, `unlock`, `organize`, `crop`, `watermark`, `sign`, `halve`, `nUp`, `resize`, `reverse`, `headerFooter`, `pageNumbers`, `jpgToPdf` — `filesToBytes` / `fileToBytes` + matching `engine.*()` method.

### 5.4 Extract / convert

| Wrapper | Engine method |
|---------|----------------|
| `pdfToJpg` | `pdfToJpeg` → `{ blob, page }[]` |
| `pdfToText` | `pdfToText` + local formatters (`helpers/pdfToTextFormatters.ts`) |
| `pdfToWord` | `pdfToWord` |
| `pdfToExcel` | `pdfToExcel` |
| `pdfToPpt` | `pdfToPpt` |
| `pdfToEpub` | `pdfToEpub` |
| `extractImages` | `extractImages` |
| `textRuns` | `extractPdfTextRuns` |

### 5.5 Edit / annotate

- `edit.ts` → `engine.applyEdits`
- `fabricAnnotations.ts`, `editCanvasScale.ts`, `scaleSerializedFabricObjects.ts` → re-export from `@gopdfjs/engine`
- Edit page background: `engine.pdfToJpeg` (not `pdfjs.getDocument`)

### 5.6 Compare

- `openCompareSession(fileA, fileB)` → `engine.createCompareSession`
- `CompareViewer` uses `CompareSession` (`getPagePair`, `diffText`, `getVisualDiff`)
- `cloneCanvas` in `helpers/cloneCanvas.ts`

### 5.7 Redact

- `redactPdf` → `engine.redactPdf`
- `findPatternRegions` → `helpers/redactPatterns.ts` (uses `engine.extractPdfTextRuns`)
- Coords: `helpers/pdfCoords.ts` (types from `@gopdfjs/engine`)

### 5.8 Inspect / repair / author

- `understand` → `engine.analyzePdf`
- `repair` → `engine.repairPdf` / `repairPdfBatch`
- `htmlToPdf`, `markdownToPdf` → `engine.htmlToPdf`, `engine.markdownToHtml`
- `grayscale` → `engine.grayscalePdf`

## 6. Next.js Bundler

gopdfjs is linked outside `ilovepdf` via `pnpm-workspace.yaml`. Turbopack must allow files above the app root:

```typescript
// apps/web/next.config.ts
const wsPrjRoot = path.resolve(appDir, "../../../.."); // ws/prj

turbopack: {
  root: wsPrjRoot,
  resolveAlias: { canvas: path.join(appDir, "lib/canvas-stub.ts") },
},
outputFileTracingRoot: wsPrjRoot,
transpilePackages: ["@gopdfjs/engine", "@gopdfjs/adapter-browser", "@gopdf/component", "react-pdf"],
```

Dev port: **5192** (`apps/web/package.json`, `ws/prj/port.md`).

## 7. Implementation Status (2026-08-02)

| Area | Status |
|------|--------|
| `pdfEngine.ts`, `fileBytes.ts`, `pdfPageRender.ts` | Done |
| All `apps/web/lib/tools/*` engine wrappers | Done |
| `apps/web/lib/tools/helpers/*` | Done |
| Tool pages off `pdfjs` / `@/lib/pdfWorker` | Done |
| Compare → `CompareSession` | Done |
| `next build` green | Done |
| Delete obsolete `packages/*` algorithm dirs | Done (2026-08-02) |
| Point deps at npm `@gopdfjs/*@^0.1.0` (no workspace link) | **Not started** |
| Remove `react-pdf` / audit transitive `pdfjs-dist` in bundle | **Not verified** |

## 8. Success Criteria

- [x] `apps/web` tool layer uses `getPdfEngine()` only (no `@gopdfjs/plugin-*`, no algorithm `@gopdf/*`).
- [x] OCR via `engine.ocr()` (not plugin-extract, not local tesseract).
- [x] `pdfjs-dist` removed from `apps/web/package.json` direct dependencies.
- [x] UI components compile; `pnpm --filter @gopdf/web build` succeeds.
- [x] Obsolete `packages/{shrink,extract,…}` deleted; `pnpm check:deps` / package tests updated.
- [ ] CI uses published `@gopdfjs/engine` + `@gopdfjs/adapter-browser` (no `../../gopdfjs/…` workspace path).
- [ ] Manual smoke: OCR, edit, compare, redact, compress on `http://localhost:5192/en-US/tools/*`.

## 9. Verification

```bash
pnpm install
pnpm --filter @gopdf/web build
pnpm --filter @gopdf/web dev   # http://localhost:5192/en-US/tools/ocr
```

Grep guards (should return no hits under `apps/web` except `@gopdf/i18n`, `@gopdf/component`):

```bash
rg '@gopdfjs/plugin-' apps/web --glob '!**/.next/**' --glob '!**/node_modules/**'
rg '@gopdf/(document|extract|page-render|shrink)' apps/web --glob '!**/.next/**' --glob '!**/node_modules/**'
rg 'pdfjs-dist' apps/web/package.json
```

## 10. Follow-up RFCs

- **0078** (proposed): Delete obsolete `packages/*` algorithm dirs + update `pnpm check:deps` / Vitest package graph.
- **0059**: OCR searchable PDF (invisible text layer) — still separate; `engine.ocr()` is text-only today.
