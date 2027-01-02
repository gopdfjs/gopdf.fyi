# RFC 0044 - Edit PDF Metadata

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Summary

Add a browser-only PDF tool that edits the standard Info dictionary fields Title, Author, Subject, and Keywords. Users can inspect existing values, replace or clear them, and download a new PDF. The first release handles one PDF at a time; bulk editing is excluded because the app has no common multi-file processing contract for this tool.

## Problem

PDF metadata is often missing or incorrect, while the current app provides no focused interface for correcting it. Users need a local workflow that updates document properties without manually editing PDF internals.

## Goals

- Read, edit, and clear the four standard descriptive fields.
- Keep document bytes on the client and make a downloadable rewritten PDF.
- Provide a localized, accessible form consistent with existing tools.

## 1. Objective

Let a user correct or remove descriptive metadata embedded in a PDF without changing page content. The output must retain its pages and remain readable by standard PDF viewers.

## 2. Package placement

| Layer | Path | Responsibility |
|---|---|---|
| PDF operation | `apps/web/lib/tools/metadata.ts` | Load bytes, read and write standard Info fields, serialize output |
| Interactive UI | `apps/web/app/[locale]/tools/metadata/page.tsx` | File selection, editable form, processing and download |
| Tool discovery | `apps/web/lib/toolSlugRegistry.json` and existing tool navigation | Register the `metadata` slug and expose the tool |
| Translations | `apps/web/messages/*.json` | Localized labels, descriptions, validation and completion state |

Use the app's existing `pdf-lib` dependency through a narrow helper because the published `@gopdfjs/engine` facade does not expose metadata editing. Do not add a package dependency or import private engine plugins. `pdf-lib` resolves to 1.17.1, MIT licensed.

## 3. Data model

```ts
type PdfMetadata = {
  title: string;
  author: string;
  subject: string;
  keywords: string[];
};
type MetadataUpdate = PdfMetadata;
```

Read missing PDF values as empty strings/lists. Keywords are displayed as a comma-separated editable string and split on commas, trimming whitespace and dropping empty entries. Preserve Unicode strings. This version edits only the four standard fields and does not promise preservation or editing of custom Info keys or XMP metadata.

## 4. Processing pipeline

1. The user selects one local PDF and the client reads it as bytes.
2. Load those bytes with `PDFDocument.load` and retrieve the current values with `getTitle`, `getAuthor`, `getSubject`, and `getKeywords`.
3. Populate the form; the user may replace or clear any value.
4. On save, call the corresponding `set*` methods, with empty values represented by empty strings and keywords passed as a string array.
5. Serialize to `Uint8Array`, create a PDF download, and report success only after serialization completes.

All processing stays in the browser. Do not upload document bytes or metadata.

## 5. User interface

- Follow the existing tool page layout, file selection, processing state, error handling, and download conventions.
- Show the four fields after a PDF is selected and prefill values read from the document.
- Provide a single save/download action. Disable it while processing and when no file is selected.
- Reject non-PDF input through the established file validation path and show a localized error for malformed or unreadable PDFs.
- The downloaded name uses the input basename with `-metadata` appended before `.pdf`.
- Do not expose custom keys, XMP editing, date controls, or bulk actions in this release.

## 6. Internationalization

Add translated `Tools`, `ToolsCatalog`, and `ToolPages.metadata` entries in all 11 supported locale files: `en-US`, `en-GB`, `en-CA`, `zh-CN`, `zh-TW`, `ja`, `ko`, `fr`, `de`, `es`, and `ru`. Tool page keys: `title`, `description`, `selectFile`, `titleLabel`, `authorLabel`, `subjectLabel`, `keywordsLabel`, `keywordsPlaceholder`, `save`, `processing`, `success`, `invalidPdf`, `processError`, `download`, and `rewriteNotice`.

Register the slug-to-message mapping in `toolSlugRegistry.json` and use the repository translation workflow so locale parity and translations stay in sync.

## 7. Accessibility and privacy

- Associate each visible label with its input and keep controls keyboard-operable.
- Announce processing through the button label and completion through a `role=status` live region.
- Keep file bytes in browser memory only; do not send files or metadata to a server.

## 8. Failure behavior

If loading, metadata access, or serialization fails, keep the form available, show a localized error even when loading fails before the form can be rendered, and do not offer a partial output. Do not mutate the source `File`.

## 9. Compatibility

The tool rewrites the PDF through pdf-lib. It preserves page content for supported documents but does not guarantee preservation of unsupported document features such as signatures, advanced forms, or vendor-specific metadata. The UI states that saving creates a rewritten copy and that digital signatures may no longer be valid.

## 10. Verification plan

- Unit test metadata extraction and writing for all four fields, including empty values, multiple keywords, and Unicode.
- Verify the resulting bytes can be reopened and metadata getters return the saved values.
- Verify the UI pre-populates fields, edits values, downloads output, and displays malformed-PDF errors.
- Include the tool route in the all-tool smoke e2e suite.
- Run the app's relevant unit tests, `pnpm check:i18n`, `pnpm --filter @gopdf/i18n test`, and `pnpm --filter @gopdf/web build`.

## 11. Success criteria

- Users can select one PDF and edit or clear Title, Author, Subject, and Keywords.
- Saved metadata is visible through standard PDF metadata readers and viewers.
- Unicode metadata round-trips through save and reload.
- Page content is retained in the rewritten output.
- The output is downloaded locally and PDF bytes are never sent over the network.
- The tool is available in all supported locales with registry parity.
- Errors leave the source unchanged and do not produce a partial download.

## Acceptance

All success criteria above are required for completion.
