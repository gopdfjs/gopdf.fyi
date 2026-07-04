# RFC 0040 - Resize PDF Pages

- **Status**: Proposed
- **Author**: Antigravity / Cursor
- **Date**: 2026-03-22
- **Updated**: 2026-07-03

## 1. Objective

Change the **physical page size** of every page in a PDF (e.g. US Letter → A4, or custom width × height) by scaling page content onto a new MediaBox. Users pick a target paper preset or custom dimensions in millimeters, choose how content maps to the new size (fit / fill / stretch), and download a new PDF — client-side only.

**Non-goals for this RFC:** interactive per-page crop UI (RFC 0011 / crop tool), N-up tiling (RFC 0030), batch ZIP of multiple files, annotation/hyperlink coordinate remapping (follow-up RFC), password-protected PDF unlock (existing unlock tool first), per-page orientation scope (follow-up RFC 0040d), live before/after preview, progress callbacks.

## 2. Problem

| User need | Existing tool | Gap |
|---|---|---|
| Trim margins | Crop | Changes CropBox/MediaBox clip — does **not** scale content to a new paper size |
| Tile pages | N-up | Combines multiple source pages onto one sheet — opposite of resize |
| Change orientation | Rotate | Rotates in place — does not change page dimensions |
| Letter → A4 for print | — | No tool |

Users expect “resize to A4” to mean: **new page dimensions + content scaled** (with letterboxing or center-crop), not margin trim.

## 3. Package placement

Same lib pattern as RFC 0029 / 0030 / 0071:

| Layer | Path | Responsibility |
|---|---|---|
| Pure logic | `@gopdf/document` — `resize.ts` | Presets, scale math, `resizePdf` pipeline |
| Thin re-export | `apps/web/lib/tools/resize.ts` | `export * from "@gopdf/document"` (resize exports) |
| Tailwind UI | `apps/web/app/[locale]/tools/resize/` | Drop zone, preset picker, mode toggle, apply |

**Why `@gopdf/document`:** Same family as `nUpPdf`, `halvePdf`, `cropPdf` — single-file pdf-lib transforms on page geometry. No pdf.js raster, no new package.

**Why not `@gopdf/shrink` or `@gopdf/page-render`:** Resize is vector embed + drawPage, not image recompression or canvas render.

**Merge scope:** One PR — `resize.ts` + unit tests + thin web shell + i18n. No preview work, no annotation remapping, no shared-units extraction in this merge.

## 4. Dependencies

| Package | Role |
|---|---|
| `pdf-lib` | `PDFDocument.create`, `embedPage`, `drawPage`, `addPage`, `save` |
| `@gopdf/browser-files` | (transitive via `readFile.ts`) File → bytes |

No pdf.js required for v1 processing.

## 5. Data model

All dimensions in **PDF points** internally (1 pt = 1/72 in). UI exposes presets by name and custom size in **millimeters** (import `mmToPt` from `crop.ts` — do **not** extract `@gopdf/units` for one constant).

```typescript
/** Named ISO / US paper presets. Dimensions in PDF points (width × height). */
export type PaperPresetId = "a4" | "letter" | "legal" | "tabloid" | "custom";

export type ResizeMode = "fit" | "fill" | "stretch";

export type ResizeTarget =
  | { preset: Exclude<PaperPresetId, "custom"> }
  | { preset: "custom"; widthMm: number; heightMm: number };

export type ResizePdfOptions = {
  target: ResizeTarget;
  mode: ResizeMode;
};

export type PdfRect = { x: number; y: number; width: number; height: number };
```

**v1 scope:** uniform target only — every output page uses the **same** target `(tw, th)` from preset/custom. Per-page orientation scope is deferred to RFC 0040d (see §15).

### 5.1 Paper presets (v1)

Constants in `resize.ts` — single source of truth:

| Preset ID | Width (pt) | Height (pt) | Notes |
|---|---|---|---|
| `a4` | 595.28 | 841.89 | ISO 210 × 297 mm |
| `letter` | 612 | 792 | US Letter 8.5 × 11 in |
| `legal` | 612 | 1008 | US Legal 8.5 × 14 in |
| `tabloid` | 792 | 1224 | US Tabloid 11 × 17 in |
| `custom` | `mmToPt(widthMm)` | `mmToPt(heightMm)` | User input; clamp 10–1000 mm per edge |

Export `PAPER_PRESETS: Record<Exclude<PaperPresetId, "custom">, { width: number; height: number; labelKey: string }>` for UI labels (i18n keys reference preset id).

