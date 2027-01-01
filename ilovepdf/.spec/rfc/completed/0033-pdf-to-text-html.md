# RFC 0033 - PDF to Text / RTF / HTML

- **Status**: Completed
- **Author**: Antigravity / Cursor
- **Date**: 2026-03-22
- **Updated**: 2026-07-03
- **Completed**: 2026-07-03

## 1. Objective

Extract textual content from PDF documents in the browser and export as **plain text (.txt)**, **Rich Text (.rtf)**, or **sanitized HTML (.html)**. Optional page JPEG embeds in HTML for visual reference.

**Non-goals:** DOCX (see RFC pdf-to-word); perfect layout preservation; OCR for scans (use OCR tool); server-side conversion; batch zip export v1.

## 2. Problem

| Approach | Issue |
|---|---|
| Raw `getTextContent` dump | No line order; unreadable TXT |
| Copy-paste from pdf.js viewer | Manual; no RTF/HTML |
| pdf-to-word (docx) | Heavy dependency; overkill for plain export |
| Unsanitized HTML | XSS if HTML ever re-hosted |

**Required:** line-ordered extraction per page; three formatters; escape all dynamic HTML; format dropdown + optional HTML images.

## 3. Package placement

| Layer | Path | Responsibility |
|---|---|---|
| Formatters (pure) | `@gopdf/extract` → `pdfToText/formatters.ts` | TXT/RTF/HTML strings, sanitize |
| Orchestrator | `@gopdf/extract` → `pdfToText/index.ts` | pdf.js loop, `pdfToText()` → `Blob` |
| Web re-export | `apps/web/lib/tools/pdfToText.ts` | `export * from "@gopdf/extract/pdfToText"` |
| UI | `apps/web/app/[locale]/tools/pdf-to-text/page.tsx` | Drop zone, format select, convert |

## 4. Dependencies

| Package | Role |
|---|---|
| `pdfjs-dist` / `@gopdf/page-render` | `getTextContent`, optional page render |

HTML safety: `escapeHtml()` at generation time (no DOMPurify in browser bundle — avoids pulling test-only DOM libs into Next).

## 5. Data model

```typescript
TEXT_EXPORT_FORMAT = { TXT: "txt", RTF: "rtf", HTML: "html" }
type TextExportFormat = "txt" | "rtf" | "html"

ExtractedPageText {
  pageNumber: number   // 1-based
  lines: string[]      // top-to-bottom
}

PdfToTextOptions {
  format: TextExportFormat
  includeImagesInHtml?: boolean   // HTML only
  renderScale?: number            // default 1.5 for JPEG embed
}
```

Helper exports: `pagesToPlainText`, `pagesToRtf`, `pagesToHtml`, `sanitizeHtml`, `mimeTypeForFormat`, `extensionForFormat`.

Constants:

| Name | Value | Meaning |
|---|---|---|
| Line Y tolerance | `3` pt | Same as `TEXT_RUN_LINE_Y_TOLERANCE_PT` |
| Default render scale | `1.5` | HTML page image quality |

## 6. Pipeline

```
PDF File
  └─ pdf.js load
       └─ for each page:
            ├─ getTextContent → groupItemsIntoLines (Y cluster ±3pt, sort top-down)
            ├─ push ExtractedPageText
            └─ if HTML + includeImagesInHtml: render page → canvas → JPEG data URL
       └─ switch format:
            ├─ txt  → pagesToPlainText (page headers --- Page N ---)
            ├─ rtf  → pagesToRtf (minimal {\rtf1...} with \par)
            └─ html → pagesToHtml (escapeHtml on all dynamic text)
       └─ Blob with correct MIME
```

### 6.1 TXT format

```
--- Page 1 ---
Line one
Line two

--- Page 2 ---
...
```

### 6.2 RTF format

- Font table: Arial
- Page headings bold: `{\b Page N}\par`
- Escape `\`, `{`, `}` in body text

### 6.3 HTML format

- Semantic `<section id="page-N">`, `<h2>`, `<p>` per line
- Inline responsive CSS in `<head>`
- User content passed through `escapeHtml` before assembly
- Optional `<figure><img src="data:image/jpeg;...">` per page

## 7. Web UI

Route: `/[locale]/tools/pdf-to-text`

1. Drop single PDF
2. Info callout (text PDFs vs scans)
3. Format `<select>`: TXT | RTF | HTML
4. Checkbox **Include page images in HTML** (visible when HTML selected)
5. Extract & download → progress `Page {current} of {total}`
6. DownloadButton with extension from `extensionForFormat`

Header **convert** group; home grid `AlignLeft` icon.

## 8. Registration & i18n

| Step | Location |
|---|---|
| Registry | `"pdf-to-text": "pdfToText"` |
| Spec | `.claude/skills/i18n-sync/specs/pdf-to-text.json` |
| Verify | `translate_locales.js` → 11 locales · `pnpm check:i18n` |

Message keys (English):

| Key | English |
|---|---|
| `Tools.pdfToText` | PDF to Text |
| `ToolsCatalog.pdfToText.title` | PDF to Text / RTF / HTML |
| `ToolsCatalog.pdfToText.homeDesc` | Export PDF text to TXT, RTF, or HTML |
| `ToolPages.pdfToText.format.txt` | Plain text (.txt) |
| `ToolPages.pdfToText.format.rtf` | Rich text (.rtf) |
| `ToolPages.pdfToText.format.html` | HTML (.html) |
| `ToolPages.pdfToText.includeImages` | Include page images in HTML |
| `ToolPages.pdfToText.convertAction` | Extract & download |

(Full list in spec — 17 keys.)

## 9. Tests

| File | Coverage |
|---|---|
| `packages/extract/src/__tests__/pdfToText.test.ts` | TXT separators, RTF escape, HTML escape + sanitize |
| `packages/extract/src/__tests__/rfc0032-0034.integration.test.ts` | real PDF: TXT/RTF/HTML blobs + preview; image-only PDF empty preview |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | `pdf-to-text` slug |
| `e2e/tests/pdf-to-text.spec.ts` | shell; format labels; TXT convert + preview + download; RTF/HTML extensions; image-only error; zh-CN |
| `e2e/tests/smoke.spec.ts` | route 200 |

## 10. File tree

```
packages/extract/src/pdfToText/
  formatters.ts
  index.ts
packages/extract/src/__tests__/pdfToText.test.ts

apps/web/
  lib/tools/pdfToText.ts
  app/[locale]/tools/pdf-to-text/page.tsx

.claude/skills/i18n-sync/specs/pdf-to-text.json
e2e/tests/pdf-to-text.spec.ts
```

## 11. Limitations

| Case | Behavior |
|---|---|
| Scanned PDF | Empty or garbage lines — user directed to OCR |
| Complex layout | Lines merged by Y only; columns may interleave |
| RTF styling | Minimal — no per-run bold/italic from PDF |
| HTML fidelity | Structure only; not pixel-perfect |
| Exact text match | Spacing may differ from visual PDF |

## 12. Success criteria

- [x] TXT / RTF / HTML export with format dropdown
- [x] HTML export escapes dynamic text via `escapeHtml`
- [x] Optional page images in HTML
- [x] Per-page progress callback
- [x] Registry, Header convert, home grid, smoke e2e
- [x] i18n 11 locales
- [x] `pnpm check:i18n`, `@gopdf/extract test`
- [x] Client-side only

## 13. Related RFCs

| RFC | Relationship |
|---|---|
| **OCR** | Fallback for image-only PDFs |
| **pdf-to-word** | Rich structured export |
| **0032** | Shared text line grouping idea |
| **0071** | i18n registry workflow |
