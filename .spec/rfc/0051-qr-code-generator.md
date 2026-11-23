# RFC 0051 - QR Code Generator

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Generate high-resolution QR codes and embed them directly onto PDF pages for easy document sharing or mobile access to related URLs.

## 2. Technical Specification
- **Core Library**: `qrcode` + `pdf-lib`
- **Processing Logic**: 
    - Encode URL or Text string into a vector or high-DPI PNG QR code.
    - Allow user to position and scale the QR code on any PDF page.
    - Overlay the QR code onto the PDF stream as a new image object.

## 3. User Experience & Interface
- **Preview**: Real-time QR generation as the user types.
- **UI**: Crosshairs for precise placement on the document map.

## 4. Verification & Success Criteria
- [ ] QR codes are scannable by standard mobile device cameras.
- [ ] Image quality remains high at any PDF zoom level.
- [ ] Support for multiple QR codes on the same page.
