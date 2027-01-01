# RFC 0075 - Redact Appearance Options

- **Status**: Draft
- **Author**: Cursor
- **Date**: 2026-07-03
- **Parent**: RFC 0026 (Redact PDF)

## 1. Objective

Configurable redaction appearance: black vs white fill, optional border, label (e.g. "REDACTED") for preview and final raster burn-in.

## 2. Problem

RFC 0026 uses hard-coded `#000000` fill and ghost preview styling. Legal/compliance workflows sometimes require white redaction bars or labeled boxes.

## 3. Scope

```typescript
RedactAppearance {
  fill: "black" | "white";
  showBorder?: boolean;
  label?: string;  // burned into raster when set
}
```

Apply in `rasterizePageWithRedactions` and preview overlay in `RedactPageCanvas`.

## 4. Security note

Fill color does not affect stream security — raster path still required. White vs black is visual only.

## 5. Success criteria

- [ ] Black and white fill options in UI
- [ ] Preview matches final output color
- [ ] Optional border in preview only or final (document choice in implementation)
- [ ] i18n for appearance controls (11 locales)
