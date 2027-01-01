# RFC 0031 - Form Filler

- **Status**: Completed
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2026-07-03

## 1. Objective
Efficiently detect and fill interactive PDF forms (`AcroForms`) in the browser.

## 2. Technical Specification
- **Package**: `@gopdf/document` — `listPdfFormFields`, `fillPdfForm`, `findMissingRequiredFields`, `FormValidationError`
- **Core Library**: `@cantoo/pdf-lib` (Form module)
- **Processing Logic**: 
    - Identify interactive widgets and field names via `PDFForm.getFields()`.
    - Expose descriptors (text, checkbox, dropdown, radio, read-only, required, widget rects).
    - Map UI values back with field setters; optional `flatten: true`.
- **Validation**: `findMissingRequiredFields` + `FormValidationError` before save.

## 3. User Experience & Interface
- **Route**: `/{locale}/tools/form-filler`
- **Sidebar Editor**: Scrollable field list with type-appropriate controls
- **Overlay**: pdf.js canvas + positioned inputs on widget rectangles
- **Page navigation**: Prev/next for multi-page forms
- **Flatten toggle**: Fillable vs flattened download

## 4. Verification & Success Criteria
- [x] Captured data persisted into PDF dictionary
- [x] Read-only fields + required field validation
- [x] Fillable or flattened output option

## 5. Implementation
| Layer | Path |
|-------|------|
| Logic | `packages/document/src/formFiller.ts` |
| Web re-export | `apps/web/lib/tools/formFiller.ts` |
| Page | `apps/web/app/[locale]/tools/form-filler/page.tsx` |
| Registry | `apps/web/lib/toolSlugRegistry.json` → `"form-filler": "formFiller"` |
| i18n | `.claude/skills/i18n-sync/specs/form-filler.json` |
| Tests | `packages/document/src/__tests__/formFiller.test.ts` |
| e2e | `e2e/tests/form-filler.spec.ts`, `e2e/tests/smoke.spec.ts`, `e2e/tests/home.spec.ts` |

## 6. Registration & i18n
- Header **edit** group + home grid (`ClipboardList` icon)
- `translate_locales.js` → 11 locales · `pnpm check:i18n`

## 7. Success criteria (§13 ship)
- [x] Sidebar + overlay + flatten toggle
- [x] Registry, Header, **home grid**, smoke e2e
- [x] Unit tests (`formFiller.test.ts`) + slug test
- [x] i18n 11 locales
- [x] `pnpm check:i18n`, `@gopdf/document test`, `@gopdf/i18n test`
