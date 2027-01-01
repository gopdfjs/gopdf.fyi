# RFC 0019 - PDF to Word

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective
Reverse-engineer PDF structures to generate editable Microsoft Word documents while preserving flow and layout.

## 2. Technical Specification
- **Core Library**: `pdfjs-dist` + `docx`
- **Processing Logic**: 
    - Deep-scan PDF for text runs and their exact coordinates.
    - Group runs into 'text lines' and then 'paragraphs' using a spatial clustering algorithm.
    - Distinguish between headings, body text, and lists based on font size and weight.
    - Reconstruct a hierarchical Word document (.docx).

## 3. User Experience & Interface
- **Feedback**: Detailed progress showing "Parsing Structure...", "Creating Document...".
- **Limitations**: Disclaimer for scanned images or non-standard font encodings.

## 4. Success Criteria
- [x] Text is exported as editable paragraphs, not text boxes.
- [x] Bold and Italic formatting is preserved.
- [x] Resulting DOCX is compatible with Google Docs and MS Word.

## 5. Rust/WASM Evaluation

**Decision: Stay with JavaScript. No WASM needed.**

The bottleneck in PDF-to-Word conversion is not byte throughput — it is the spatial text-clustering algorithm that groups character runs into lines and paragraphs. This is an algorithmic problem involving coordinate arithmetic and comparator logic. It does not operate on large typed buffers, so WASM provides no measurable benefit.

`pdfjs-dist` handles PDF text extraction efficiently, and the `docx` library constructs the `.docx` ZIP in JS. Both are already well-optimized for their tasks.

**If performance becomes a concern**, profile first. The likely culprit will be the clustering pass for very large documents (500+ pages). In that case, moving the clustering algorithm to a Web Worker (plain JS, no WASM) would be sufficient and simpler to maintain.
