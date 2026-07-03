# RFC 0023 - HTML to PDF (formerly "Web to PDF")

- **Status**: Implemented (core pipeline + UI, 2026-07-03 — verification pending, see §9)
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective

Convert user-provided HTML (pasted source or an uploaded `.html` file) into a PDF document, entirely client-side.

## 2. Why the Original Scope Was Cut

The 2026-03-22 draft proposed fetching live URLs and a "serverless puppeteer" fallback. Both are unimplementable within product constraints:

- **URL fetching**: browsers block cross-origin `fetch` of arbitrary pages (CORS). There is no client-side workaround. The only routes are a browser extension or a server proxy.
- **Server-side rendering**: every GoPDF tool is pure client-side; files never leave the browser. A puppeteer proxy would break that promise for this one tool.
- **`window.print()`**: opens the print dialog, returns no PDF bytes — cannot feed the standard download/history pipeline. It survives only as a secondary "Print…" affordance (see §5).

**URL mode is deferred indefinitely** and would require a product-level decision (browser extension or explicit opt-in proxy). This RFC covers HTML input only.

## 3. Scope

**v1**
- Input: paste HTML source, or upload a `.html` file
- Sanitize → render offscreen → rasterize → paginate → PDF via `pdf-lib` (already a dependency)
- Page size (A4/Letter), margins, background toggle
- Secondary "Print…" button (browser-native print of the rendered preview) for users who need selectable text and working links

**Deferred to v2+**
- URL fetching (extension/proxy decision required)
- Text-layer PDF output (requires a layout engine in JS; raster-only in v1 — this is the honest ceiling of client-side HTML→PDF)
- Preserved hyperlinks in the PDF (follows from text-layer work; possible earlier via link-annotation overlay if demand exists)
- "Article Mode" readability extraction

## 4. Existing Infrastructure to Reuse

| Need | Existing code |
|---|---|
| PDF assembly | `pdf-lib` (embed JPEG page slices), same as `compress.ts` |
| Tool page shell / i18n | `ToolShell`, `useToolCatalog`, `toolSlugToMessageKey.ts`, `messages/*.json` |
| File upload | `app/components/DropZone.tsx` (`accept="text/html"`) |
| Download / history | `DownloadButton`, `useHistoryStore` pattern (see `edit/page.tsx`) |

New dependencies:
- `dompurify` — sanitization (allowlist; strips `<script>`, `<iframe>`, event handlers, form actions)
- `html2canvas` — DOM rasterization. Chosen over an SVG `<foreignObject>` hand-roll: foreignObject requires manual style inlining and font embedding, and its fidelity varies per browser; html2canvas is battle-tested. If bundle size becomes a concern, revisit with `modern-screenshot`.

## 5. Architecture

```
apps/web/lib/tools/htmlToPdf.ts        ← pure logic (sanitize, rasterize, paginate)
apps/web/app/[locale]/tools/html-to-pdf/page.tsx   ← editor + options + preview UI
```

`htmlToPdf.ts` is deliberately standalone so RFC 0038 (Markdown/LaTeX → PDF) can compile Markdown → HTML and reuse the same HTML→PDF pipeline.

### 5.1 Pipeline

1. **Sanitize**: `DOMPurify.sanitize(input, { FORBID_TAGS: ["script","iframe","object","embed","form"] , ...allowlist })`. Runs before anything touches the DOM.
2. **Render**: inject sanitized HTML into a hidden, fixed-width container (`width = page content width in CSS px` at 96 dpi; e.g. A4 portrait with 15 mm margins ≈ 680 px). Wait for `document.fonts.ready` and image loads (with a timeout; failed/CORS-blocked images render as placeholders).
3. **Rasterize**: `html2canvas(container, { scale: 2 })` → one tall canvas (2× for print sharpness).
4. **Paginate**: slice the tall canvas into page-height segments. Naive slicing cuts text lines in half, so the slicer scans the ~40 px band around each cut for the row whose pixels are all background and cuts there (cheap row-scan of `getImageData`). CSS `page-break-*` is honored only by the Print… path, not the raster path — documented UI hint.
5. **Assemble**: each slice → JPEG (quality 0.92) → `pdfDoc.embedJpg` → one PDF page with the chosen margins. Output `Uint8Array` to the standard download flow.

### 5.2 Security model

- Sanitization is the trust boundary: no script execution, no frames, no form submission from user HTML.
- The render container lives in the tool page's DOM but only after DOMPurify; remote images load subject to normal browser CORS (worst case: placeholder, never an error).
- No user content is transmitted anywhere; the pipeline is 100% local (same criterion as every other tool).

### 5.3 Degraded cases

| Case | Behavior |
|---|---|
| HTML larger than 2 MB | Warn (render time), proceed |
| Rendered height > 50 pages | Cap with notice ("first 50 pages") |
| All images blocked by CORS | Proceed with placeholders + notice |
| Empty/invalid HTML | Disable convert button |

