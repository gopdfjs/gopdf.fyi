# RFC 0034 - PDF to EPUB

- **Status**: Completed
- **Author**: Antigravity / Cursor
- **Date**: 2026-03-22
- **Updated**: 2026-07-03
- **Completed**: 2026-07-03

## 1. Objective

Convert PDF documents into a **reflowable EPUB 3** ebook in the browser: one chapter per PDF page (default), metadata (title/author), optional cover JPEG, navigation TOC, reader CSS presets (Kindle/Kobo/iPad).

**Non-goals:** MOBI/AZW (requires Kindlegen — no client-side ship); ePubCheck CI gate in repo; pixel-perfect layout; embedded PDF pages as fixed-layout XHTML; server-side conversion.

## 2. Problem

| Approach | Issue |
|---|---|
| `epub-gen` (Node) | Not browser-safe; pulls Node fs/stream |
| pdf-to-word → manual EPUB | Two-step UX |
| Fixed-layout EPUB | Needs page images; poor reflow on phones |
| MOBI in browser | No reliable OSS encoder |

**Required:** client-side JSZip EPUB 3 bundle; text flow from `getTextContent`; user metadata; TOC from PDF outline or page list.

## 3. Package placement

| Layer | Path | Responsibility |
|---|---|---|
| EPUB builders (pure) | `@gopdf/extract` → `pdfToEpub/buildEpub.ts` | OPF, nav.xhtml, chapter XHTML, CSS |
| Orchestrator | `@gopdf/extract` → `pdfToEpub/index.ts` | pdf.js extract + JSZip pack |
| Web re-export | `apps/web/lib/tools/pdfToEpub.ts` | Thin export |
| UI | `apps/web/app/[locale]/tools/pdf-to-epub/page.tsx` | Metadata form, preset, cover upload |

## 4. Dependencies

| Package | Role |
|---|---|
| `pdfjs-dist` / `@gopdf/page-render` | Text + `getOutline()` |
| `jszip` | EPUB zip (`mimetype` stored uncompressed) |

**Not used:** `epub-gen` (replaced by hand-built OPF + JSZip).

## 5. Data model

```typescript
EPUB_DEVICE_PRESET = { GENERIC, KINDLE, KOBO, IPAD }

EpubMetadata {
  title: string
  author: string
  language?: string   // default "en"
}

EpubChapter {
  id: string          // "chapter-1"
  title: string       // "Page 1" or outline title
  paragraphs: string[]
}

EpubOutlineEntry { title, chapterId }

PdfToEpubOptions {
  metadata: EpubMetadata
  devicePreset?: EpubDevicePreset
  coverImage?: Uint8Array   // JPEG bytes
}
```

Public test helper: `packEpubFromChapters(metadata, chapters, opts?) → Blob`.

## 6. Pipeline

```
PDF File
  └─ pdf.js load
       └─ for each page:
            └─ getTextContent → groupItemsIntoParagraphs → EpubChapter
       └─ getOutline() → EpubOutlineEntry[] (fallback: one entry per page)
       └─ JSZip:
            ├─ mimetype (STORE, no compression)
            ├─ META-INF/container.xml
            └─ OEBPS/
                 ├─ content.opf (manifest + spine)
                 ├─ nav.xhtml (EPUB 3 nav)
                 ├─ styles/main.css (device preset)
                 ├─ text/chapter-N.xhtml
                 └─ images/cover.jpg (optional)
       └─ generateAsync → Blob application/epub+zip
```

### 6.1 EPUB structure

| File | Purpose |
|---|---|
| `mimetype` | Literal `application/epub+zip` |
| `META-INF/container.xml` | Points to `OEBPS/content.opf` |
| `OEBPS/content.opf` | EPUB 3 package, dc:title/creator, manifest, spine |
| `OEBPS/nav.xhtml` | `<nav epub:type="toc">` ordered list |
| `OEBPS/text/chapter-N.xhtml` | XHTML 1.1 + linked CSS |
| `OEBPS/styles/main.css` | Preset typography |