**Out of scope v1:** A0–A10 full series, landscape/portrait swap toggle (user picks custom W×H if needed). Follow-up RFC if product demands full ISO table.

### 5.2 Resize modes (semantics)

Given source page size `(sw, sh)` and target MediaBox `(tw, th)`:

| Mode | Scale | Draw rect | User-visible behavior |
|---|---|---|---|
| `fit` | `s = min(tw/sw, th/sh)` | Content scaled by `s`, **centered** on target page; margins empty (letterbox) | Entire page visible; may have white bars |
| `fill` | `s = max(tw/sw, th/sh)` | Content scaled by `s`, **center-cropped** to `(tw, th)` | Page fills target; edges may clip |
| `stretch` | `sx = tw/sw`, `sy = th/sh` | `drawPage` with independent width/height | Fills target exactly; aspect ratio may distort |

Three modes are a **switch** — no `ResizeStrategy` class hierarchy.

Pure functions (testable without pdf-lib):

```typescript
resolveTargetSize(target: ResizeTarget): { width: number; height: number }
computeResizeDrawRect(mode: ResizeMode, srcW: number, srcH: number, targetW: number, targetH: number): PdfRect
```

`computeResizeDrawRect` returns `{ x, y, width, height }` for `drawPage` in PDF user space (origin bottom-left). For `fit`/`fill`, `width/height` are uniform scale; position centers the drawn content so crop happens symmetrically for `fill`.

## 6. pdf-lib limits (honest v1 scope)

`embedPage` + `drawPage` **re-draws page content as a form XObject**. pdf-lib does **not** remaps:

- Link annotations (`/Annot /Subtype /Link`)
- Form field widgets (`/AcroForm`)
- Internal document outline destinations tied to page coordinates

| Artifact | v1 behavior |
|---|---|
| Vector text & graphics | Preserved via embed (same as N-up) |
| Hyperlinks | **Lost or wrong** — not remapped to new scale/position |
| Form fields | **Lost or wrong** |
| Bookmarks / named destinations | Page order preserved; intra-page zoom targets may drift |
| Page labels (`/PageLabels`) | Not rewritten |

**§13 must not claim link/form preservation.** UI copy (`ToolPages.resize.limitationsNote`) states annotations and links may not work after resize. Follow-up RFC 0040a for annotation-aware resize if product requires it.

## 7. Pipeline

```
PDF File
  └─ readFileAsArrayBuffer → PDFDocument.load(src)
       └─ resizePdf(file, options)
            └─ out = PDFDocument.create()
            └─ (tw, th) = resolveTargetSize(options.target)
            └─ for each srcPage[i]:
                 ├─ destPage = out.addPage([tw, th])
                 ├─ draw = computeResizeDrawRect(mode, sw, sh, tw, th)
                 ├─ embedded = await out.embedPage(srcPage)
                 └─ destPage.drawPage(embedded, draw)
            └─ out.save() → Uint8Array
```

**Page count:** unchanged (1:1). **Mixed page sizes:** each page processed independently; uniform target box applies to all pages.

### 7.1 Public API

```typescript
export const PAPER_PRESETS: ...;
export function mmToPt(mm: number): number;  // re-export from crop.ts
export function resolveTargetSize(target: ResizeTarget): { width: number; height: number };
export function computeResizeDrawRect(mode: ResizeMode, srcW: number, srcH: number, targetW: number, targetH: number): PdfRect;
export async function resizePdf(file: File, options: ResizePdfOptions): Promise<Uint8Array>;
```

No `onProgress` callback in v1.

## 8. Web UI

Route: `/[locale]/tools/resize`

### 8.1 Flow

1. **Drop single PDF** → show filename + remove
2. **Target paper** — preset chips: A4, Letter, Legal, Tabloid; “Custom” reveals width/height mm inputs
3. **Resize mode** — Fit (letterbox) | Fill (crop center) | Stretch — radio group with one-line hint each
4. **Apply** → download `resized.pdf` + history entry

No live pdf.js preview, no progress bar, no per-page scope toggle in v1 UI.

### 8.2 Components

| File | Role |
|---|---|
| `page.tsx` | ToolShell, state, `resizePdf`, download |

### 8.3 UX copy constraints

- Clarify resize **scales content**, unlike crop which **clips**
- Warn that **links and form fields may break** (§6)
- Custom mm validation: 10–1000 mm, width/height > 0

## 9. Registration & i18n

| Step | Location |
|---|---|
| Slug registry | `apps/web/lib/toolSlugRegistry.json` → `"resize": "resize"` |
| Header | `edit` group (with crop, halve, n-up) |
| Home grid | `HOME_TOOL_SLUGS` + `Maximize2` or `Scaling` icon (lucide) |
| Smoke e2e | `e2e/tests/smoke.spec.ts` — `/tools/resize` loads |

