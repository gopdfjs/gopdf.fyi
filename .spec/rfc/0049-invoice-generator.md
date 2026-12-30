# RFC 0049 - Invoice Generator (ZUGFeRD)

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Runtime Integration (RFC 0077)

This RFC defines feature behavior; it does not define the web app’s PDF runtime wiring. Any older package names, paths, or direct pdf.js calls below describe prior design and are superseded by this integration rule. In `apps/web`, use `getPdfEngine()` from `@/lib/pdfEngine` and the published `@gopdfjs/engine` facade for capabilities it exposes. Use engine rendering and text extraction instead of importing `pdfjs-dist` or `pdf.js` directly. If the published engine lacks a required capability, keep a narrow app-owned helper using the existing PDF library dependency and document the gap; do not import private `@gopdfjs/plugin-*` or removed `@gopdf/*` workspace packages.

## 1. Objective
Allow businesses to generate professional PDF invoices that include structured XML metadata (ZUGFeRD/XRechnung) for automated tax and accounting processing.

## 2. Technical Specification
- **Core Library**: `pdf-lib` + `xml-js`
- **Processing Logic**: 
    - Build a professional PDF invoice using a template.
    - Generate an XML file following the ZUGFeRD 2.0 schema based on form input.
    - Attach the XML as a file attachment inside the PDF using `/EmbeddedFiles`.

## 3. User Experience & Interface
- **Form**: Dedicated input for Line Items, Tax IDs, IBANs, and Customer details.
- **Branding**: Logo uploader and color palette selection.
- **Download**: "Compliant PDF Invoice" with embedded XML.

## 4. Verification & Success Criteria
- [ ] Generated PDF opens correctly in all standard viewers.
- [ ] Embedded XML passes ZUGFeRD validation tools.
- [ ] Calculation engine ensures total amounts and taxes are mathematically correct.
