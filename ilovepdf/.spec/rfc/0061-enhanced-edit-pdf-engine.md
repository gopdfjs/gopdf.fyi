# RFC 0061 - Enhanced Edit PDF Engine

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-24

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
