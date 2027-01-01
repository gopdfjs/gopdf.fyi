# RFC 0026 - Redact PDF

- **Status**: Implemented
- **Author**: Antigravity / Cursor
- **Date**: 2026-03-22
- **Updated**: 2026-07-03
- **Completed**: 2026-07-03

## 1. Objective

Permanently remove sensitive content from PDF documents in the browser. Users draw redaction boxes or auto-detect patterns (SSN, credit card, email); output PDF must not expose redacted text via copy/search or stream inspection in standard tools.

**Non-goals for this RFC:** full-document flatten (RFC 0043), edit-tool whiteout overlays (RFC 0061), server-side redaction, redaction audit logs.

## 2. Problem

| Approach | Issue |
|---|---|
| Edit PDF `drawRectangle` black box | Text remains in content stream — copy/paste and extraction still work |
| `pdf-lib` overlay only | Same — cosmetic, not compliance-grade |
| Full PDF flatten (300 DPI all pages) | Secure but destroys vectors/forms everywhere — overkill when only regions need redaction |

**Required:** irreversible removal of sensitive pixels **and** underlying text for affected regions, client-side only.

## 3. Package placement

Same lib pattern as RFC 0024 / 0025 / 0071:

| Layer | Path | Responsibility |
|---|---|---|
| Pure logic | `@gopdf/redact` | Pattern scan, coordinate math, page rasterize + rebuild |
| Thin re-export | `apps/web/lib/tools/redact.ts` | `export * from "@gopdf/redact"` + `loadPdfFromFile` from page-render |
| Tailwind UI | `apps/web/app/[locale]/tools/redact/` | Drop zone, page canvas, region list, apply |

**Why new package `@gopdf/redact`:** crosses `pdfjs-dist` (text + render), `pdf-lib` (rebuild), and security-specific raster logic — heavier than `@gopdf/document` watermark/crop and different from `@gopdf/annotate` (non-destructive overlays).

**Why not `@gopdf/document`:** redact is not a single pdf-lib primitive; raster flatten is mandatory for security.

## 4. Dependencies

| Package | Role |
|---|---|
| `pdfjs-dist` | `getTextContent` for pattern boxes; `page.render` for raster |
| `@gopdf/page-render` | `loadPdfFromFile`, `renderPdfToCanvas`, worker facade |
| `pdf-lib` | `copyPages` (untouched pages), `embedPng`, new page assembly |
| `@gopdf/browser-files` | (transitive) File → bytes |

## 5. Data model

All region coordinates in **PDF point space** (origin bottom-left, y increases upward).

```typescript
RedactRegion   { pageIndex, x, y, width, height }
RedactPatternKey = "ssn" | "creditCard" | "email"
RedactPdfOptions { scrubMetadata?: boolean }
ViewportRect   { left, top, width, height }  // canvas pixels, top-left origin
```

**Region semantics:** `(x, y)` is bottom-left corner of rectangle; `width` / `height` extend right and up.

### 5.1 Built-in patterns

| Key | Regex (global) | Notes |
|---|---|---|
| `ssn` | `\b\d{3}-\d{2}-\d{4}\b` | US SSN with dashes |
| `creditCard` | `\b(?:\d{4}[-\s]?){3}\d{4}\b` | 16-digit groups |
| `email` | `\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b` | Common email |

Constants:

| Name | Value | Meaning |
|---|---|---|
| `REDACT_RENDER_SCALE` | `2` | Page raster DPI factor for redacted pages |
| `PATTERN_MATCH_PADDING_PT` | `2` | Extra box padding around auto-detected text |

## 6. Security model (core design)

### 6.1 Per-page strategy

```
for each pageIndex in document:
  if no RedactRegion on this page:
    copyPages(source)           → vector/text preserved
  else:
    pdfjs render page → canvas
    fill black rects for all regions on page (canvas coords)
    canvas → PNG → pdf-lib embedPng → single-image page
    (original text operators discarded)
```

**Why full-page raster when any redaction exists on that page:** partial stream surgery in pdf-lib is unreliable across producer versions; burning the full page guarantees no hidden text under adjacent content. Trade-off: redacted pages become image-only (no selectable text anywhere on that page).

### 6.2 Metadata scrub (optional)

When `scrubMetadata: true`, clear on output doc before save:

- `Title`, `Author`, `Subject`, `Keywords`, `Creator`, `Producer`

Does not rewrite XMP streams in v1 — follow-up if needed.

### 6.3 Threat model (explicit limits)

