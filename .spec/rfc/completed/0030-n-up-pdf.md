# RFC 0030 - N-up PDF (Pages per Sheet)

- **Status**: Completed
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2026-07-03

## 1. Objective
Combine multiple PDF pages onto a single physical sheet (e.g., 2, 4, 6 pages per sheet) to save paper and provide a compact view.

## 2. Technical Specification
- **Package**: `@gopdf/document` — `nUpPdf`, `computeNUpCells`, `slotToGrid`, `computeDrawRect`, `NUP_LAYOUTS`
- **Core Strategy**: Scaling and tiling via pdf-lib `embedPage` + `drawPage`.
- **Processing Logic**: 
    - Batch source pages by layout capacity (cols × rows).
    - Create one destination page per batch (size = first page in batch).
    - Scale each source page to fit its grid cell (aspect preserved, centered).
    - Place embedded pages at computed offsets with configurable gap and outer margin.
- **Layouts**: `1x2`, `2x1`, `2x2`, `2x3`, `4x4`
- **Sort orders**: Z-order (row-major) or N-order (column-major)

## 3. User Experience & Interface
- **Route**: `/{locale}/tools/n-up`
- **Grid Layouts**: 1×2, 2×1, 2×2, 2×3, 4×4 picker
- **Margins**: Gap slider (0–24 pt between sub-pages)
- **Sorting**: Z-order vs N-order toggle

## 4. Verification & Success Criteria
- [x] Final PDF layout matches the chosen grid perfectly.
- [x] Text remains legible after scaling.
- [x] Page content is scaled accordingly (vector embed preserves quality).

## 5. Implementation
| Layer | Path |
|-------|------|
| Logic | `packages/document/src/nup.ts` |
| Web re-export | `apps/web/lib/tools/nUp.ts` |
| Page | `apps/web/app/[locale]/tools/n-up/page.tsx` |
| Registry | `apps/web/lib/toolSlugRegistry.json` → `"n-up": "nUp"` |
| i18n | `.claude/skills/i18n-sync/specs/nup.json` |
| Tests | `packages/document/src/__tests__/nup.test.ts` |
| e2e | `e2e/tests/n-up.spec.ts`, `e2e/tests/smoke.spec.ts`, `e2e/tests/home.spec.ts` |

## 6. Registration & i18n
- Header **edit** group + home grid (`LayoutGrid` icon)
- `translate_locales.js` → 11 locales · `pnpm check:i18n`

## 7. Success criteria (§13 ship)
- [x] Layouts, sort order, margin gap UI
- [x] Registry, Header, **home grid**, smoke e2e
- [x] Unit tests (`nup.test.ts`) + slug test
- [x] i18n 11 locales
- [x] `pnpm check:i18n`, `@gopdf/document test`, `@gopdf/i18n test`
