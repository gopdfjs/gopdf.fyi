# RFC 0023 - HTML to PDF

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2026-07-03

## 1. Objective

Convert user-provided HTML (pasted source or an uploaded `.html` file) into a PDF document, entirely client-side.

## 2. Scope

- Input: paste HTML source, or load a `.html` file into the editor
- Sanitize → render offscreen → rasterize → paginate → PDF via `pdf-lib`
- Page size (A4/Letter), orientation, margin preset (none/normal/wide)
- Live sanitized preview (WYSIWYG for raster output)
- Primary **Convert to PDF** + secondary **Print…** (new window with sanitized HTML)
- Slug `html-to-pdf`; i18n in all locales

Out of scope for this RFC (see RFC 0065, 0066, 0069, 0070).

## 3. Architecture

```
packages/author/src/htmlToPdf.ts     ← sanitize, pageGeometry, findCutLine, htmlToPdf()
apps/web/lib/tools/htmlToPdf.ts      ← re-export @gopdf/author/htmlToPdf
apps/web/app/components/HtmlPdfWorkbench.tsx
apps/web/app/components/SourceEditor.tsx
apps/web/app/[locale]/tools/html-to-pdf/page.tsx
```

### Pipeline

1. **Sanitize** — `DOMPurify` allowlist; strips `script`, `iframe`, inline handlers, forms.
2. **Render** — fixed-width offscreen container; `document.fonts.ready`; image load timeout.
3. **Rasterize** — `html2canvas` at 2× scale.
4. **Paginate** — `findCutLine` row-scan in ~40 px band; cap at 50 pages.
5. **Assemble** — JPEG 0.92 per slice → `pdf-lib` → `Uint8Array` download.

### Security

- Sanitization is the trust boundary; no user content leaves the browser.

## 4. Implementation notes

| Decision | Detail |
|---|---|
| Shared workbench | `HtmlPdfWorkbench` also used by RFC 0038 |
| Load file | Button reads into editor (not separate upload tab) |
| Print… | `window.open` + sanitized HTML document |
| Backgrounds | White canvas (html2canvas default) |
| Package home | Core logic in `@gopdf/author` |

Dependencies: `dompurify`, `html2canvas`, `@uiw/react-codemirror`, `@codemirror/lang-html`.

## 5. Success criteria

- [x] `<script>` / `<iframe>` / inline handlers never execute — `packages/author/src/__tests__/htmlToPdf.test.ts`, `e2e/tests/html-to-pdf.spec.ts` (alert-bomb)
- [x] CSS styling renders in preview and PDF raster path — `e2e/fixtures/styled-article.html`
- [x] Long content paginates to multiple PDF pages — `e2e/fixtures/long-article.html`, `findCutLine` unit tests
- [x] Failed remote images degrade; conversion succeeds — `e2e/fixtures/broken-image.html`
- [x] Page size / orientation / margin options work — e2e options test
- [x] Print… enabled when preview has content — e2e
- [x] i18n keys in all locales — `pnpm check:i18n`
- [x] All processing client-side — architecture; no upload API
