# RFC 0024 - PDF to Excel

- **Status**: Implemented
- **Author**: Antigravity
- **Date**: 2026-03-22
- **Completed**: 2026-07-03

## 1. Objective

Extract tabular data from PDF documents and export to Microsoft Excel (`.xlsx`) or CSV, entirely client-side. Files never leave the browser.

## 2. Package placement

Follows the monorepo lib pattern used by PDF → Word (RFC 0019):

| Layer | Path | Responsibility |
|---|---|---|
| Pure logic | `@gopdf/extract/pdfToExcel` | Text extraction, table detection, workbook build |
| Thin re-export | `apps/web/lib/tools/pdfToExcel.ts` | `export * from "@gopdf/extract/pdfToExcel"` |
| Tailwind UI | `apps/web/app/[locale]/tools/pdf-to-excel/` | Drop zone, preview, refinement controls |

**Why `@gopdf/extract`:** PDF → Word already lives here (`pdfToWord.ts`). Table extraction is another “pull structured data out of PDF text runs” concern — same dependency stack (`pdfjs-dist` via `@gopdf/page-render`).

**Why not `@gopdf/component`:** No Tailwind in packages; UI stays in `apps/web`.

## 3. Dependencies

| Package | Role |
|---|---|
| `pdfjs-dist` | `page.getTextContent()` — positioned text runs |
| `@gopdf/page-render` | Lazy `pdfjs` facade (SSR-safe) |
| `exceljs` | XLSX workbook assembly in browser |

## 4. Data model

All coordinates are **PDF point space** (origin bottom-left, y increases upward).

```typescript
TextFragment   { text, x, y, width }           // one pdf.js text item
TableRow       { y, cells: string[] }           // one logical row, fixed column count
DetectedTable  { id, pageIndex, tableIndex, rows, columnAnchors, bounds }
PdfTableAnalysis { tables, pageCount, fragmentsByPage }
```

**Table id:** `` `${pageIndex}-${tableIndex}` `` (`TABLE_ID_SEP = "-"`).

`fragmentsByPage` is cached after the first scan so refinement (tolerance / anchor nudge) re-runs detection without re-reading the PDF.

## 5. Pipeline

```
PDF File
  └─ pdfjs.getDocument → per page getTextContent
       └─ textItemsToFragments()          → TextFragment[]
            └─ detectTablesFromFragments() → DetectedTable[]
                 └─ exportTables()         → Blob (xlsx | csv)
```

### 5.1 Text extraction (`extractFragments.ts`)

Maps pdf.js `TextItem` → `TextFragment`:

- `x` = `transform[4]`
- `y` = `transform[5]`
- `width` = `item.width` or heuristic `str.length * 4`
- Empty / whitespace-only items dropped

Same coordinate source as `pdfToWord.ts` and `@gopdf/diff` text extraction.

### 5.2 Table detection (`detectTables.ts`)

Spatial heuristics only — **no reliance on PDF border operators**. Hidden tables (alignment-only) are detected when columns line up across rows.

**Constants** (`constants.ts`):

| Constant | Default | Meaning |
|---|---|---|
| `DEFAULT_Y_TOLERANCE` | 4 pt | Max Δy to merge fragments onto one line |
| `DEFAULT_CELL_GAP` | 10 pt | Min horizontal gap to split cells on a line |
| `DEFAULT_X_TOLERANCE` | 14 pt | Column anchor clustering radius |
| `MIN_TABLE_COLUMNS` | 2 | Line must have ≥2 cells to count as tabular |
| `MIN_TABLE_ROWS` | 2 | Block must have ≥2 tabular lines |

**Step 1 — Group fragments into lines**

```
for each fragment:
  find line where |line.y - frag.y| ≤ yTolerance
  else start new line
sort cells on each line by x
merge adjacent cells when (cell.x - prev.right) ≤ cellGap
sort lines top → bottom (descending y)
```

**Step 2 — Find table blocks**

Walk lines in order. A line is *tabular* when `cells.length ≥ MIN_TABLE_COLUMNS`.

- Non-tabular line → flush current block if `≥ MIN_TABLE_ROWS`
- Tabular line with vertical gap `> yTolerance * 6` from previous → start new block
- End → flush if `≥ MIN_TABLE_ROWS`

**Step 3 — Column anchors**

Collect all cell left-`x` values in the block → **cluster** sorted values: merge pairs within `xTolerance`, replace with midpoint.

Apply manual offsets: `columnAnchorOffsets[tableId][i]` adds pt to anchor `i`.

**Step 4 — Assign cells to columns**

For each cell on each row: `nearestColumnIndex(cell.x, anchors)` → fill `cells[]`. Colliding text in same column joined with space.

**Step 5 — Bounds**

`bounds` = axis-aligned rect from min/max of cell x/right and line y values — used for preview overlay.

### 5.3 Cell typing (`parseCellValue.ts`)

| Input pattern | Excel value | Format |
|---|---|---|
| `^-?\d+(\.\d+)?$` (commas stripped) | `number` | `0.##########` |
| `YYYY-MM-DD` or `YYYY/MM/DD` | `Date` | `yyyy-mm-dd` |
| else | string | `wrapText: true` |