| Threat | v1 mitigation |
|---|---|
| Copy redacted text | Rasterized page removes text layer |
| pdf.js text extraction | Same |
| Hidden OCR layer under visual | Pattern scan only hits `getTextContent` items; **scanned PDFs without text layer are not auto-found** — user must draw boxes manually |
| Incremental save / undo history | New file produced; original untouched in memory until user downloads |
| Side-channel server leak | Client-only; no upload |

## 7. Pipeline

```
PDF File
  └─ loadPdfDocument (pdfjs) + PDFDocument.load (pdf-lib)
       ├─ (optional) findPatternRegions(doc, patternKeys) → RedactRegion[]
       └─ redactPdf(file, regions, options, onProgress?)
            └─ for each page:
                 ├─ no regions → copyPages
                 └─ has regions → rasterizePageWithRedactions → embedPng page
            └─ optional scrubMetadata
            └─ save → Uint8Array
```

### 7.1 Pattern scan (`findPatternRegions.ts`)

1. Per page: `getTextContent` → per-character boxes (x, y, width, height from transform matrix)
2. Join chars → page string
3. Run selected pattern regexes; map match `[start, end)` to char boxes
4. Union boxes + `PATTERN_MATCH_PADDING_PT` → one `RedactRegion` per match

### 7.2 Coordinate helpers (`pdfCoords.ts`)

- `viewportRectToPdfRegion(pageIndex, rect, viewport)` — uses `viewport.convertToPdfPoint` for drag-draw
- `pdfRegionToCanvasRect(region, viewport)` — ghost preview overlay

### 7.3 Rasterize (`rasterizeRedactedPage.ts`)

```typescript
renderPdfToCanvas(page, canvas, REDACT_RENDER_SCALE)
for each region on page:
  canvas.fillRect(
    region.x * scale,
    (pageHeightPt - region.y - region.height) * scale,
    region.width * scale,
    region.height * scale,
    #000000
  )
canvas.toBlob("image/png") → pngBytes
```

### 7.4 Public API

```typescript
redactPdf(file, regions, options?, onProgress?) → Promise<Uint8Array>
findPatternRegions(doc, patternKeys) → Promise<RedactRegion[]>
viewportRectToPdfRegion(...) → RedactRegion
pdfRegionToCanvasRect(...) → ViewportRect
REDACT_PATTERNS / matchAllPatterns
```

## 8. Web UI

Route: `/[locale]/tools/redact`

### 8.1 Flow

1. **Drop PDF** → load page count
2. **Page navigator** — prev/next; one page visible at a time
3. **Canvas** — dual layer: base pdf.js render + overlay for interaction
   - Drag rectangle → append `RedactRegion` (preview mode shows semi-transparent black + red stroke)
4. **Pattern panel** — checkboxes SSN / credit card / email → **Find patterns** merges new regions
5. **Region list** — page number + remove per region
6. **Options** — preview toggle; scrub metadata checkbox
7. **Apply redaction** — progress `{current}/{total}` pages → download `redacted.pdf` + history entry

### 8.2 Components

| File | Role |
|---|---|
| `page.tsx` | ToolShell, state, pattern scan, apply, download |
| `RedactPageCanvas.tsx` | pdf.js base canvas + overlay pointer events |

### 8.3 UX copy constraints

- Warn that redaction is **irreversible** in output file
- Clarify: pages with redactions become image-only (no text select on whole page)

## 9. Registration & i18n

| Step | Location |
|---|---|
| Slug registry | `apps/web/lib/toolSlugRegistry.json` → `"redact": "redact"` |
| Header | `security` group (with protect, unlock) |
| Home grid | `HOME_TOOL_SLUGS` + `Eraser` icon |
| Smoke e2e | `e2e/tests/smoke.spec.ts` |

**Message keys** (spec `.claude/skills/i18n-sync/specs/redact.json`):