Workflow per RFC 0071: spec → `translate_locales.js` → 11 locales → `pnpm check:i18n`.

**Message keys** (spec `.claude/skills/i18n-sync/specs/resize.json`):

| Key | English |
|---|---|
| `Tools.resize` | Resize PDF |
| `ToolsCatalog.resize.title` | Resize PDF |
| `ToolsCatalog.resize.homeDesc` | Change page size to A4, Letter, or custom |
| `ToolsCatalog.resize.pageDesc` | Scale PDF pages to standard paper sizes — fit, fill, or stretch |
| `ToolPages.resize.presetLabel` | Target paper size |
| `ToolPages.resize.preset.a4` | A4 (210 × 297 mm) |
| `ToolPages.resize.preset.letter` | US Letter |
| `ToolPages.resize.preset.legal` | US Legal |
| `ToolPages.resize.preset.tabloid` | US Tabloid |
| `ToolPages.resize.preset.custom` | Custom size |
| `ToolPages.resize.customWidthLabel` | Width (mm) |
| `ToolPages.resize.customHeightLabel` | Height (mm) |
| `ToolPages.resize.modeLabel` | Scaling mode |
| `ToolPages.resize.mode.fit` | Fit (letterbox) |
| `ToolPages.resize.mode.fitHint` | Whole page visible; empty margins if aspect differs |
| `ToolPages.resize.mode.fill` | Fill (crop center) |
| `ToolPages.resize.mode.fillHint` | Page fills target; edges may be cropped |
| `ToolPages.resize.mode.stretch` | Stretch |
| `ToolPages.resize.mode.stretchHint` | Fills target exactly; may distort aspect ratio |
| `ToolPages.resize.limitationsNote` | Links and form fields may not work correctly after resize. |
| `ToolPages.resize.processing` | Resizing pages… |
| `ToolPages.resize.action` | Resize PDF |
| `ToolPages.resize.download` | Download resized PDF |
| `ToolPages.resize.errorInvalidSize` | Enter valid width and height (10–1000 mm). |
| `ToolPages.resize.errorApply` | Resize failed. The PDF may be encrypted or unreadable. |

## 10. Tests

**Test-first order:** write `computeResizeDrawRect` table-driven tests before touching pdf-lib integration.

| File | Coverage |
|---|---|
| `packages/document/src/__tests__/resize.test.ts` | **First:** `computeResizeDrawRect` for fit/fill/stretch (e.g. 100×200 → 300×300 known rects). **Then:** `resolveTargetSize` for uniform presets + custom mm. **Finally:** one `resizePdf` integration — page count unchanged, output MediaBox matches A4 for Letter source |
| `apps/web/lib/__tests__/toolSlugToMessageKey.test.ts` | `resize` slug |
| `e2e/tests/resize.spec.ts` | shell loads, preset/mode controls visible, zh-CN route |
| `e2e/tests/smoke.spec.ts` | `/en-US/tools/resize` |

Use `createMockPdf` from `testUtils` (existing). Assert output page 0 `getSize()` within tolerance of preset points.

## 11. File tree (implementation)

```
packages/document/src/
  resize.ts
  __tests__/resize.test.ts
  index.ts                    # export * from "./resize"

apps/web/
  lib/tools/resize.ts
  app/[locale]/tools/resize/page.tsx
  lib/toolSlugRegistry.json   # add slug
  app/components/Header.tsx   # edit group
  app/[locale]/page.tsx       # HOME_TOOL_SLUGS

.claude/skills/i18n-sync/specs/resize.json

e2e/tests/resize.spec.ts
```

## 12. Limitations

| Case | Behavior |
|---|---|
| Hyperlinks / forms | Not remapped — see §6 |
| Encrypted PDF | Load fails → `errorApply` |
| Very large page count | Sequential embed — may block UI; acceptable v1 |
| Rotated page `/Rotate` | pdf-lib `getSize()` used; drawPage respects page rotation metadata |
| Batch multi-file ZIP | Out of scope |
| Live before/after preview | Out of scope — RFC 0040b |
| Per-page orientation scope | Out of scope — RFC 0040d |

## 13. Success criteria

