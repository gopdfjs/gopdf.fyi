# RFC 0061 - Enhanced Edit PDF Engine

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-24

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Transform the basic "Edit PDF" tool into a professional-grade interactive vector editor. Support common use cases: text correction, visual annotations (shapes), and redaction.

## 2. Common Use Cases
- **Annotation**: Highlight, underline, and circle content using shapes.
- **Redaction**: Obscure sensitive data with "whiteout/blackout" rectangles.
- **Correction**: Overlay new text or images (logos/seals) onto the document.
- **Form Filling**: Add text and signatures to non-fillable PFDs.

## 3. Technical Specification
- **Engine**: Draggable Canvas for multi-object management (Select, Move, Delete).
- **Tools**: Text, Image, Rectangle, Ellipse, Line, and Pen (Freehand).
- **Logic**:
    - **Hit Testing**: Coordinate-based selection on DP-scaled canvas.
    - **Persistence**: Map canvas objects to `pdf-lib` native operators (drawText, drawRectangle, etc.) at 72 DPI.
    - **Properties**: Contextual toolbar for font (standard/embedded), color, and stroke settings.

## 4. Verification & Success Criteria
- [ ] Objects remain editable (movable/deletable) until final save.
- [ ] Final PDF uses native vector objects for shapes (not simple rasters).
- [ ] Accurate coordinate mapping between browser canvas and PDF points.
- [ ] Support for undo/redo state management.
