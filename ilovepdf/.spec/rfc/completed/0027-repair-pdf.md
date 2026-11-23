# RFC 0027 - Repair PDF

- **Status**: Implemented
- **Author**: Antigravity / Cursor
- **Date**: 2026-03-22
- **Updated**: 2026-07-03
- **Completed**: 2026-07-03

## 1. Objective

Recover and fix corrupted or broken PDF documents in the browser — damaged `xref` tables, truncated trailers, interrupted downloads, and other structural errors that prevent standard readers from opening the file.

User uploads a broken PDF; tool attempts recovery, shows a **recovery report** (objects found, strategy used, pages recovered, warnings), validates output openability, then offers download.

**Non-goals for this RFC:** server-side Ghostscript/qpdf repair, repair of non-PDF binaries renamed to `.pdf`. Password removal without repair (see RFC 0022 — repair may decrypt with user password then rebuild).

## 2. Problem

| Approach | Issue |
|---|---|
| Manual hex edit of `xref` / `trailer` | Fragile; easy to make file worse |
| `pdf-lib` load + save only | Works when parser can load; fails on severely corrupted xref |
| Full page raster (always) | Opens almost anything pdf.js can render, but destroys vectors/forms on every page |
| Server-side qpdf / mutool | Out of scope — client-only product constraint |

**Required:** tiered recovery — preserve vectors when possible; fall back to visual rebuild when structure is unrecoverable; client-side only; user-visible report.

## 3. Package placement

Same lib pattern as RFC 0024 / 0025 / 0026 / 0071:

| Layer | Path | Responsibility |
|---|---|---|
| Pure logic | `@gopdf/repair` | Stream scan, pdf-lib rebuild, pdf.js raster fallback, validation |
| Thin re-export | `apps/web/lib/tools/repair.ts` | `export * from "@gopdf/repair"` |
| Tailwind UI | `apps/web/app/[locale]/tools/repair/` | Drop zone, progress, recovery report, download |

**Why new package `@gopdf/repair`:** combines byte-level PDF stream analysis, pdf-lib rebuild, and pdf.js raster fallback — distinct from `@gopdf/document` (single-purpose pdf-lib ops) and `@gopdf/redact` (security raster with region boxes).

**Why not `@gopdf/document`:** repair is not a single pdf-lib primitive; needs stream scanner + dual-strategy pipeline + validation.

## 4. Dependencies

| Package | Role |
|---|---|
| `pdf-lib` | `PDFDocument.load`, `copyPages`, `save` — xref rebuild when load succeeds |
| `pdfjs-dist` | Lenient parse + `page.render` for raster fallback |
| `@gopdf/page-render` | `loadPdfDocument`, `renderPdfToCanvas`, worker facade |

No new npm dependencies beyond existing monorepo stack.

## 5. Data model

```typescript
/** How the output PDF was produced. */
RepairStrategy = "pdf-lib-rebuild" | "xref-surgery-rebuild" | "pdfjs-raster-rebuild" | "failed"

RepairPdfOptions { password?: string }

/** Result of scanning raw bytes for PDF object markers. */
ObjectScanResult {
  objectsFound: number       // count of `\d+ \d+ obj` markers
  objectsWithEndobj: number  // markers followed by `endobj` before next obj
  orphanObjects: number      // objectsFound - objectsWithEndobj
  hasStartxref: boolean
  hasTrailer: boolean
  fileSizeBytes: number
}

RepairReport {
  strategy: RepairStrategy
  scan: ObjectScanResult
  inputPages: number | null   // pages pdf-lib or pdf.js could read from input
  outputPages: number
  warnings: string[]          // human-readable, shown in UI log
  validated: boolean          // output passed openability check
}

RepairPdfResult { bytes, report }
BatchRepairItemResult { fileName, ok, result?, errorMessage? }
BatchRepairResult { items, successCount }
```

Constants:

| Name | Value | Meaning |
|---|---|---|
| `REPAIR_RENDER_SCALE` | `2` | Raster DPI factor for pdf.js fallback pages |
| `OBJ_MARKER_RE` | `/(\d+)\s+(\d+)\s+obj\b/g` | Stream scan for object headers |
| `ENDOBJ_MARKER` | `"endobj"` | Pairing marker after `obj` |

