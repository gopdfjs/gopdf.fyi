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

## 5. Browser-side renderer assessment

The current application has `exceljs` 4.4.0 (MIT), which reads and writes workbook data and styles but does not provide a browser renderer with Excel page-layout fidelity. `pptxgenjs` 4.0.1 (MIT) is a presentation authoring library, not a general PPTX renderer. `pdf-lib` 1.17.1 (MIT) can write searchable text and vector primitives, but it does not interpret Office layout rules.

Candidate browser renderers researched on 2027-01-01:

| Format | Candidate | Version | License | Coverage and limitation |
| --- | --- | --- | --- | --- |
| DOCX | `docx-preview` | 0.4.1 | Apache-2.0 | Converts DOCX to semantic HTML with page-like layout; bounded by HTML/CSS and cannot promise Word pagination or complete fidelity. |
| DOCX | `mammoth` | 1.13.1 | BSD-2-Clause | Converts semantic headings, lists, tables, notes, images, and inline formatting to HTML. Explicitly ignores much styling and is unsuitable for close visual fidelity. |
| XLSX | `exceljs` (already installed) | 4.4.0 | MIT | Parses cells, styles, and tables, but does not support reading or writing charts and has no print-layout renderer. An HTML table export would not reproduce spreadsheet pagination or charts. |
| PPTX | `@meshesha/pptxjs` | 2.0.0 | MIT | Browser HTML/SVG renderer for slides, shapes, text, tables, charts, and media. Browser rendering is not equivalent to Office output for every feature or font. |
| DOCX, XLSX, PPTX | Libre Convert + ZetaOffice | Libre Convert repository; `zetajs` 1.2.0 | Libre Convert MIT; zetajs MIT; runtime license not established | Existing browser app advertises fully local conversion through a LibreOffice WASM runtime and searchable/selectable text. Its own documentation says the ZetaOffice runtime is separately licensed. Runtime redistribution terms and the exact pinned artifact license must be verified before bundling. |

The discovered renderers make useful previews possible, but none of the available evidence establishes that all three formats can satisfy the fidelity criterion. A browser `window.print()` flow also cannot reliably return a generated PDF Blob to this app across browsers. Rasterizing HTML or slides to PDF would fail the searchable-text criterion. No dependency is added until a supported end-to-end PDF output path and its fidelity are verified.

## 6. Open implementation decision

The three success criteria remain unchanged and unverified. Options are:

1. Use a licensed conversion service or self-hosted LibreOffice in a server-side worker. This is the strongest option for Office-compatible layout and searchable text, at the cost of infrastructure, privacy review, and operating cost.
2. Build format-specific browser renderers and a PDF writer. This keeps files local but requires bespoke pagination, font, chart, and table handling, with no credible guarantee of the current fidelity criterion.
3. Accept a deliberately reduced client-side fidelity target and revise the RFC criteria before implementation. This changes the product promise and requires explicit product approval.

Recommendation: prototype the Libre Convert/ZetaOffice approach first because it is the only researched client-side path that claims native Office repagination and selectable text for all three formats. `zetajs` 1.2.0 is MIT, but that does not establish the license for the separately distributed WASM/runtime assets. The exact blocker is runtime redistribution/licensing evidence and approval, plus fixture validation in this app; the wrapper's MIT license alone is insufficient. If runtime terms are incompatible, choose a self-hosted LibreOffice service (subject to its license review) or a commercial SDK after explicit funding approval. Keep this RFC Proposed and the fidelity criteria unchanged until the runtime is cleared and representative DOCX/XLSX/PPTX fixtures pass.
