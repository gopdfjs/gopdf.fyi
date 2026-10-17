# RFC 0036 - Office to PDF (Word/Excel/PPT)

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Convert Microsoft Office documents (DOCX, XLSX, PPTX) into high-fidelity PDF files without requiring local Office installations.

## 2. Technical Specification
- **Core Library**: `mammoth` (Word) / `exceljs` (Excel) / `PptxGenJS` (PPT) + `pdf-lib`
- **Processing Logic**: 
    - Parse Office XML structures into intermediate HTML/Canvas.
    - Render the result to a PDF stream using browser-native print or a high-level PDF writing API.
    - **Note**: Complex Word/Excel formatting may require a server-side conversion proxy for 100% fidelity.

## 3. User Experience & Interface
- **Batching**: Support for multiple mixed Office files.
- **Page Layout**: Options to fit Excel sheets onto a single PDF page or maintain original orientation.

## 4. Verification & Success Criteria
- [ ] Layout matches the original Office document as closely as possible.
- [ ] All text remains searchable in the resulting PDF.
- [ ] Charts and tables are rendered correctly without overlap.
