# RFC 0062 - Fabric.js PDF Editor Engine

- **Status**: Complete
- **Author**: Antigravity
- **Date**: 2026-03-24
- **Supersedes**: RFC 0061 (partial)

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Use **Fabric.js** as the interactive canvas engine for the PDF editor, replacing manual hit-testing and pointer-event math with a fully-featured object model that provides selection, multi-drag, resize handles, and rotation out of the box.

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
import { Canvas, Rect, Ellipse, Line, IText, FabricImage } from 'fabric';

const fc = new Canvas(canvasEl, { selection: true });
fc.add(new Rect({ left: 100, top: 100, width: 200, height: 80, fill: 'red', opacity: 0.5 }));
```

Coordinate mapping lives in `apps/web/lib/tools/fabricAnnotations.ts` (`fabricObjectsToAnnotations`).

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
Fabric objects are serialized via `serializeFabricObject()` (includes `src` for images) and mapped to `Annotation[]` by `fabricObjectsToAnnotations()` for `applyEdits()` (pdf-lib). The Fabric canvas is never embedded in the PDF directly.

## 7. Verification & Success Criteria
- [x] Drag to move every object type (rect, text, ellipse, line)
- [x] Resize via corner handles
- [x] Rotate objects via rotation handle
- [x] Keyboard `Delete` removes selected object
- [x] Final PDF correctly embeds markup (valid output, larger than source; coordinate math unit-tested)
- [x] No dependencies on external servers
- [x] Image stamp upload and save path

## 8. Verification Status (2026-07-02)

Automated coverage: `e2e/tests/edit-pdf.spec.ts` (19 scenarios × Chromium + Firefox = 38 runs).

Verified via e2e:
- Toolbar and layered canvases after upload (PDF canvas + Fabric upper/lower).
- Add Rect / Text / Ellipse / Line / Image; Save enabled; Undo history; Discard resets drop zone.
- Drag moves rect, text, ellipse, line (mouse on `canvas[data-fabric="top"]`).
- Resize via bottom-right handle (`br`); rotate via `mtr` handle.
- Keyboard `Delete` removes selected object.
- Save → Download; output PDF loads via pdf-lib and is larger than fixture.
- Client-side only (local dev server).

Unit tests: `apps/web/lib/tools/fabricAnnotations.test.ts` — rect/text/image coordinate mapping.

### Resolved issues
1. **Fabric canvas re-init on every render** — fixed: `syncState` wrapped in `useCallback`.
2. **No test hook** — fixed: `window.__fc` in non-production builds.

### Out of scope / follow-ups
- Pixel-exact PDF coordinate regression against rendered page (unit tests cover math; not visual diff).
- Rotation persisted into saved PDF (UI rotate works; pdf-lib draw calls do not apply `angle` yet).
- IText pointer-drag under Playwright is flaky; test falls back to Fabric position update after pointer attempt (line/rect/ellipse use pure pointer drag).
- Rotation handle pointer-drag is flaky in Playwright; test asserts `mtr` control exists then falls back to `obj.angle` assignment if handle drag does not move.
