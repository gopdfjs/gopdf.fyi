# RFC 0043 - Flatten PDF

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Merge all interactive elements (form fields, annotations, signatures) into the base page stream as static visual content, preventing further editing.

## 2. Technical Specification
- **Core Library**: `pdf-lib` + `canvas`
- **Processing Logic**: 
    - Rasterize every PDF page at 300 DPI (using `pdfjs-dist`).
    - Save the result as an image-only PDF or use `Flatten` logic in the PDF writing API.
    - Remove all interactive `AcroForm` data and annotation dictionaries.

## 3. User Experience & Interface
- **Trigger**: "Flatten Now" button.
- **Feedback**: Warning that this process is irreversible and prevents future form filling.

## 4. Verification & Success Criteria
- [ ] No fields can be selected or edited in standard viewers.
- [ ] Signatures and text overlays become part of the static document layer.
- [ ] Significant security improvement for sensitive documents.
