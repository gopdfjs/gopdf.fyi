# RFC 0062 - Fabric.js PDF Editor Engine

- **Status**: Proposed → Implemented
- **Author**: Antigravity
- **Date**: 2026-03-24
- **Supersedes**: RFC 0061 (partial)

## 1. Objective
Use **Fabric.js v6** as the interactive canvas engine for the PDF editor, replacing manual hit-testing and pointer-event math with a fully-featured object model that provides selection, multi-drag, resize handles, and rotation out of the box.

## 2. Architecture: Layered Canvas

```
┌──────────────────────────────────────────┐
│        Fabric.js Canvas (top)             │  ← user interaction
│   FabricRect / FabricText / FabricImage  │
├──────────────────────────────────────────┤
│         PDF.js Canvas (bottom)           │  ← PDF page render (read-only)
└──────────────────────────────────────────┘
```

Both canvases are stacked using absolute positioning. The PDF canvas is rendered once per page change; the Fabric canvas sits on top with `pointer-events: all`.

## 3. Key APIs

```typescript
import { Canvas, Rect, Ellipse, Line, FabricText, FabricImage } from 'fabric';

// Init
const fc = new Canvas(canvasEl, { selection: true });

// Render PDF as background image
const bg = await FabricImage.fromURL(dataURL);
bg.set({ selectable: false, evented: false, excludeFromExport: true });
fc.backgroundImage = bg;

// Add shapes
fc.add(new Rect({ left: 100, top: 100, width: 200, height: 80, fill: 'red', opacity: 0.5 }));
fc.add(new FabricText('Hello', { left: 50, top: 50, fontSize: 20, fill: '#000' }));
fc.add(new Ellipse({ rx: 60, ry: 30, fill: 'blue', opacity: 0.4 }));
fc.add(new Line([0,0, 200,0], { stroke: 'green', strokeWidth: 3 }));
```

## 4. Coordinate Mapping (Fabric → PDF)
Fabric uses CSS pixel space (top-left origin). PDF uses points (72 dpi, bottom-left origin).

```
pdfX = fabricLeft / canvasWidth  * pageInfo.width
pdfY = pageInfo.height - (fabricTop + fabricHeight) / canvasHeight * pageInfo.height
```

## 5. Features Unlocked by Fabric.js
| Feature | Manual Canvas | Fabric.js |
|---|---|---|
| Drag to move | ❌ Broken | ✅ Built-in |
| Corner resize handles | ❌ Missing | ✅ Built-in |
| Rotation | ❌ Not present | ✅ Built-in |
| Multi-select | ❌ Not present | ✅ Built-in |
| Keyboard delete | ❌ Not present | ✅ Event-driven |
| Z-ordering | ❌ Not present | ✅ Built-in |
| Undo/Redo | ❌ Not present | ✅ Via state snapshots |

## 6. Save Flow
Fabric objects are serialized via `fc.getObjects()` and mapped to `Annotation[]` for `applyEdits()` (pdf-lib). The Fabric canvas is never embedded in the PDF directly.

## 7. Verification & Success Criteria
- [ ] Drag to move every object type
- [ ] Resize via corner handles
- [ ] Rotate objects via rotation handle
- [ ] Keyboard `Delete` removes selected object
- [ ] Final PDF correctly embeds all shapes and text at correct coordinates
- [ ] No dependencies on external servers