| Key | English |
|---|---|
| `Tools.redact` | Redact PDF |
| `ToolsCatalog.redact.title` | Redact PDF |
| `ToolsCatalog.redact.homeDesc` | Permanently remove sensitive content |
| `ToolsCatalog.redact.pageDesc` | Draw redaction boxes or find SSN, cards, and emails — client-side secure flatten |
| `ToolPages.redact.infoBody` | Drag boxes over sensitive areas. Affected pages are rasterized so text cannot be recovered. |
| `ToolPages.redact.drawHint` | Click and drag on the page to add a redaction area |
| `ToolPages.redact.previewLabel` | Preview redaction (ghost overlay) |
| `ToolPages.redact.patternLabel` | Auto-detect patterns |
| `ToolPages.redact.pattern_ssn` | Social Security numbers |
| `ToolPages.redact.pattern_creditCard` | Credit card numbers |
| `ToolPages.redact.pattern_email` | Email addresses |
| `ToolPages.redact.findPatternsAction` | Find on all pages |
| `ToolPages.redact.pageLabel` | Page {current} of {total} |
| `ToolPages.redact.regionsCount` | {count} redaction area(s) |
| `ToolPages.redact.regionItem` | Page {page} |
| `ToolPages.redact.removeRegion` | Remove |
| `ToolPages.redact.removeFile` | Remove file |
| `ToolPages.redact.scrubMetadataLabel` | Clear document metadata |
| `ToolPages.redact.scrubMetadataHint` | Removes title, author, subject, and keywords from the output |
| `ToolPages.redact.applyAction` | Apply redaction |
| `ToolPages.redact.applying` | Applying redaction… |
| `ToolPages.redact.applyingPage` | Processing page {current} of {total}… |
| `ToolPages.redact.completeTitle` | Redaction complete |
| `ToolPages.redact.downloadRedacted` | Download redacted PDF |
| `ToolPages.redact.errorApply` | Redaction failed. The PDF may be encrypted or unreadable. |
| `ToolPages.redact.errorScan` | Pattern scan failed. |

Workflow: `translate_locales.js` → all 11 locales → `pnpm check:i18n` → `@gopdf/i18n test` (RFC 0071).

## 10. Tests

| File | Coverage |
|---|---|
| `packages/redact/src/__tests__/patterns.test.ts` | SSN, card, email regex hits |
| `packages/redact/src/__tests__/groupRegions.test.ts` | groupRegionsByPage |
| `packages/redact/src/__tests__/pdfCoords.test.ts` | viewport ↔ PDF round-trip (viewport mock) |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | `redact` slug |
| `e2e/tests/redact.spec.ts` | shell, zh-CN, pattern UI visible |
| `e2e/tests/smoke.spec.ts` | `/tools/redact` loads |

Optional follow-up: e2e with fixture PDF + `pdf-lib`/pdfjs verify no text in redacted bbox.

## 11. File tree (implementation)

```
packages/redact/
  package.json
  tsconfig.json
  src/
    types.ts
    constants.ts
    patterns.ts
    pdfCoords.ts
    findPatternRegions.ts
    groupRegions.ts
    rasterizeRedactedPage.ts
    applyRedact.ts
    index.ts
    __tests__/

apps/web/
  lib/tools/redact.ts
  app/[locale]/tools/redact/
    page.tsx
    RedactPageCanvas.tsx
```

Monorepo wiring: `@gopdf/redact` in `apps/web/package.json`, `next.config.ts` `transpilePackages`, `pnpm install`.

## 12. Limitations

| Case | Behavior |
|---|---|
| Scanned / image-only PDF | No text for pattern scan; manual boxes only; raster redact still works visually |
| Redacted page | Entire page becomes bitmap — text selection lost for whole page, not just box |
| Vector graphics on redacted page | Rasterized into image — expected |
| Password-protected PDF | Load fails → `errorApply` |
| Very large page count | Sequential raster — may block UI; progress callback shown |
| RTL / vertical text patterns | Untested; manual redact still works |
| XMP/metadata beyond standard Info dict | Not scrubbed in v1 |

## 13. Success criteria

- [x] Area redact — drag rectangle on any page
- [x] Pattern redact — SSN, credit card, email find across document
- [x] Ghost preview before apply
- [x] Redacted pages: raster rebuild removes text stream (full-page raster per §6)
- [x] Unredacted pages: copied verbatim (vector preserved)
- [x] Optional metadata scrub
- [x] Slug registered; Header security group; home grid; smoke e2e
- [x] i18n all 11 locales via spec + `translate_locales.js`
- [x] `pnpm check:i18n`, `@gopdf/i18n test`, web build pass
- [x] Client-side only

## 14. Related RFCs

| RFC | Relationship |
|---|---|
| **0003** §9 | Original redact/whiteout strategy — flatten for security |
| **0043** | Full-document flatten — out of scope here |
| **0061** | Edit engine whiteout — cosmetic overlay; not compliance redact |
| **0071** | Tool slug registry + i18n workflow |

## 15. Follow-up RFCs (out of scope for 0026)

| RFC | Topic |
|---|---|
| [0072](./0072-redact-ocr-scanned-pdf.md) | OCR-assisted pattern redact on scanned PDFs |
| [0073](./0073-redact-partial-page-stream.md) | Partial-page redaction preserving outside text |
| [0074](./0074-redact-custom-patterns.md) | User-defined regex / custom pattern search |
| [0075](./0075-redact-appearance.md) | Redaction fill color, border, label |

---

Implementation complete. Moved to `completed/` on 2026-07-03.