## 6. Recovery model (core design)

### 6.1 Tiered strategy

```
PDF File (bytes)
  └─ scanPdfObjects(bytes) → ObjectScanResult (always, for report)
  └─ repairPdf(file, onProgress?)
       ├─ Strategy A: rebuildViaPdfLib(bytes, options?)
       │    if load fails → warning, try Strategy C
       │
       ├─ Strategy C: rebuildViaXrefSurgery(bytes) → rebuildViaPdfLib
       │    scan obj offsets, rebuild classic xref/trailer, then pdf-lib copyPages
       │    if fails → warning, try Strategy B
       │
       ├─ Strategy B: rebuildViaPdfJsRaster(bytes, options?)
       │    if load fails → strategy "failed", throw
       │
       └─ validatePdfOpenable(outputBytes) → report.validated
            if false → throw (do not offer download)
```

**Why Strategy A first:** when pdf-lib can parse the file, `copyPages` + `save()` produces a clean PDF 1.7 with correct xref without destroying content. Many "corrupted" files are healthy bodies with bad xref — re-save fixes them.

**Why Strategy C between A and B:** rebuilds xref from scanned `obj` offsets when bodies are intact but trailer/startxref is broken — preserves vectors without full raster.

**Why Strategy B last:** pdf.js tolerates more structural damage than pdf-lib. Raster rebuild guarantees openability at the cost of image-only pages.

### 6.2 Stream scan (`scanPdfObjects.ts`)

1. Decode bytes as Latin-1 string (PDF binary-safe for marker search).
2. `OBJ_MARKER_RE` global match → `objectsFound`.
3. For each match offset, search forward for `endobj` before next `obj` → `objectsWithEndobj`.
4. `orphanObjects = objectsFound - objectsWithEndobj`.
5. Set `hasStartxref` / `hasTrailer` via substring checks (`startxref`, `trailer`).

Scan is **diagnostic**; Strategy C **writes** a new xref/trailer appended after the last `endobj`.

### 6.3 Xref surgery (`rebuildViaXrefSurgery.ts`)

1. `collectPdfObjectEntries` — byte offset per `N G obj`.
2. Truncate tail after last `endobj`.
3. Resolve `/Root` from trailer or first `/Type /Catalog` object.
4. Emit classic `xref` table + `trailer` + `startxref` + `%%EOF`.
5. Feed result to Strategy A.

### 6.4 pdf-lib rebuild (`rebuildViaPdfLib.ts`)

```typescript
export async function rebuildViaPdfLib(bytes: Uint8Array): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const indices = src.getPageIndices();
  if (indices.length === 0) throw new Error("No pages in source PDF");
  const pages = await out.copyPages(src, indices);
  for (const p of pages) out.addPage(p);
  return { bytes: await out.save(), pageCount: indices.length };
}
```

Encrypted PDFs: optional `RepairPdfOptions.password` passed to pdf-lib and pdf.js; without password, `ignoreEncryption: true` on pdf-lib when no password supplied.

### 6.5 pdf.js raster fallback (`rebuildViaPdfJs.ts`)

```typescript
for (let i = 1; i <= doc.numPages; i++) {
  onProgress?.(i, doc.numPages);
  const page = await doc.getPage(i);
  const vp = page.getViewport({ scale: 1 });
  const canvas = document.createElement("canvas");
  await renderPdfToCanvas(page, canvas, REPAIR_RENDER_SCALE);
  const pngBytes = canvasToPng(canvas);
  const img = await out.embedPng(pngBytes);
  const newPage = out.addPage([vp.width, vp.height]);
  newPage.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
}
```

Reuse `@gopdf/page-render` `renderPdfToCanvas` — same pattern as `@gopdf/redact` `rasterizeRedactedPage.ts` without redaction rects.

### 6.6 Batch + ZIP (`repairPdfBatch.ts`, `buildRepairedZip.ts`)

- Drop zone `multiple={true}`.
- `repairPdfBatch(files, options?)` — sequential repair, per-file report.
- `buildRepairedZip` via `jszip` when ≥2 files and ≥1 success.

### 6.7 Openability validation (`validatePdfOpenable.ts`)

After either strategy succeeds:

