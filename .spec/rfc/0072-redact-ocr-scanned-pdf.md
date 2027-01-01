# RFC 0072 - OCR-Assisted Redact on Scanned PDFs

- **Status**: Draft
- **Author**: Cursor
- **Date**: 2026-07-03
- **Parent**: RFC 0026 (Redact PDF)

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective

Auto-detect sensitive text on image-only / scanned PDFs and propose redaction regions using OCR, then apply the same secure raster pipeline as RFC 0026.

## 2. Problem

RFC 0026 pattern scan uses `pdfjs.getTextContent`. Scanned pages have no text layer — users must draw boxes manually. OCR PDF (RFC 0020) already runs Tesseract client-side; this RFC wires OCR word boxes into `findPatternRegions`.

## 3. Scope

| In scope | Out of scope |
|---|---|
| Run OCR per page (or on demand) when text layer empty | Server-side OCR |
| Map OCR word bboxes → `RedactRegion` | Handwriting recognition |
| Reuse RFC 0026 `redactPdf` apply step | New redact UI shell |

## 4. Dependencies

- `@gopdf/extract/ocr` (Tesseract.js)
- `@gopdf/redact` (RFC 0026)
- `@gopdf/page-render`

## 5. Success criteria

- [ ] Image-only PDF: "Find patterns" runs OCR then regex scan
- [ ] OCR boxes align with visible text within tolerance
- [ ] Output uses same raster security model as RFC 0026
- [ ] Progress UI for OCR pass (per page)
- [ ] i18n keys for OCR-specific copy (11 locales)
