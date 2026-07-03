# RFC 0028 - Grayscale PDF

- **Status**: Implemented
- **Author**: Antigravity / Cursor
- **Date**: 2026-03-22
- **Updated**: 2026-07-03
- **Completed**: 2026-07-03

## 1. Objective

Convert color PDF pages to grayscale in the browser for cheaper printing and smaller files on image-heavy documents. User picks **Grayscale** (natural luminance) or **Black & White** (high-contrast). Optional side-by-side preview of page 1 before download.

**Non-goals:** server-side conversion; per-image XObject surgery without page raster (future WASM path in RFC 0057); batch multi-file in v1.

## 2. Problem

| Approach | Issue |
|---|---|
| pdf-lib color operators only | Does not gray embedded photos; misses shadings/patterns |
| Image XObject loop only (compress-style) | Vectors and text stay color |
| Full WASM pixel pipeline (RFC 0057) | Not shipped yet — cannot block 0028 |
| CSS print grayscale | Browser print only; no new PDF file |

**Required:** client-side PDF output where every page renders gray; mode toggle; preview; progress; validated download.

## 3. Package placement

| Layer | Path | Responsibility |
|---|---|---|
| Pure logic | `@gopdf/grayscale` | pdf.js render + canvas filter + pdf-lib JPEG pages |
| Thin re-export | `apps/web/lib/tools/grayscale.ts` | `export * from "@gopdf/grayscale"` |
| UI | `apps/web/app/[locale]/tools/grayscale/` | Drop zone, mode, preview, progress, savings |

**Why `@gopdf/grayscale`:** render/filter/rebuild pipeline shared with repair/redact pattern; not a single pdf-lib primitive in `@gopdf/document`.

## 4. Dependencies

| Package | Role |
|---|---|
| `pdfjs-dist` | Page render |
| `@gopdf/page-render` | `renderPdfToCanvas`, worker facade |
| `pdf-lib` | Assemble JPEG pages into output PDF |
| `@gopdf/browser-files` | File → bytes (transitive) |

**Not in §13:** `@pdf/pdf-wasm` (RFC 0057 proposed, not built).

## 5. Data model

```typescript
GrayscaleMode = "grayscale" | "bw"

GrayscalePdfOptions {
  mode: GrayscaleMode
  renderScale?: number   // default 2
  jpegQuality?: number   // default 0.85
}

GrayscalePdfResult {
  bytes: Uint8Array
  inputPages: number
  outputPages: number
  inputBytes: number
  outputBytes: number
}

PreviewPair { colorDataUrl: string; grayDataUrl: string }
```

Constants:

| Name | Value | Meaning |
|---|---|---|
| `GRAYSCALE_RENDER_SCALE` | `2` | pdf.js render scale |
| `GRAYSCALE_JPEG_QUALITY` | `0.85` | Output JPEG quality |
| `FILTER_GRAYSCALE` | `grayscale(100%)` | Natural gray |
| `FILTER_BW` | `grayscale(100%) contrast(200%) brightness(110%)` | High-contrast B&W |

## 6. Pipeline

```
PDF File
  └─ pdf.js load
       └─ for each page:
            ├─ render to canvas (color) — preview only on page 1
            ├─ render to canvas with ctx.filter = mode filter
            └─ canvas → JPEG → pdf-lib embedJpg → page sized to viewport (pt)
       └─ save → GrayscalePdfResult
```

**Trade-off:** output pages are JPEG images (like repair Strategy B). Vectors/forms become pixels — acceptable for print-gray use case. File size drops on photo-heavy PDFs; text-only vector PDFs may grow (§12).

### 6.1 `rasterizeGrayscalePage.ts`

- `getViewport({ scale: 1 })` for width/height in pt
- Set `ctx.filter` before `page.render`
- `toBlob("image/jpeg", quality)`

### 6.2 `grayscalePdf.ts`

Public API:

```typescript
grayscalePdf(file, options, onProgress?) → Promise<GrayscalePdfResult>
renderPreviewPair(file, options, pageNumber = 1) → Promise<PreviewPair>
```

### 6.3 Preview (web)

After upload, auto-generate `PreviewPair` for page 1 (color vs filtered). User switches mode → regenerate preview.

## 7. Web UI

Route: `/[locale]/tools/grayscale`