1. `loadPdfDocument(outputBytes)` via pdf.js.
2. `validated = doc.numPages > 0`.
3. If `validated === false`, throw — UI shows `errorRepair`, no download button.

Download button renders **only** when `result.report.validated === true`.

### 6.8 Public API

```typescript
scanPdfObjects(bytes) → ObjectScanResult
repairPdf(file, options?, onProgress?) → Promise<RepairPdfResult>
repairPdfBatch(files, options?, onFileProgress?, onPageProgress?) → Promise<BatchRepairResult>
buildRepairedZip(items) → Promise<Uint8Array>
```

## 7. Pipeline

```
PDF File
  └─ file.arrayBuffer() → Uint8Array
       ├─ scanPdfObjects → ObjectScanResult
       └─ try rebuildViaPdfLib
            ├─ success → outputBytes, strategy "pdf-lib-rebuild"
            └─ catch → warnings.push(...); try rebuildViaPdfJsRaster
                 ├─ success → outputBytes, strategy "pdfjs-raster-rebuild"
                 └─ catch → strategy "failed", throw
       └─ validatePdfOpenable(outputBytes)
       └─ RepairPdfResult { bytes, report }
```

## 8. Web UI

Route: `/[locale]/tools/repair`

### 8.1 Flow

1. **Drop PDF(s)** — single or multiple.
2. **Optional password** — for encrypted corrupted inputs.
3. **Repair action** — single or batch.
4. **Progress** — page progress (Strategy B) or file progress (batch).
5. **Recovery report** — per file; strategy includes `xref-surgery-rebuild`.
6. **Download** — single PDF or per-file + **ZIP** for batch.

### 8.2 Components

| File | Role |
|---|---|
| `page.tsx` | ToolShell, drop zone, repair run, report, download |

No canvas component in v1 — unlike redact, user does not interact with page content.

### 8.3 UX copy constraints

- Explain repair may **rasterize pages** when structure is severely damaged (Strategy B).
- Clarify original file is not modified; output is a new download.
- Do not promise recovery of encrypted PDFs without password.

## 9. Registration & i18n

| Step | Location |
|---|---|
| Slug registry | `apps/web/lib/toolSlugRegistry.json` → `"repair": "repair"` |
| Header | `optimize` group (with compress, merge, split) |
| Home grid | `HOME_TOOL_SLUGS` + `Wrench` icon (lucide-react) |
| Smoke e2e | `e2e/tests/smoke.spec.ts` |
| next.config | `transpilePackages` → `@gopdf/repair` |
| web package.json | `"@gopdf/repair": "workspace:*"` |

**Message keys** (spec `.claude/skills/i18n-sync/specs/repair.json`):

| Key | English |
|---|---|
| `Tools.repair` | Repair PDF |
| `ToolsCatalog.repair.title` | Repair PDF |
| `ToolsCatalog.repair.homeDesc` | Fix corrupted or broken PDF files |
| `ToolsCatalog.repair.pageDesc` | Recover damaged xref tables and trailers — client-side rebuild |
| `ToolPages.repair.infoBody` | Upload a PDF that fails to open or was corrupted during download. We rebuild the file structure and validate the result before download. |
| `ToolPages.repair.repairAction` | Repair PDF |
| `ToolPages.repair.repairing` | Repairing… |
| `ToolPages.repair.repairingPage` | Processing page {current} of {total}… |
| `ToolPages.repair.completeTitle` | Repair complete |
| `ToolPages.repair.downloadRepaired` | Download repaired PDF |
| `ToolPages.repair.errorRepair` | Repair failed. The file may not be a PDF or is too damaged to recover. |
| `ToolPages.repair.reportTitle` | Recovery report |
| `ToolPages.repair.strategyLabel` | Strategy |
| `ToolPages.repair.strategy_pdfLibRebuild` | Structure rebuild (vectors preserved) |
| `ToolPages.repair.strategy_xrefSurgeryRebuild` | Xref surgery + structure rebuild |
| `ToolPages.repair.passPlaceholder` | PDF password (if encrypted) |
| `ToolPages.repair.batchHint` | {count} files selected… |
| `ToolPages.repair.repairAllAction` | Repair all PDFs |
| `ToolPages.repair.downloadZip` | Download all as ZIP |
| `ToolPages.repair.batchCompleteTitle` | Batch repair complete — {success} of {total} succeeded |
| `ToolPages.repair.objectsFound` | PDF objects found |
| `ToolPages.repair.objectsWithEndobj` | Objects with endobj |
| `ToolPages.repair.orphanObjects` | Orphan objects |
| `ToolPages.repair.inputPages` | Input pages |
| `ToolPages.repair.outputPages` | Output pages |
| `ToolPages.repair.validatedYes` | Output validated — safe to open |
| `ToolPages.repair.validatedNo` | Validation failed |
| `ToolPages.repair.warningsTitle` | Warnings |

