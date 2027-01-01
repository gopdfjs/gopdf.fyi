# RFC 0053 - Compare PDF

- **Status**: Implemented (v1 — 2026-07-02)
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective

Identify and highlight textual and visual differences between two versions of a PDF document, entirely client-side, using a dual-pane synchronized viewer with color-coded highlights.

## 2. Scope

**v1 (this RFC)**
- Two-file upload, side-by-side per-page viewer with synchronized scrolling
- Visual diff mode: per-page pixel comparison with difference overlay
- Text diff mode: insertion/deletion highlights drawn at text coordinates, plus a change-list panel

**Deferred to v2 (explicitly out of scope)**
- Exportable "Diff Report" PDF
- Structural diff (bookmarks, metadata, form fields)
- Moved-block detection (a paragraph relocated across pages reports as delete + insert)

## 3. Existing Infrastructure to Reuse

| Need | Existing code | Notes |
|---|---|---|
| PDF rendering | `apps/web/lib/pdfWorker.ts` + pattern in `lib/tools/pdfToJpg.ts` | `page.render()` to canvas at chosen scale |
| Positioned text extraction | Pattern in `lib/tools/pdfToWord.ts` (`getTextContent`, `item.transform`, `item.str`) | Gives per-item x/y/width via transform matrix |
| Two-file upload | `app/components/DropZone.tsx` (`multiple` prop, `onFiles: (files: File[]) => void`) | Same component `merge` uses; cap at exactly 2 files |
| Page shell / i18n | `ToolShell`, `useToolCatalog`, `toolSlugToMessageKey.ts`, `messages/*.json` | Standard tool-page pattern |

New dependencies (both tiny, no transitive baggage):
- `pixelmatch` (~3 KB) — anti-aliasing-aware pixel diff. Raw XOR/subtraction is **not** usable: two independent renders differ in anti-aliased edge pixels everywhere, producing 100% noise. `pixelmatch` exists precisely to solve this (threshold + AA detection).
- `diff-match-patch` — word-level text diff.

Per RFC 0057's decision matrix this tool stays **JS**: the bottleneck is pdf.js rendering (already in a worker), not byte throughput. `pixelmatch` on one page pair (~1 MP) is <50 ms.

## 4. Architecture

```
packages/browser-files/                  ← readFileAsArrayBuffer (@gopdf/browser-files)
packages/document/                       ← merge, split, … (@gopdf/document)
packages/page-render/                    ← worker, loadDocument, renderPage (@gopdf/page-render)
packages/diff/                           ← visual + text diff (@gopdf/diff)

apps/web/lib/tools/*.ts                  ← thin re-exports only; pages use @/lib/tools/*
apps/web/lib/tools/compare/loadPdf.ts    ← web entry (uses @gopdf/page-render)
apps/web/app/[locale]/tools/compare/     ← viewer UI
```

### 4.1 Rendering pipeline (memory strategy)

Never render both documents fully. Keep a **sliding window of 3 page pairs** (current ±1), rendered on demand at `DISPLAY_SCALE = 1.5` (same as edit tool). Each evicted pair's canvases are released (`canvas.width = 0`). Worst case in memory: 6 page canvases + up to 3 diff canvases ≈ 40 MB for letter-size pages — safe for 100+ page documents.

Both documents load once via `pdfjs.getDocument` (pdf.js keeps its own lazy page cache; the raw `ArrayBuffer` must be `slice()`d before handing to pdf.js — it transfers and detaches, see comment in `compress.ts:17`).

### 4.2 Visual diff

For page pair *n*:
1. Render A and B to offscreen canvases at identical scale.
2. If page dimensions differ, render both into the max bounding box (top-left anchored, white background).
3. `pixelmatch(dataA, dataB, out, w, h, { threshold: 0.1, includeAA: false })` → diff pixel count + red-marked output canvas.
4. UI shows the diff canvas as a third "overlay" layer toggle on pane B, plus a per-page changed-pixel badge in the page strip.

### 4.3 Text diff and coordinate mapping (the hard part)

`diff-match-patch` works on plain strings; highlights need rectangles. The mapping:

