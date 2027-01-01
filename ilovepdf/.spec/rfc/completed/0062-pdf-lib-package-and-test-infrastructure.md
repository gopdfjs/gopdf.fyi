# RFC 0062 - `packages/pdf-lib` Package

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective

Address two interconnected structural deficits in the monorepo:

1. **No proper library package** — all 19 PDF processing functions live in `apps/web/lib/tools/`, tightly coupled to the Next.js app, impossible to test without a browser, and not reusable from CLI tools or future apps.
2. **No test runner in the main packages** — `apps/web` and `packages/ui` have zero coverage; the turbo `test` task silently no-ops for both.

## 2. Proposed Solution

### 2.1 New Package: `packages/pdf-lib` (`@gopdf/pdf-lib`)

Extract all **pure, browser-agnostic** PDF processing logic from `apps/web/lib/tools/` into a new first-class monorepo package.

#### What moves in

| Source file | Notes |
|---|---|
| `merge.ts` | Pure `pdf-lib` |
| `split.ts` | Pure `pdf-lib` |
| `rotate.ts` | Pure `pdf-lib` |
| `organize.ts` | Pure `pdf-lib` |
| `watermark.ts` | Pure `pdf-lib` |
| `headerFooter.ts` | Pure `pdf-lib` |
| `pageNumbers.ts` | Pure `pdf-lib` |
| `crop.ts` | Pure `pdf-lib` |
| `protect.ts` | Pure `@cantoo/pdf-lib` |
| `unlock.ts` | Pure `pdf-lib` |
| `jpgToPdf.ts` | Pure `pdf-lib` |
| `sign.ts` | Pure `pdf-lib` |
| `readFile.ts` | Shared `FileReader` utility |

#### What stays in `apps/web/lib/tools/`

These require **browser-only APIs** (`OffscreenCanvas`, pdfjs Web Worker, canvas rendering) and cannot run in Node without heavy stubs:

| File | Reason |
|---|---|
| `compress.ts` | `OffscreenCanvas` + pdfjs Worker |
| `pdfToWord.ts` | `OffscreenCanvas` + pdfjs Worker + `docx` |
| `pdfToJpg.ts` | canvas rendering |
| `extractImages.ts` | canvas + pdfjs |
| `ocr.ts` | `tesseract.js` WASM worker |
| `edit.ts` | canvas |
| `understand.ts` | pdfjs |

These will be covered by Playwright E2E tests in a future RFC.

#### Package structure

```
packages/pdf-lib/
├── package.json          # name: @gopdf/pdf-lib, private: true
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── index.ts          # barrel re-export
    ├── readFile.ts
    ├── merge.ts
    ├── split.ts
    ├── rotate.ts
    ├── organize.ts
    ├── watermark.ts
    ├── headerFooter.ts
    ├── pageNumbers.ts
    ├── crop.ts
    ├── protect.ts
    ├── unlock.ts
    ├── jpgToPdf.ts
    ├── sign.ts
    └── __tests__/
        ├── merge.test.ts
        ├── split.test.ts
        ├── rotate.test.ts
        ├── protect.test.ts
        └── ...
```

### 2.2 Unified Test Runner: Vitest

Vitest is chosen because it shares Vite's config model (same as Next.js's bundler), natively handles TypeScript and ESM, and is fast enough for monorepo-wide runs via turbo.

#### Per-package changes

| Package | Action |
|---|---|
| `packages/pdf-lib` | [NEW] Add Vitest, write tests using `pdf-lib` to generate fixture PDFs inline |
| `packages/ui` | Add Vitest + `@testing-library/react` + `jsdom`; test utility hooks and pure logic |
| `packages/i18n` | Already has tests — confirm runner and add `"test"` script consistently |
| `packages/locale-cli` | Already has tests — add `"test"` script to be picked up by turbo |
| `apps/web` | Add a no-op or type-check `"test"` script so turbo doesn't silently skip it |

The root `turbo.json` already declares the `test` pipeline task. Each package simply needs to implement `"test": "vitest run"`.

## 3. Test Strategy for `packages/pdf-lib`

All tests create real in-memory PDFs using `pdf-lib` (no fixture files needed):

| Function | What is asserted |
|---|---|
| `mergePdfs` | Output page count = sum of input page counts |
| `splitPdf` | Each split chunk has the correct page count |
| `rotatePdf` | Pages contain correct rotation values in their dictionary |
| `protectPdf` | Re-loading the output without a password throws |
| `watermarkPdf` | Output is a valid PDF and is larger than the input |
| `jpgToPdf` | Output is a valid single-page PDF given a minimal JPEG buffer |

Tests that use `FileReader` (a browser API) will either:
- Use Vitest's `happy-dom` environment (which polyfills `FileReader`), or
- Accept raw `ArrayBuffer` inputs and mock `readFileAsArrayBuffer` at the module level

## 4. Implementation Phases

### Phase 1 — `packages/pdf-lib` (this RFC)
- [ ] Create package scaffolding (`package.json`, `tsconfig.json`, `vitest.config.ts`)
- [ ] Move the 13 portable tool files + `readFile.ts` into `src/`
- [ ] Update `apps/web` import paths to `@gopdf/pdf-lib`
- [ ] Add `pnpm-workspace.yaml` entry (should be automatic via glob)
- [ ] Write unit tests for all moved modules
- [ ] Wire into turbo `test` pipeline

### Phase 2 — `packages/ui` component tests
- [ ] Install Vitest + `@testing-library/react`
- [ ] Write tests for stateless logic (utility hooks, store slices)

### Phase 3 — Turbo wiring & coverage
- [ ] Verify `pnpm test` from root runs all packages
- [ ] Add `test:coverage` report to CI

## 5. Verification & Success Criteria

- [ ] `pnpm --filter=@gopdf/pdf-lib test` passes with all assertions green
- [ ] `pnpm --filter=@gopdf/web build` succeeds with updated import paths
- [ ] `pnpm test` from root runs tests across all configured packages
- [ ] All 13 moved tool functions remain functionally identical (verified manually via the running app)
- [ ] No regression in: Merge PDF, Split PDF, Protect PDF, Rotate PDF

## 6. Non-Goals

- Playwright / E2E tests for browser-bound tools (`compress`, `pdfToWord`, `pdfToJpg`, etc.) — separate RFC
- Publishing `@gopdf/pdf-lib` to npm — `private: true` for now
- Snapshot or visual regression testing for UI components