### 6.2 Device presets (CSS)

| Preset | Font stack | Notes |
|---|---|---|
| `generic` | serif 1em | Default |
| `kindle` | Georgia | Slightly larger line-height |
| `kobo` | Palatino | Medium margins |
| `ipad` | `-apple-system` | Largest body size |

### 6.3 TOC logic

1. If `pdf.getOutline()` returns items → use titles, map to `chapter-1..N` (truncated to page count)
2. Else → `Page 1`, `Page 2`, … per chapter

## 7. Web UI

Route: `/[locale]/tools/pdf-to-epub`

1. Drop PDF → auto-fill title from filename
2. Required: **Book title**, **Author**
3. Reader preset select
4. Optional cover image (JPEG/PNG → bytes)
5. Convert to EPUB → progress per page
6. Download `{title}.epub`

Header **convert** group; home grid `BookOpen` icon.

## 8. Registration & i18n

| Step | Location |
|---|---|
| Registry | `"pdf-to-epub": "pdfToEpub"` |
| Spec | `.claude/skills/i18n-sync/specs/pdf-to-epub.json` |
| Verify | `translate_locales.js` → 11 locales · `pnpm check:i18n` |

Message keys (English):

| Key | English |
|---|---|
| `Tools.pdfToEpub` | PDF to EPUB |
| `ToolsCatalog.pdfToEpub.title` | PDF to EPUB |
| `ToolsCatalog.pdfToEpub.homeDesc` | Convert PDF pages into a reflowable EPUB ebook |
| `ToolPages.pdfToEpub.titleLabel` | Book title |
| `ToolPages.pdfToEpub.authorLabel` | Author |
| `ToolPages.pdfToEpub.preset.kindle` | Kindle |
| `ToolPages.pdfToEpub.convertAction` | Convert to EPUB |

(Full list in spec — 18 keys.)

## 9. Tests

| File | Coverage |
|---|---|
| `packages/extract/src/__tests__/pdfToEpub.test.ts` | XML escape, OPF/nav, `packEpubFromChapters` blob + zip paths |
| `packages/extract/src/__tests__/rfc0032-0034.integration.test.ts` | real PDF → epub zip; mimetype / container / OPF metadata |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | `pdf-to-epub` slug |
| `e2e/tests/pdf-to-epub.spec.ts` | shell; metadata form + convert + download `.epub`; zh-CN |
| `e2e/tests/smoke.spec.ts` | route 200 |

## 10. File tree

```
packages/extract/src/pdfToEpub/
  buildEpub.ts
  index.ts
packages/extract/src/__tests__/pdfToEpub.test.ts

apps/web/
  lib/tools/pdfToEpub.ts
  app/[locale]/tools/pdf-to-epub/page.tsx

.claude/skills/i18n-sync/specs/pdf-to-epub.json
e2e/tests/pdf-to-epub.spec.ts
```

## 11. Limitations

| Case | Behavior |
|---|---|
| MOBI | Not shipped — EPUB only |
| ePubCheck | Not run in CI; manual validation recommended |
| Scanned PDF | Empty chapters (placeholder space paragraph) |
| Multi-column PDF | Paragraph order by Y-cluster only |
| Cover PNG | Stored as `cover.jpg` path — PNG bytes may mislabel |
| Fixed layout | Not supported — text reflow only |
| Outline depth | Flattened to page-aligned list |

## 12. Success criteria

- [x] EPUB 3 zip with mimetype, container, OPF, nav, chapters, CSS
- [x] Metadata title/author + optional cover
- [x] Device presets (generic/kindle/kobo/ipad)
- [x] TOC from outline or page fallback
- [x] Registry, Header convert, home grid, smoke e2e
- [x] i18n 11 locales
- [x] `pnpm check:i18n`, `@gopdf/extract test`
- [x] Client-side only

## 13. Related RFCs

| RFC | Relationship |
|---|---|
| **0033** | Shared text extraction grouping |
| **0032** | Edit vs convert text |
| **0071** | i18n registry workflow |
