# RFC 0066 - Author PDF text layer and links

- **Status**: Draft
- **Author**: Antigravity
- **Date**: 2026-07-03

## 1. Objective

Produce HTML/Markdown-derived PDFs with selectable text and clickable hyperlinks (not raster-only JPEG pages).

## 2. Background

RFC 0023 / 0038 rasterize via `html2canvas` → JPEG slices. Text is not selectable; links are not preserved in the download path (Print… path uses browser print).

## 3. Scope

- Text-layer PDF output from sanitized HTML layout
- Link annotation overlay or native text run embedding
- Applies to both `html-to-pdf` and `markdown-to-pdf` tools

## 4. Success criteria

- [ ] Downloaded PDF has selectable/copyable text for a plain-article fixture
- [ ] `<a href>` in source produces working link annotations in PDF
- [ ] Still client-side or explicitly documented if server assist required
