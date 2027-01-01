# RFC 0042 - Web Optimization (Linearization)

- **Status**: Completed
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2027-01-01

## Runtime Integration (RFC 0077)

`apps/web` uses `getPdfEngine()` and `@gopdfjs/engine` for capabilities the facade exposes. When the published engine lacks a capability, the app keeps a narrow app-owned helper and documents the gap.

**Gap documented here:** `@gopdfjs/engine@0.1.0` exposes `linearizePdf`, but it is not a linearizer. On a 5-page pdf-lib file it writes a placeholder dictionary (`/N 1 /H [ 0 0 ] /E 0 /T 0`) and `qpdf` cannot read the result (`expected n n obj`). The app must not call it.

## Summary

A new tool, `/tools/web-optimize`, rewrites a PDF into linearized ("Fast Web View") form inside a Web Worker. A viewer that fetches the file with HTTP byte ranges can show page 1 before the download finishes. The file never leaves the browser.

## 1. Decisions

| Decision | Choice | Why |
|----------|--------|-----|
| Linearizer | `qpdf` compiled to WASM (`@neslinesli93/qpdf-wasm@0.3.1`, qpdf 12.2.0) | Mature implementation of PDF 1.7 Annex F, including hint streams, plus its own verifier. Replaces the earlier plan to write one in Rust. |
| Licence | qpdf Apache-2.0, wrapper ISC | Compatible. No paid service. |
| Asset hosting | `qpdf.wasm` is bundled and served by the app | No CDN, no third-party request. |
| Threading | One Web Worker per run, terminated afterwards | `callMain` is synchronous; terminating frees the WASM heap. |
| Badge wording | "Fast Web View ready" | "DASH" is a video streaming protocol and does not apply to PDF. |
| Speed comparison | Bytes needed for page 1 (`/E`) against total size | Measured from the output file. No invented timings. |

## 2. Package placement

| Piece | Path |
|-------|------|
| Pure qpdf logic | `apps/web/lib/tools/helpers/linearize.ts` |
| Worker | `apps/web/lib/tools/helpers/linearize.worker.ts` |
| Page-facing API | `apps/web/lib/tools/webOptimize.ts` |
| Page | `apps/web/app/[locale]/tools/web-optimize/page.tsx` |
| Registry | `apps/web/lib/toolSlugRegistry.json`: `"web-optimize": "webOptimize"` |

## 3. Data model

```ts
type WebOptimizeError = "password" | "failed";
interface WebOptimizeResult {
  bytes: Uint8Array;
  firstPageBytes: number; // /E of the linearization dictionary
}
```

## 4. Pipeline

1. Read the file into bytes and transfer them to the worker.
2. `qpdf --linearize in.pdf out.pdf`. Exit 0 or 3 (warnings) continues.
3. `qpdf --check-linearization out.pdf` must exit 0, otherwise no file is offered.
4. Read `/E` from the first object, return bytes and `firstPageBytes`.
5. If step 2 fails and the input has an `/Encrypt` entry, return `password` and point the UI at Unlock PDF. Every other failure returns `failed`. The WASM build ignores `printErr` and returns exit code 2 for both causes, so the message text and `--requires-password` are not usable.

Structure streams are not re-encoded, so page content and images are preserved.

pdf.js also requests each page dictionary by range while opening a document (its last-page check), so it transfers more than `/E` before first paint. That is viewer behaviour, and page contents of later pages are not needed.

## 5. UI

Drop zone, file row with remove, one action button, then the badge, a "page 1 needs X of Y" line, and the download button. Errors render inline.

## 6. i18n keys

`Tools.webOptimize`, `ToolsCatalog.webOptimize.{title,homeDesc,pageDesc}`, `ToolPages.webOptimize.{action,processing,download,ready,firstPage,errorPassword,errorFailed}` in all 11 locales.

## 7. Tests

- Vitest: real qpdf WASM on a generated multi-page PDF. Linearization check passes, `/L` equals the file length, text of every page is unchanged, and the first `/E` bytes alone yield page 1. Password and garbage inputs map to the two error kinds.
- Playwright: upload, optimize, download, check the flag and page count, compare rendered pages of input and output, and assert no request leaves the app origin.

## 8. Success criteria

- [x] On a 20-page file, the first `/E` bytes alone yield page 1 text in pdf.js, the same prefix of the input does not, and `/E` is under a quarter of the file.
- [x] `qpdf --check-linearization` reports no errors and `/Linearized` is present.
- [x] Page count, per-page text and rendered pixels match the input.
- [x] No request leaves the app origin during optimization.

The earlier criterion "opens instantly regardless of total size" depended on the hosting server and could not be tested. The first criterion above is its testable form.
