# RFC 0025 - PDF to PowerPoint

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2026-07-03

## 1. Objective

Convert PDF pages into editable PowerPoint slides (`.pptx`) with background page rasters and positioned text boxes, entirely client-side.

## 2. Package placement

| Layer | Path | Responsibility |
|---|---|---|
| Pure logic | `@gopdf/extract/pdfToPpt` | Page rasterize, text box extraction, PptxGenJS build |
| Thin re-export | `apps/web/lib/tools/pdfToPpt.ts` | `export * from "@gopdf/extract/pdfToPpt"` |
| Tailwind UI | `apps/web/app/[locale]/tools/pdf-to-ppt/page.tsx` | Drop zone, page picker, layout options |

Same pattern as RFC 0024 (`pdfToExcel`) and RFC 0019 (`pdfToWord`).

## 3. Dependencies

| Package | Role |
|---|---|
| `pdfjs-dist` | Text extraction + page render to canvas |
| `@gopdf/page-render` | Lazy `pdfjs` facade |
| `pptxgenjs` | `.pptx` assembly in browser |

## 4. Data model

```typescript
SlideTextBox     { text, x, y, w, h, fontSize, bold? }  // inches, top-left
SlidePageContent { pageIndex, pageWidthPt, pageHeightPt, backgroundDataUrl?, textBoxes }
PdfToPptOptions  { pageIndices, slideLayout, template, transitions? }
```

**Slide layouts:**

| Key | PptxGenJS layout | Size (in) |
|---|---|---|
| `16x9` | `LAYOUT_16x9` | 10 × 5.625 |
| `4x3` | `LAYOUT_4x3` | 10 × 7.5 |

**Templates:**

| Key | Behavior |
|---|---|
| `background-image` | JPEG page raster as slide background + text boxes |
| `editable-only` | Text boxes only, white slide |

## 5. Pipeline

```
PDF File
  └─ pdfjs.getDocument
       └─ for each selected pageIndex:
            ├─ getTextContent → extractTextBoxesFromItems() → SlideTextBox[]
            ├─ (optional) renderPageBackgroundDataUrl() → JPEG data URL
            └─ SlidePageContent
       └─ buildPresentation() → Blob (.pptx)
```

### 5.1 Text extraction (`extractTextBoxes.ts`)

- Group pdf.js `TextItem` runs by Y (`LINE_Y_TOLERANCE_PT = 3`)
- Merge runs on same line left-to-right
- Map PDF point coords → slide inches (`coordinates.ts`):
  - X: linear scale page width → slide width
  - Y: flip PDF bottom-origin to slide top-origin
  - Font size scaled proportionally (min 8 pt)

### 5.2 Background raster (`renderPageImage.ts`)

- `html2canvas`-free: pdf.js `page.render` → canvas at `RENDER_SCALE = 2`
- JPEG data URL quality 0.92 for crisp backgrounds

### 5.3 Presentation build (`buildPresentation.ts`)

- `PptxGenJS` with selected layout (`LAYOUT_16x9` / `LAYOUT_4x3`)
- `slide.addText()` for each box — editable in PowerPoint
- `slide.background = { data }` when template is `background-image`

## 6. Public API

```typescript
pdfToPpt(file, options, onProgress?) → Blob
```

**Options:** `pageIndices` (0-based), `slideLayout`, `template`.

## 7. Web UI

1. Drop PDF → all pages pre-selected via `PageSelector`
2. Toggle pages (thumbnails)
3. Options: 16:9 / 4:3, template
4. Convert → progress per slide
5. Download `.pptx` + history entry

Reuses shared `PageSelector` + `PageThumbnail` from split tool.

## 8. Registration & i18n

- Slug: `pdf-to-ppt` → `pdfToPpt` in `apps/web/lib/toolSlugRegistry.json`
- Spec: `.claude/skills/i18n-sync/specs/pdf-to-ppt.json` (18 keys × 11 locales)
- Verify: `pnpm check:i18n` (reads registry — see RFC 0071)

## 9. Security & privacy

Client-side only; no upload. Encrypted/image-only PDFs fail gracefully.

## 10. Limitations

| Case | Behavior |
|---|---|
| Scanned PDF (no text layer) | Background slides only; empty text boxes |
| Complex vector art | Raster background preserves visuals; text may duplicate if OCR layer absent |
| Merged PDF text | Line grouping may split/merge incorrectly |

## 11. Tests

| File | Coverage |
|---|---|
| `packages/extract/src/__tests__/pdfToPpt.test.ts` | coordinate mapping, text line grouping |
| `e2e/tests/pdf-to-ppt.spec.ts` | shell, upload options, zh-CN locale |
| `e2e/tests/smoke.spec.ts` | route registered |

## 12. Success criteria

- [x] Text remains editable in PPTX — `slide.addText()` text boxes
- [x] Image assets crisp and positioned — 2× JPEG background + inch-mapped boxes
- [x] Slide master layout applied — `LAYOUT_16x9` / `LAYOUT_4x3`
- [x] Page selection — `PageSelector`
- [x] Layout templates — background-image / editable-only
- [x] i18n all locales
- [x] Client-side only

## 13. Related RFCs

- **RFC 0019** — PDF to Word (text line grouping)
- **RFC 0024** — PDF to Excel (same extract package pattern)