**Multi-line cells (`mergeContinuationRows`):** If a row has exactly one non-empty column, treat it as continuation of the previous row — append `\n` to that column. Covers wrapped cell text split across PDF lines.

### 5.4 Export (`buildWorkbook.ts`)

**XLSX (`exceljs`):**

| `sheetMode` | Behavior |
|---|---|
| `single` | One worksheet `Extracted Tables`; tables separated by blank row |
| `per-page` | Worksheet `Page N` per page index; tables on that page appended |

Each row → `parseCellValue` → `addRow` with alignment `wrapText`, `vertical: top`.

**CSV:** Same row iteration; RFC 4180-style quoting when field contains `,` `"` or newline. Per-page mode prefixes `# Page N` section headers.

**Filter:** `includedTableIds` — only export checked tables from refinement UI.

## 6. Public API

```typescript
// Analyze (preview + refinement)
analyzePdfTables(file, onProgress?, detectOptions?) → PdfTableAnalysis

// Re-detect after UI tweak (uses cached fragmentsByPage)
detectTablesFromPages(fragmentsByPage, detectOptions?) → DetectedTable[]

// Export only
exportTables(tables, { format, sheetMode, includedTableIds? }) → Blob

// One-shot
pdfToExcel(file, exportOptions, onProgress?, detectOptions?) → { blob, analysis }
```

**`DetectOptions`:** `yTolerance`, `cellGap`, `xTolerance`, `columnAnchorOffsets`.

## 7. Web UI

### 7.1 Files

| File | Role |
|---|---|
| `page.tsx` | State machine: drop → scan → refine → export → download |
| `TablePreview.tsx` | pdf.js canvas render + absolute-position highlight rects |

### 7.2 Flow

1. **Drop PDF** → `analyzePdfTables` with progress (`scanningPage {current}/{total}`)
2. **Preview** — active page canvas; overlays for included tables (`border-brand`, `data-testid=table-highlight-{id}`)
3. **Refinement panel**
   - Column snap tolerance slider (8–24 pt) → `redetect({ xTolerance })`
   - Per-table checkbox → `includedTableIds`
   - Per-column **±** buttons → nudge anchor by `ANCHOR_NUDGE_PT` (4 pt) → update `columnAnchorOffsets` → `detectTablesFromPages`
4. **Export options** — format (XLSX / CSV), sheet mode (single / per-page)
5. **Download** → `exportTables` + `DownloadButton` + history store entry

### 7.3 Preview coordinate transform

PDF y is bottom-origin; DOM is top-origin:

```
domLeft   = bounds.x * scale
domTop    = (pageHeight - bounds.y - bounds.height) * scale
domWidth  = bounds.width * scale
domHeight = bounds.height * scale
```

`scale = containerWidth / pageViewport.width`.

## 8. Registration & i18n

- Slug: `pdf-to-excel` → `pdfToExcel` in `apps/web/lib/toolSlugRegistry.json`
- `Header` convert group, `HOME_TOOL_SLUGS`, smoke e2e
- Keys: `Tools.pdfToExcel`, `ToolsCatalog.pdfToExcel`, `ToolPages.pdfToExcel.*` (22 strings)
- Spec: `.claude/skills/i18n-sync/specs/pdf-to-excel.json`
- Verify: `pnpm check:i18n` (reads registry — see RFC 0071)
- Apply: `node .claude/skills/i18n-sync/scripts/translate_locales.js .claude/skills/i18n-sync/specs/pdf-to-excel.json`
- Verify: `pnpm check:i18n`

## 9. Security & privacy

- Same model as all GoPDF tools: PDF bytes stay in memory; no upload endpoint.
- Detection operates on text runs only — no script execution.
- Scanned/image-only PDFs return zero tables; UI shows `noTables`.

## 10. Limitations

| Case | Behavior |
|---|---|
| Image-only / scanned PDF | No text layer → no tables |
| Encrypted PDF | `analyzePdfTables` throws → `errorAnalyze` |
| Merged cells in source PDF | Not detected as merged; may duplicate columns |
| Nested tables | Detected as separate blocks if vertical gap exceeds threshold |
| RTL / vertical text | Untested; may mis-cluster columns |
| Very wide documents | All pages scanned sequentially on main thread |

## 11. Tests

| File | Coverage |
|---|---|
| `packages/extract/src/__tests__/pdfToExcel.test.ts` | `parseCellValue`, `mergeContinuationRows`, borderless grid detection, anchor offsets |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | slug mapping |
| `e2e/tests/smoke.spec.ts` | route loads |

## 12. Success criteria

- [x] Numeric integrity — numbers export as Excel numbers, not strings
- [x] Multi-line cell content wrapped — `mergeContinuationRows` + `wrapText`
- [x] Hidden tables (no borders) detected — alignment-only unit fixture
- [x] Preview highlights detected tables
- [x] Manual boundary adjustment — tolerance slider + column ± nudge
- [x] Single sheet / sheet per page export
- [x] i18n all locales — `pnpm check:i18n`
- [x] Client-side only — no network upload

## 13. Related RFCs

- **RFC 0019** — PDF to Word (same extract package, line grouping pattern)
- **RFC 0025** — PDF to PPT (separate conversion path)
