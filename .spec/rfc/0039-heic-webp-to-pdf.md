# RFC 0039 - HEIC/WebP to PDF

- **Status:** Draft
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## Summary
Extend the existing browser-only JPG to PDF workflow to accept HEIC/HEIF and WebP alongside JPEG and PNG. Convert each input to a PDF-supported image representation locally, preserve file order, and keep memory bounded for large batches. The feature adds no network upload or server processing.

## 1. Objective
Support modern image formats (Apple's HEIC/HEIF and Google's WebP) by converting them into universally compatible PDF documents through the existing image-to-PDF tool.

## 2. Technical Specification
- **Placement:** `apps/web/lib/tools/jpgToPdf.ts` owns conversion and PDF creation through the existing `getPdfEngine()` facade. The localized `jpg-to-pdf` page owns file selection, previews, and errors.
- **Data shape:** an ordered list of browser `File` objects with name, MIME type, and bytes. The result remains a PDF `Uint8Array`.
- **Decoding:** JPEG and PNG continue through the existing engine path. WebP is decoded in-browser and embedded as PNG when transparency is present, or JPEG otherwise. HEIC/HEIF is decoded in-browser to a supported raster format. No file bytes leave the browser.
- **Batching:** process and release each decoded image before advancing to the next file, preserving input order and avoiding a second full-batch raster allocation.
- **Metadata:** apply EXIF orientation before rasterization. Preserve capture date only when the output format supports it without compromising compatibility; do not claim arbitrary EXIF preservation in PDF image streams.
- **Dependencies:** use only a permissively licensed (MIT, Apache-2.0, or BSD) browser decoder if the platform APIs do not cover HEIC across supported browsers. Record the selected package and version in the implementation.

## 3. User Experience & Interface
- **Detection:** identify supported formats from MIME type and file extension, including HEIC and HEIF variants.
- **Tool:** extend the current JPG to PDF page to accept mixed JPEG, PNG, WebP, HEIC, and HEIF batches. Keep the existing ordering, remove, progress, and download behavior.
- **Errors:** show a localized per-file conversion error and leave the selected batch available for correction or retry.
- **Privacy:** decoding and PDF generation remain entirely in the browser.

## 4. Internationalization
Add or update the tool's localized messages through the repository i18n workflow for all 11 supported locales. Include accepted formats and conversion failure text.

## 5. Verification & Success Criteria
- HEIC and HEIF files convert to valid PDFs in supported browsers with orientation applied and color preserved to the decoder's supported output precision.
- WebP transparency is preserved in the resulting PDF.
- Mixed supported formats convert in input order, including a batch of at least 50 images, without retaining decoded batch buffers after each image is embedded.
- Unsupported or corrupt files produce a localized actionable error and do not silently produce a partial success.
- Existing JPEG and PNG conversion behavior remains available.
- `pnpm check:i18n`, `pnpm --filter @gopdf/i18n test`, and `pnpm --filter @gopdf/web build` pass.
- The RFC remains Proposed until every criterion above has been implemented and verified.
