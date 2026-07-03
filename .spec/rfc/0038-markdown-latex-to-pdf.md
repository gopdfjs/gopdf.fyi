# RFC 0038 - Markdown to PDF (LaTeX deferred)

- **Status**: Implemented (Markdown v1, 2026-07-03 — verification pending; LaTeX/math deferred)
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective

Convert Markdown source into a formatted PDF with a live side-by-side preview, entirely client-side.

## 2. Design

Markdown is a thin front-end over the RFC 0023 HTML→PDF pipeline:

```
Markdown ──marked (GFM)──▶ HTML ──DOMPurify──▶ sanitized HTML ──htmlToPdf() (RFC 0023)──▶ PDF
```

- **Compiler**: `marked` with `gfm: true` — tables, task lists, strikethrough, fenced code.
- **Styling**: compiled HTML is wrapped in a GitHub-style base stylesheet (`MARKDOWN_STYLE` in `markdownToPdf.ts`).
- **Sanitization, rasterization, pagination, PDF assembly**: identical to RFC 0023 §5.1 — no duplicated logic.
- **Editor**: shared CodeMirror 6 `SourceEditor` with `@codemirror/lang-markdown` highlighting.
- **UI**: shared `HtmlPdfWorkbench` (editor + debounced live preview + page options + convert/download + Print…).

### Files

| File | Role |
|---|---|
| `apps/web/lib/tools/markdownToPdf.ts` | `markdownToHtml()` compile step |
| `apps/web/app/[locale]/tools/markdown-to-pdf/page.tsx` | Tool page (slug `markdown-to-pdf`) |
| shared | `htmlToPdf.ts`, `SourceEditor.tsx`, `HtmlPdfWorkbench.tsx` — see RFC 0023 §8 |

## 3. Deferred (vs. original draft)

| Original ask | Status | Reason |
|---|---|---|
| LaTeX source / preamble / packages | **Deferred** | Requires a TeX engine in WASM (e.g. SwiftLaTeX) — separate RFC-sized effort |
| Math formulas (MathJax) | **Deferred** | KaTeX integration is feasible (`marked-katex-extension` + KaTeX CSS/fonts ≈ 300 KB); add when requested |
| Auto Table of Contents | **Deferred** | Raster output has no internal links; meaningful only with a text-layer PDF (RFC 0023 v2) |
| Theme choice (Simple/Academic/Modern) | **Deferred** | Single GitHub-style theme in v1; themes are one stylesheet swap away |
| Syntax highlighting in code blocks | **Partial** | Editor side: yes (CodeMirror). PDF side: plain monospace blocks; add `highlight.js` pass if requested |

## 4. Verification & Success Criteria

- [ ] GFM features (tables, task lists, fenced code) render in preview and in the output PDF
- [ ] Live preview tracks edits (debounced) without blocking typing
- [ ] `<script>` smuggled through raw-HTML-in-Markdown never executes (sanitizer e2e)
- [ ] Same pagination / margin / page-size guarantees as RFC 0023 §9
- [ ] All processing client-side; zero network requests carrying user content