- [ ] `resizePdf` in `@gopdf/document` with presets A4, Letter, Legal, Tabloid, custom mm
- [ ] Modes: fit, fill, stretch — `computeResizeDrawRect` tested **first** (table-driven, no strategy class hierarchy)
- [ ] Uniform target only — same `(tw, th)` for every page
- [ ] Pipeline: new doc, embedPage + drawPage per page, 1:1 page count
- [ ] Route `/{locale}/tools/resize`, ToolShell, preset + mode UI (no preview, no progress, no per-page toggle)
- [ ] Limitations copy visible (links/forms)
- [ ] Slug `"resize": "resize"` in registry; Header edit group; home grid; smoke e2e
- [ ] i18n spec + `translate_locales.js` → 11 locales; `pnpm check:i18n` passes
- [ ] Unit tests `resize.test.ts` + slug test; `@gopdf/document test` green
- [ ] `pnpm --filter @gopdf/web build` passes
- [ ] Client-side only; no §13 claim for annotation remapping or link preservation
- [ ] One PR: `resize.ts` + tests + thin web shell — no preview or units extraction in this merge

## 14. Related RFCs

| RFC | Relationship |
|---|---|
| **0011** | Crop — clip margins, not scale-to-paper |
| **0030** | N-up — shares embedPage/drawPage math (`computeDrawRect` similar to fit) |
| **0029** | Halve — page geometry in `@gopdf/document` |
| **0071** | Registry + i18n ship list |

## 15. Follow-up RFCs (out of scope for 0040)

| RFC | Topic |
|---|---|
| 0040a (future) | Annotation / hyperlink remapping after geometry transforms |
| 0040b (future) | Live pdf.js before/after preview on resize tool |
| 0040c (future) | Batch resize multiple PDFs → ZIP |
| 0040d (future) | Per-page orientation scope — API + advanced UI toggle for mixed Letter/Legal scans |
| 0040e (future) | Shared `scaleToRect(src, dest, mode)` helper extracted from `resize.ts` and `nup.ts` **after** resize ships — not a v1 blocker |

---

## 16. Persona review

### Linus Torvalds — merge bar & simplicity

**Verdict: Approve with changes.**

Good: stays in `@gopdf/document` beside n-up and halve; pure functions separated from IO; §6 honestly admits embedPage kills links instead of lying in success criteria. Bad: `per-page` scope is the kind of knob that ships unused — default uniform and prove anyone asked for per-page before UI exposes it, or hide behind advanced until then. Do **not** extract `@gopdf/units` for one `mmToPt` — import from `crop.ts` or duplicate the constant once. One PR: `resize.ts` + tests + thin web shell. No preview RFC work in the same merge. Fix the old stub that claimed hyperlink remapping — that would have been a regression against user trust.

**Addressed in RFC body:** Per-page scope deferred to RFC 0040d (not in v1 API, UI, or §13). `mmToPt` imports from `crop.ts`. One-PR merge scope stated in §3 and §13. No preview in §13. §6 and §13 explicitly forbid link/form preservation claims.

### Kent Beck — YAGNI & test-first

**Verdict: Approve with changes.**

Write `computeResizeDrawRect` tests **first** — table-driven fit/fill/stretch on a 100×200 → 300×300 target is enough before touching pdf-lib. YAGNI: defer `onProgress`, defer live preview, defer full A-series presets. Smallest shippable slice: **uniform + A4/Letter + fit + stretch** could ship before Tabloid/custom/per-page if schedule slips — but if you keep full preset list, still one file, no abstraction layers. Integration test: one mock PDF, assert output MediaBox width ≈ 595.28 for A4. Do not add a `ResizeStrategy` class hierarchy — three modes are a switch.

**Addressed in RFC body:** §10 mandates test-first order for `computeResizeDrawRect`. No `onProgress`, no preview, no strategy class hierarchy (§5.2). Per-page deferred. Full preset list retained in one file.

### Martin Fowler — architecture boundaries

**Verdict: Approve.**

Correct package: geometry + pdf-lib assembly belongs in `@gopdf/document`, not a new package. Reuse `computeDrawRect` **ideas** from `nup.ts` but do not force-share unless you extract a tiny `scaleToRect(src, dest, mode)` used by both — optional refactor **after** resize ships, not a blocker. Shared `mmToPt` might later move to `packages/document/src/units.ts` if a third consumer appears; until then, coupling to `crop.ts` is fine. Web layer stays thin re-export; Tailwind only in `apps/web`. Boundary clear: document package knows nothing of i18n or ToolShell.

**Addressed in RFC body:** RFC 0040e documents post-ship shared `scaleToRect` extraction with n-up. `mmToPt` stays coupled to `crop.ts` for v1.

---

**Consensus:** Proceed to implementation when §13 is checked. Per-page scope, preview, annotation remapping, and shared scale helper are follow-up RFCs — not this merge.
