# RFC 0032 - Native Text Edit

- **Status**: Completed
- **Author**: Antigravity / Cursor
- **Date**: 2026-03-22
- **Updated**: 2026-07-03
- **Completed**: 2026-07-03

## 1. Objective

Enable direct modification of **existing text** inside a PDF in the browser — click a text line, edit copy, adjust size/color/bold, download a new PDF. Distinct from RFC **0012 Edit PDF** (Fabric annotation layer: shapes, free text boxes, stamps).

**Non-goals:** true in-place content stream surgery; embedding original PDF fonts; editing scanned/image-only pages (use OCR RFC first); server-side processing; removing original text from the pdf.js text layer (mask-only v1).

## 2. Problem

| Approach | Issue |
|---|---|
| RFC 0012 Fabric editor | Adds overlay objects; does not replace existing body text |
| pdf-lib `drawText` only | No discovery of where text lives |
| pdf.js text layer + CSS hide | Browser-only; no downloadable PDF |
| Full content-stream rewrite | Fragile, font/CID dependent — out of scope v1 |

**Required:** pdf.js locates text runs → user edits in UI → pdf-lib **white mask + overlay** → downloadable PDF with visible replacement text.

## 3. Package placement

| Layer | Path | Responsibility |
|---|---|---|
| Text discovery | `@gopdf/extract` → `textRuns.ts` | `getTextContent`, line grouping, `PdfTextRun[]` |
| PDF mutation | `@gopdf/document` → `nativeTextEdit.ts` | `applyNativeTextEdits`, `buildNativeTextEdit` |
| Web re-exports | `apps/web/lib/tools/textRuns.ts`, `nativeTextEdit.ts` | Thin `export *` |
| UI | `apps/web/app/[locale]/tools/native-text-edit/page.tsx` | Canvas, click overlays, editor, download |

**Why split extract/document:** pdf.js lives in extract/page-render; pdf-lib mutation belongs in `@gopdf/document` (same as form filler, watermark).

## 4. Dependencies

| Package | Role |
|---|---|
| `pdfjs-dist` / `@gopdf/page-render` | Render page + `getTextContent` |
| `@cantoo/pdf-lib` | Mask rectangles + replacement `drawText` |
| `@gopdf/browser-files` | File → bytes (transitive) |

## 5. Data model

```typescript
// packages/extract/src/textRuns.ts
PdfTextRun {
  id: string              // e.g. "p0-l3"
  pageIndex: number       // 0-based
  text: string            // merged line text
  x, y: number            // PDF user space, origin bottom-left; y = baseline
  width, height: number    // bounding box (pt)
  fontSize: number
  fontName: string
}

// packages/document/src/nativeTextEdit.ts
NativeTextEdit {
  pageIndex, x, y, width, height, fontSize: number
  text: string            // supports \n multiline
  color?: { r, g, b }     // 0–1
  bold?: boolean
}
```

Constants:

| Name | Value | Meaning |
|---|---|---|
| `TEXT_RUN_LINE_Y_TOLERANCE_PT` | `3` | Group pdf.js items into one line |
| `MASK_PADDING_PT` | `1` | White rect padding around mask |
| `LINE_HEIGHT_FACTOR` | `1.25` | Multiline vertical step |
| `RENDER_SCALE` (web) | `1.25` | pdf.js canvas scale |

## 6. Pipeline

```
PDF File
  └─ extractPdfTextRuns (pdf.js)
       └─ per page: getTextContent → groupTextItemsIntoRuns → PdfTextRun[]
  └─ Web: render canvas + positioned buttons over runs (current page)
  └─ User: click run → textarea + fontSize / color / bold → save to edits map
  └─ applyNativeTextEdits (pdf-lib)
       └─ for each edit:
            ├─ drawRectangle white mask over run bbox (+ multiline height)
            └─ drawText line(s) with Helvetica / HelveticaBold
       └─ save → Uint8Array
```

### 6.1 `groupTextItemsIntoRuns`

- Filter empty `str`
- Cluster by `transform[5]` (Y) within ±3 pt
- Sort runs left-to-right (`transform[4]`)
- Merge line text with spaces; bbox = min X, max right, max fontSize

### 6.2 `applyNativeTextEdits`

- Load PDF once; embed `StandardFonts.Helvetica` + `HelveticaBold`
- Mask color fixed **white** `rgb(1,1,1)` — v1 does not sample page background
- Multiline: split on `\r?\n`, decrement baseline by `fontSize * 1.25`

### 6.3 Web overlay hit targets

