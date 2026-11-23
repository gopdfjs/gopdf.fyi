# RFC 0073 - Partial-Page Stream Redaction

- **Status**: Draft
- **Author**: Cursor
- **Date**: 2026-07-03
- **Parent**: RFC 0026 (Redact PDF)

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective

Redact only selected regions while preserving selectable/searchable text **outside** those boxes — avoid full-page raster when a small area is redacted.

## 2. Problem

RFC 0026 rasterizes the entire page if any redaction exists. That removes all text selection on the page and increases file size. Compliance users may want vector text preserved outside redacted zones.

## 3. Approach options (pick before implementation)

| Approach | Tradeoff |
|---|---|
| Content-stream operator removal + black rect | Complex; producer-dependent; must verify extraction tests |
| Clip + rasterize only redact rects, composite | Hybrid; harder to implement in browser |
| pdf-lib drawRectangle + stream sanitize pass | May not meet "100% unrecoverable" without verification suite |

## 4. Verification requirement

Any approach must pass automated tests: `getTextContent` on output returns no strings intersecting redacted bboxes; strings outside bboxes unchanged vs source.

## 5. Success criteria

- [ ] Single small redaction on text page → text outside box still selectable
- [ ] Redacted zone text not recoverable via pdf.js extraction
- [ ] Fallback to RFC 0026 full-page raster when stream edit fails
- [ ] Document chosen approach in completed RFC
