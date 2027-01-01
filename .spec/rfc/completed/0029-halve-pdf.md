# RFC 0029 - Halve PDF Pages

- **Status**: Completed
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2026-07-03

## 1. Objective
Split PDF pages down the vertical or horizontal middle, specifically for processing scanned books where two pages are captured on one sheet.

## 2. Technical Specification
- **Package**: `@gopdf/document` — `halvePdf`, `computeHalveBoxes`, `clampSplitRatio`
- **Core Strategy**: Viewport manipulation and page duplication via pdf-lib `copyPages` + `MediaBox`/`CropBox`.
- **Processing Logic**: 
    - For each original page, create two duplicate pages in the resulting PDF.
    - Apply a `MediaBox` and `CropBox` constraint to the left (or top) half for the first duplicate.
    - Apply a corresponding constraint to the right (or bottom) half for the second duplicate.
    - Re-order the results into a continuous flow.
- **Adjustable cut line**: `splitRatio` (0.05–0.95, default 0.5) for off-center scans.

## 3. User Experience & Interface
- **Route**: `/{locale}/tools/halve`
- **Orientation**: Switch between Vertical split (Side-by-side) and Horizontal split (Single sheet stack).
- **Control**: Visual cut-line slider (5–95%) with diagram preview.

## 4. Verification & Success Criteria
- [x] Resulting PDF has exactly twice the number of pages (unless selective).
- [x] No content is lost at the cut line.
- [x] Consistent sizing across the halved pages.

## 5. Implementation
| Layer | Path |
|-------|------|
| Logic | `packages/document/src/halve.ts` |
| Web re-export | `apps/web/lib/tools/halve.ts` |
| Page | `apps/web/app/[locale]/tools/halve/page.tsx` |
| Registry | `apps/web/lib/toolSlugRegistry.json` → `"halve": "halve"` |
| i18n | `.claude/skills/i18n-sync/specs/halve.json` |
| Tests | `packages/document/src/__tests__/halve.test.ts` |