## 6. User Experience & Interface

- **Input**: code editor textarea (monospace, no highlighting in v1) *or* DropZone for `.html` — tabs.
- **Options row**: page size (A4/Letter), portrait/landscape, margin preset (none/normal/wide), "include backgrounds" toggle (html2canvas `backgroundColor` null vs white).
- **Preview**: rendered sanitized HTML in a scrollable pane (the same hidden-container content, made visible) — what you see is what rasterizes.
- **Actions**: primary "Convert to PDF" (standard pipeline) + secondary "Print…" (`window.print()` on the preview, for text/links fidelity).

## 7. Implementation Plan

| Phase | Deliverable | Est. |
|---|---|---|
| A | `htmlToPdf.ts`: sanitize + render + rasterize + naive pagination; page.tsx with paste input, A4 only | ~300 LoC |
| B | Options (page size/orientation/margins/backgrounds), `.html` upload tab, smart cut-line scan | ~150 LoC |
| C | Tests: unit (`__tests__/htmlToPdf.test.ts` — sanitizer allowlist, pagination cut-point math on synthetic canvases) + `e2e/tests/html-to-pdf.spec.ts` (paste sample → convert → download appears) | ~150 LoC |

## 8. Implementation Notes (2026-07-03)

Implemented together with RFC 0038 — both tools share one pipeline and one UI shell.

### Files

| File | Role |
|---|---|
| `apps/web/lib/tools/htmlToPdf.ts` | Pipeline: `sanitizeHtml` (DOMPurify allowlist), `pageGeometry`, `findCutLine` (smart page-break row scan, exported for unit tests), `htmlToPdf()` (offscreen render → `html2canvas` at 2× → slice → JPEG 0.92 → `pdf-lib`) |
| `apps/web/lib/tools/markdownToPdf.ts` | `markdownToHtml()`: `marked` (GFM) → `sanitizeHtml` → wrapped in GitHub-style base CSS; feeds the same `htmlToPdf()` |
| `apps/web/app/components/SourceEditor.tsx` | CodeMirror 6 (`@uiw/react-codemirror`, `ssr:false` dynamic import) with `@codemirror/lang-html` / `lang-markdown` highlighting |
| `apps/web/app/components/HtmlPdfWorkbench.tsx` | Shared UI: editor + debounced live preview (300 ms), options bar (page size / orientation / margins), load-file button, Print… secondary action, convert + download |
| `apps/web/app/[locale]/tools/html-to-pdf/page.tsx` | HTML tool page (identity compile = sanitize only) |
| `apps/web/app/[locale]/tools/markdown-to-pdf/page.tsx` | Markdown tool page (compile = `markdownToHtml`) |

New dependencies: `dompurify`, `html2canvas`, `marked`, `@uiw/react-codemirror`, `@codemirror/lang-html`, `@codemirror/lang-markdown`.

### Deviations from §5–§6

- **One shared workbench component** instead of two bespoke pages — editor/preview/options/actions identical across both tools; only `compile`, language, and accept-extension differ.
- **Upload is a "Load file" button** that reads the file into the editor, not a separate tab — simpler, same capability.
- **Print… opens a new window** with the sanitized HTML (`window.open` + `document.write`) rather than printing the inline preview — avoids print-CSS fights with the app shell.
- **"Include backgrounds" toggle dropped in v1** — html2canvas renders with white background; add if requested.
- Preview pane renders sanitized HTML via `dangerouslySetInnerHTML` — safe because sanitization happens in `compile` before it reaches state.

### Registration

Slugs `html-to-pdf` / `markdown-to-pdf` added to `toolSlugToMessageKey.ts`, homepage `HOME_TOOL_SLUGS`, and Header "convert" group.

### Outstanding

- [ ] i18n keys (`Tools.*`, `ToolsCatalog.*`, `ToolPages.htmlToPdf/markdownToPdf`) — pending; must preserve en-US.json single-space indent, then `gopdf-locale sync` + translate 10 locales
- [ ] Unit tests (`findCutLine`, sanitizer allowlist) and e2e specs
- [ ] Browser verification of the full pipeline (§9 criteria unticked until then)

## 9. Verification & Success Criteria

- [ ] `<script>`/`<iframe>`/inline handlers in input never execute (unit: sanitizer; e2e: alert-bomb fixture converts silently)
- [ ] CSS styling and web-safe fonts render in output pages
- [ ] No text line is cut across a page boundary for a plain-article fixture
- [ ] 20-page document converts without main-thread freeze > 1 s per page (yield between slices)
- [ ] Failed remote images degrade to placeholders, conversion still succeeds
- [ ] All processing client-side; zero network requests carrying user content