Workflow: `translate_locales.js` → all 11 locales → `pnpm check:i18n` → `@gopdf/i18n test` (RFC 0071).

## 10. Tests

| File | Coverage |
|---|---|
| `packages/repair/src/__tests__/scanPdfObjects.test.ts` | obj/endobj counts, startxref/trailer flags |
| `packages/repair/src/__tests__/rebuildViaPdfLib.test.ts` | valid mock PDF → page count preserved |
| `packages/repair/src/__tests__/rebuildViaXrefSurgery.test.ts` | corrupted startxref → surgery → pdf-lib load |
| `packages/repair/src/__tests__/repairPdfBatch.test.ts` | batch + zip |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | `repair` slug |
| `e2e/tests/repair.spec.ts` | shell renders, zh-CN, report area after mock (optional) |
| `e2e/tests/smoke.spec.ts` | `/tools/repair` loads |

Test fixtures: reuse `packages/document/src/__tests__/data/image-based-pdf-sample.pdf`; generate mock PDF via `PDFDocument.create()` for unit tests.

## 11. File tree (implementation)

```
packages/repair/
  package.json
  tsconfig.json
  vitest.config.ts
  src/
    constants.ts
    types.ts
    scanPdfObjects.ts
    rebuildViaPdfLib.ts
    rasterizePage.ts
    rebuildViaPdfJs.ts
    rebuildViaXrefSurgery.ts
    buildRepairedZip.ts
    loadPdfForRepair.ts
    repairPdf.ts
    index.ts
    __tests__/

apps/web/
  lib/tools/repair.ts
  app/[locale]/tools/repair/
    page.tsx
```

Monorepo wiring: `@gopdf/repair` in `apps/web/package.json`, `next.config.ts` `transpilePackages`, `pnpm install`.

## 12. Limitations

| Case | Behavior |
|---|---|
| Password-required encryption | optional password field; else ignoreEncryption on pdf-lib |
| Strategy B output | All pages image-only — no text select, forms lost |
| Object stream / PDF 2.0 hybrid | xref surgery best-effort; may fall back to raster |
| Non-PDF upload | All strategies fail → `errorRepair` |
| Zero-page PDF | Rejected at rebuild |
| Very large page count | Sequential raster in Strategy B — progress callback; may block UI |
| Metadata / bookmarks | Preserved in Strategy A; lost in Strategy B |
| Incremental-update corruption | Strategy A often sufficient; else Strategy B |

## 13. Success criteria

- [x] Stream scan reports object counts on every run
- [x] Strategy A: pdf-lib rebuild for loadable PDFs with fresh xref
- [x] Strategy B: pdf.js raster fallback when A and C fail
- [x] Strategy C: xref surgery + pdf-lib rebuild
- [x] Optional password for encrypted PDFs
- [x] Batch repair + ZIP download
- [x] Openability validation before download
- [x] Recovery report visible in UI
- [x] Slug registered; Header optimize group; home grid; smoke e2e
- [x] i18n all 11 locales via spec + `translate_locales.js`
- [x] `pnpm check:i18n`, `@gopdf/i18n test`, web build pass
- [x] Client-side only

## 14. Related RFCs

| RFC | Relationship |
|---|---|
| **0004** §6 | Original repair PDF mention — xref rebuild |
| **0022** | Unlock — standalone decryption; repair accepts password during rebuild |
| **0026** | Redact raster path — shared render-to-PNG pattern |
| **0043** | Flatten — different goal (forms → content stream) |
| **0071** | Tool slug registry + i18n workflow |

---

Implementation complete (single RFC — no 0076/0077/0078 spin-offs). Updated 2026-07-03.