1. Drop single PDF
2. Mode radio: Grayscale | Black & White
3. Preview row: color thumb | gray thumb (page 1)
4. Convert → progress `Page {current} of {total}`
5. Savings line: original KB → output KB (%)
6. Download `grayscale.pdf`

Header **optimize** group; home `Palette` icon (lucide-react 0.577 has no `CircleHalf`).

## 8. Registration & i18n

| Step | Location |
|---|---|
| Registry | `"grayscale": "grayscale"` in `toolSlugRegistry.json` |
| Spec | `.claude/skills/i18n-sync/specs/grayscale.json` |
| Verify | `translate_locales.js` → 11 locales · `pnpm check:i18n` |

Message keys (English):

| Key | English |
|---|---|
| `Tools.grayscale` | Grayscale PDF |
| `ToolsCatalog.grayscale.title` | Grayscale PDF |
| `ToolsCatalog.grayscale.homeDesc` | Convert PDF to grayscale for printing |
| `ToolsCatalog.grayscale.pageDesc` | Turn color pages into gray or high-contrast black & white — client-side |
| `ToolPages.grayscale.infoBody` | Upload a PDF to convert every page to grayscale. Preview page 1, then download a print-friendly file. |
| `ToolPages.grayscale.modeLabel` | Conversion mode |
| `ToolPages.grayscale.modeGrayscale` | Grayscale (shades of gray) |
| `ToolPages.grayscale.modeBw` | Black & White (high contrast) |
| `ToolPages.grayscale.previewLabel` | Preview (page 1) |
| `ToolPages.grayscale.previewColor` | Original |
| `ToolPages.grayscale.previewGray` | Converted |
| `ToolPages.grayscale.convertAction` | Convert to grayscale |
| `ToolPages.grayscale.converting` | Converting… |
| `ToolPages.grayscale.convertingPage` | Processing page {current} of {total}… |
| `ToolPages.grayscale.completeTitle` | Conversion complete |
| `ToolPages.grayscale.downloadGrayscale` | Download grayscale PDF |
| `ToolPages.grayscale.errorConvert` | Conversion failed. The PDF may be encrypted or unreadable. |
| `ToolPages.grayscale.savingsLabel` | Size: {before} KB → {after} KB ({percent}% change) |

## 9. Tests

| File | Coverage |
|---|---|
| `packages/grayscale/src/__tests__/canvasFilter.test.ts` | mode → filter string |
| `packages/grayscale/src/__tests__/grayscalePdf.test.ts` | mock PDF → page count preserved, output smaller/larger allowed |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | `grayscale` slug |
| `e2e/tests/grayscale.spec.ts` | shell, zh-CN, mode toggle visible |
| `e2e/tests/smoke.spec.ts` | `/tools/grayscale` |

## 10. File tree

```
packages/grayscale/
  package.json, tsconfig.json, vitest.config.ts
  src/
    constants.ts, types.ts
    canvasFilter.ts
    rasterizeGrayscalePage.ts
    renderPreviewPair.ts
    grayscalePdf.ts
    index.ts
    __tests__/

apps/web/
  lib/tools/grayscale.ts
  app/[locale]/tools/grayscale/page.tsx
```

## 11. Limitations

| Case | Behavior |
|---|---|
| Output | Image-only pages (no selectable text) |
| Text-heavy vector PDF | Output may be larger than input |
| Encrypted PDF | Fails unless user unlocks first (RFC 0022) |
| Photo-heavy PDF | Usually smaller + gray |
| RFC 0057 WASM | Future faster path; not required for §13 |

## 12. Success criteria

- [x] Grayscale + B&W modes via canvas filters
- [x] Page 1 before/after preview
- [x] Full document converted; page count preserved
- [x] Progress callback; size before/after shown
- [x] Slug, Header optimize, home, smoke e2e
- [x] i18n 11 locales via spec + translate_locales.js
- [x] `pnpm check:i18n`, `@gopdf/i18n test`, web build pass
- [x] Client-side only

## 13. Related RFCs

| RFC | Relationship |
|---|---|
| **0008** | Compress — image rewrite pattern reference |
| **0027** | Repair — page raster + pdf-lib rebuild pattern |
| **0057** | Proposed WASM acceleration (not a §13 dependency) |
| **0071** | Tool slug + i18n workflow |
