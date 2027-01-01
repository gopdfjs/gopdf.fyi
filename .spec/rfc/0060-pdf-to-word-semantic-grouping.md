# RFC 0060 - PDF to Word: Semantic Paragraph Grouping

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Significantly improve the editability of `.docx` files generated from PDFs by implementing heuristic-based grouping of text lines into unified structural paragraphs.

## 2. Technical Specification
- **Core Library**: `pdfjs-dist` + `docx`
- **Processing Logic**:
    - Extract text items from `pdfjs-dist` `getTextContent()`, noting the `str`, `transform` (X, Y coordinates), and `height`.
    - **Line Assembly**: Group text objects that share an identical or highly similar Y-coordinate into a single unified line of text, sorting words by their X-coordinate (left to right).
    - **Paragraph Clustering**: Sort all assembled lines by their Y-coordinate (top to bottom). Calculate the vertical gap between consecutive lines.
    - **Heuristic**: If the gap is approximately equal to the line height (e.g., `gap < 1.5 * height`), treat the next line as a continuation of the *current* paragraph. If the gap is significantly larger, terminate the current paragraph and begin a new `Paragraph` block in the `docx` structure.

## 3. User Experience & Interface
- No changes required to the user-facing UI. 
- The improvement is entirely realized in the quality of the downloaded `.docx` file.

## 4. Verification & Success Criteria
- [ ] Standard multi-line paragraphs in the source PDF become single, word-wrapping paragraphs in Microsoft Word.
- [ ] Distinct blocks of text separated by blank space correctly become separate paragraphs.