1. **Extract**: per page, `getTextContent()` → filter items with `str.trim()`, split each item into words. Each word carries `{ str, x, y, w, h, pageIndex }` derived from `item.transform` (x = `transform[4]`, y = `transform[5]`, h = font size from the vertical scale component as in `pdfToWord.ts:29`, w = `item.width` prorated by character count for split words).
2. **Concatenate** all words of the document into one string, recording `wordStartOffset[]` — the character offset where each word begins.
3. **Diff** the two strings with `diff_main` + `diff_cleanupSemantic`.
4. **Map back**: walk the diff ops keeping running offsets into A and B. For each DELETE op, binary-search `wordStartOffset` of A to find covered words → their rects (red, pane A). For each INSERT op, same against B → rects (green, pane B). Merge adjacent rects on the same line (y within half a font size) into one rectangle.
5. Rects are in PDF point space; multiply by `DISPLAY_SCALE` to draw on an absolutely-positioned SVG overlay above each page canvas.

Whole-document diffing (rather than per-page) makes text that shifts across page boundaries match correctly; rects still land on the right page via each word's `pageIndex`.

### 4.4 Page alignment & sync scroll

- v1 alignment: index-based (page 1 ↔ page 1). If counts differ, the shorter side shows "no page" placeholders at the tail; the summary states "A: n pages, B: m pages".
- Sync scroll: both panes are one scroll container each; scrolling one sets the other's `scrollTop` scaled by the ratio of total content heights. A guard flag prevents feedback loops. Zoom is shared.

### 4.5 Degraded cases

| Case | Behavior |
|---|---|
| Scanned PDF (no text layer) | Text mode disabled with a notice; visual mode always works |
| Encrypted PDF | Reject at load with existing error toast pattern |
| Page count mismatch | Tail placeholders + summary note (§4.4) |
| Very large pages (>5 MP at 1.5×) | Clamp render scale so pixel count ≤ 5 MP per page |

## 5. User Experience & Interface

- **Upload**: single `DropZone` with `multiple`, requiring exactly 2 PDFs; after upload, an "A / B" bar shows both filenames with a swap button.
- **Layout**: dual-pane scrollable viewer, synchronized scrolling and zoom.
- **Mode toggle**: "Visual Diff" / "Text Diff" segmented control (same visual language as edit tool's toolbar).
- **Highlights**: red = deleted (pane A), green = added (pane B); visual mode shows red pixel overlay on pane B.
- **Change list** (text mode): right-side panel listing diffs ("p3: −'foo' / +'bar'"); clicking scrolls both panes to that page.
- **Page strip**: per-page badge with changed-pixel count / diff count for quick navigation.

## 6. Implementation Plan

| Phase | Deliverable | Files | Est. |
|---|---|---|---|
| A | Two-file upload, dual-pane render, sync scroll, page window | `lib/tools/compare.ts` (render+window), `tools/compare/page.tsx`, slug registration, i18n keys (`gopdf-locale sync`) | ~400 LoC |
| B | Visual diff overlay + page badges | `compare.ts` (`visualDiff`), `pixelmatch` dep | ~120 LoC |
| C | Text diff + rect mapping + change list | `compare.ts` (`extractPageText`, `textDiff`), `diff-match-patch` dep | ~250 LoC |
| D | Tests | `lib/tools/__tests__/compare.test.ts` (offset→rect mapping, alignment), `e2e/tests/compare-pdf.spec.ts` + second fixture `e2e/fixtures/sample-v2.pdf` (copy of sample.pdf with one text edit) | ~200 LoC |

Each phase lands independently; A alone is already a useful side-by-side viewer.

## 7. Verification & Success Criteria

- [ ] Single-character text change detected and highlighted at the correct position (unit + e2e)
- [ ] Pure color shift (same geometry) flagged by visual mode, not by text mode
- [ ] Two identical files → zero diffs reported in both modes (no anti-aliasing false positives)
- [ ] Synchronized scrolling stays aligned across a 50-page pair with mismatched page counts
- [ ] 100-page pair browses without exceeding the 3-pair render window (no unbounded memory growth)
- [ ] Scanned PDF degrades to visual-only with notice
- [ ] All processing client-side; no network requests with files