```typescript
left   = run.x * scale
top    = (pageHeight - run.y - run.height) * scale   // DOM top-left
width  = run.width * scale
height = run.height * scale
```

Edited runs: green border; active run: brand ring.

## 7. Web UI

Route: `/[locale]/tools/native-text-edit`

1. Drop single PDF
2. Scan text runs; error if none (`noText`)
3. Canvas + page prev/next
4. Click text overlay → sidebar/inline editor (textarea, font size 6–72, color picker, bold)
5. Save edit → counted in sidebar (`editedCount`)
6. **Apply edits & download** → `applyNativeTextEdits` → DownloadButton

Header **edit** group; home grid `Type` icon.

**Diff vs RFC 0012:** no Fabric; targets existing text lines; output still contains original streams under white mask.

## 8. Registration & i18n

| Step | Location |
|---|---|
| Registry | `"native-text-edit": "nativeTextEdit"` in `toolSlugRegistry.json` |
| Spec | `.claude/skills/i18n-sync/specs/native-text-edit.json` |
| Verify | `translate_locales.js` → 11 locales · `pnpm check:i18n` |

Message keys (English):

| Key | English |
|---|---|
| `Tools.nativeTextEdit` | Edit PDF Text |
| `ToolsCatalog.nativeTextEdit.title` | Edit PDF Text |
| `ToolsCatalog.nativeTextEdit.homeDesc` | Click existing text and replace it in-place |
| `ToolsCatalog.nativeTextEdit.pageDesc` | Locate text runs with pdf.js, mask the original, and overlay your edits with pdf-lib |
| `ToolPages.nativeTextEdit.scanning` | Scanning text layers… |
| `ToolPages.nativeTextEdit.noText` | No selectable text was found in this PDF. |
| `ToolPages.nativeTextEdit.pageIndicator` | Page {current} of {total} |
| `ToolPages.nativeTextEdit.editorTitle` | Edit selected text |
| `ToolPages.nativeTextEdit.saveEdit` | Save change |
| `ToolPages.nativeTextEdit.downloadAction` | Apply edits & download |
| `ToolPages.nativeTextEdit.editedCount` | {count} edit(s) ready |

(Full list in spec JSON — 20 keys.)

## 9. Tests

| File | Coverage |
|---|---|
| `packages/extract/src/__tests__/textRuns.test.ts` | line grouping / merge |
| `packages/document/src/__tests__/nativeTextEdit.test.ts` | mask+overlay bytes change; multiline (mock PDF) |
| `packages/extract/src/__tests__/rfc0032-0034.integration.test.ts` | real pdf-lib PDF: extract runs, edit roundtrip rediscoverable by pdf.js |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | `native-text-edit` slug |
| `e2e/tests/native-text-edit.spec.ts` | shell en-US + zh-CN; upload → overlays; edit → apply → download `.pdf` |
| `e2e/tests/smoke.spec.ts` | `/tools/native-text-edit` route 200 |

## 10. File tree

```
packages/extract/src/
  textRuns.ts
  __tests__/textRuns.test.ts

packages/document/src/
  nativeTextEdit.ts
  __tests__/nativeTextEdit.test.ts

apps/web/
  lib/tools/textRuns.ts
  lib/tools/nativeTextEdit.ts
  app/[locale]/tools/native-text-edit/page.tsx

.claude/skills/i18n-sync/specs/native-text-edit.json
e2e/tests/native-text-edit.spec.ts
```

## 11. Limitations

| Case | Behavior |
|---|---|
| Scanned PDF | No text runs → `noText` error |
| Non-white backgrounds | White mask may show box on colored paper |
| Original fonts | Replacement uses Helvetica only |
| Searchable layer | Original glyph data may remain under mask |
| Italic | Not in v1 (bold only) |
| Background color pick | Not in v1 |

## 12. Success criteria

- [x] Click-to-edit on pdf.js canvas with line-level runs
- [x] Font size, color, bold + multiline textarea
- [x] White mask + overlay download via pdf-lib
- [x] Page navigation; edit count + progress states
- [x] Registry, Header edit, home grid, smoke e2e
- [x] i18n 11 locales via spec + translate_locales.js
- [x] `pnpm check:i18n`, `@gopdf/document test`, `@gopdf/extract test`
- [x] Client-side only

## 13. Related RFCs

| RFC | Relationship |
|---|---|
| **0012** | Fabric annotation editor — complementary, not duplicate |
| **0031** | Form filler — shared overlay coordinate pattern |
| **0033** | PDF→Text — shared `getTextContent` line grouping |
| **0071** | Tool slug + i18n workflow |
