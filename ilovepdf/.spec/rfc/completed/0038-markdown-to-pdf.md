# RFC 0038 - Markdown to PDF

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2026-07-03

## 1. Objective

Convert Markdown source into a formatted PDF with a live side-by-side preview, entirely client-side.

## 2. Scope

- GFM input: tables, task lists, strikethrough, fenced code, raw HTML blocks (sanitized)
- GitHub-style base stylesheet (`MARKDOWN_STYLE`)
- Same pagination / margin / page-size pipeline as RFC 0023
- Slug `markdown-to-pdf`; i18n in all locales

Out of scope for this RFC (see RFC 0067, 0068).

## 3. Architecture

```
Markdown ──marked (GFM)──▶ HTML ──DOMPurify──▶ sanitized HTML ──htmlToPdf()──▶ PDF
```

| File | Role |
|---|---|
| `packages/author/src/markdownToPdf.ts` | `markdownToHtml()` |
| `apps/web/lib/tools/markdownToPdf.ts` | re-export |
| `apps/web/app/[locale]/tools/markdown-to-pdf/page.tsx` | tool page |
| shared | `htmlToPdf.ts`, `SourceEditor.tsx`, `HtmlPdfWorkbench.tsx` — RFC 0023 |

Dependencies: `marked`, `@codemirror/lang-markdown` (plus RFC 0023 stack).

## 4. Success criteria

- [x] GFM features render in preview — `e2e/fixtures/gfm-sample.md`, `e2e/tests/markdown-to-pdf.spec.ts`
- [x] GFM content converts to valid PDF bytes — e2e convert tests
- [x] Live preview tracks edits (300 ms debounce) — e2e live preview test
- [x] `<script>` in raw HTML blocks never executes — gfm-sample + sanitizer e2e
- [x] Pagination / margin / page-size parity with RFC 0023 — `e2e/tests/author-pagination-parity.spec.ts`
- [x] Markdown compile unit tests — `packages/author/src/__tests__/markdownToPdf.test.ts`
- [x] i18n keys in all locales — `pnpm check:i18n`
- [x] All processing client-side — architecture; no upload API
