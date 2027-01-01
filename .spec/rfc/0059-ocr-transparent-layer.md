# RFC 0059 - OCR PDF: Transparent Text Layer

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Transform the OCR tool from generating a bare, text-only document into a true "Searchable PDF" by superimposing an invisible, selectable text layer over the original scanned document.

## 2. Technical Specification
- **Core Library**: `tesseract.js` + `@pdf-lib/pdf-lib`
- **Processing Logic**:
    - **Rasterization**: Render pages to canvas using `pdfjs-dist` to provide image data to Tesseract.
    - **Word-Level Bounding Boxes**: Configure Tesseract.js to output word-level or line-level bounding box coordinates (`hocr` or detailed JSON output).
    - **Coordinate Mapping**: Scale the Tesseract pixel coordinates back to the PDF's internal point system (72 DPI).
    - **Invisible Text**: Load the *original* PDF bytes into `pdf-lib`. Embed a standard font (e.g., Helvetica). Draw the recognized recognized words exactly over their image counterparts.
    - **Rendering Mode**: Render the text using `TextRenderingMode.Invisible` (mode 3 in PDF spec) or by setting the font transparency to 0, ensuring the visual appearance of the document is completely unaltered while allowing standard highlight and copy behaviors.

## 3. User Experience & Interface
- The interface does not need to change significantly, but progress tracking might need to be more granular.
- The output file should look identical to the input file, but the user's cursor should switch to a text-selector `I-beam` when hovering over words.

## 4. Verification & Success Criteria
- [ ] The generated PDF visually matches the source PDF exactly.
- [ ] Users can click and drag to highlight text over the scanned images.
- [ ] Copying the highlighted text yields the correct Tesseract.js output.
