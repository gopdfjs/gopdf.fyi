# RFC 0037 - Scan to PDF

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## Summary

This RFC specifies a browser-only camera scanner with an editable multi-page capture queue, user-confirmed automatic crop candidates, manual perspective correction, three image treatments, and client-side PDF export. It covers package placement, resource lifecycle, localization, privacy, and testable delivery criteria.

## Problem

Users need to digitize physical documents without a desktop scanner or an upload service. A camera frame can include perspective distortion, background clutter, and lighting variation, so capture alone does not produce a useful document. The current repository has no scan-to-PDF flow.

## Goals

- Capture physical pages from browser camera devices with explicit permission.
- Let users fix imperfect detection and manage multiple pages before export.
- Produce compact PDFs entirely in the browser and release camera resources reliably.

## 1. Objective

Let a user capture one or more physical pages with a webcam or mobile camera in the browser, review and adjust each capture, then download a compact PDF. Capture and conversion stay local to the browser. The tool must remain useful when automatic edge detection is uncertain or unavailable.

## 2. Package placement

| Layer | Path | Responsibility |
|---|---|---|
| Scan model and image/PDF pipeline | `packages/scan/src/` (`@gopdf/scan`) | Capture records, crop geometry, image processing, PDF assembly |
| Web adapter | `apps/web/lib/tools/scanToPdf.ts` | Thin re-export of the scan package |
| Camera and review UI | `apps/web/app/[locale]/tools/scan-to-pdf/` | Permissions, live view, capture queue, crop/filter controls, export |

Keep camera permission and DOM media elements in the web app. The package accepts image pixel data and explicit crop points so its image and PDF functions can be tested without camera hardware. Do not put Tailwind or browser page components in the workspace package.

## 3. Dependencies

Use browser `MediaDevices.getUserMedia`, `Canvas`/`OffscreenCanvas` where supported, and the repository's existing `pdf-lib` dependency. Do not add an edge-detection or image-processing dependency in v1. Implement a bounded luminance edge candidate detector in the scan package; always expose manual corner adjustment and full-frame capture as fallbacks. If existing dependency inspection shows `pdf-lib` is unavailable to the selected package, stop before adding it and record the dependency blocker.

## 4. Data model

Coordinates are source-image pixels with origin at the top-left. Corner order is top-left, top-right, bottom-right, bottom-left.

```typescript
type ScanFilter = "photo" | "grayscale" | "black-and-white";
type Point = { x: number; y: number };
type CropQuad = { corners: [Point, Point, Point, Point] };
type ScanPage = {
  id: string;
  image: Blob;
  width: number;
  height: number;
  crop: CropQuad | null;
  filter: ScanFilter;
};
type ScanOptions = { quality: number; maxDimension: number };
```

The capture queue owns ordered `ScanPage` values. A crop of `null` means full frame. IDs are stable for the lifetime of a queue and are not derived from array position. Camera stream and object URLs are transient UI resources and are not stored in the PDF model.

## 5. Pipeline

```text
secure browser context + camera permission
  -> live MediaStream -> video frame -> captured image Blob
  -> bounded edge candidates -> user-confirmed CropQuad (or full frame)
  -> perspective-normalized page -> selected filter -> JPEG image
  -> pdf-lib page sized to normalized image ratio -> PDF Blob download
```

### 5.1 Capture and camera lifecycle

- Request video only, with an environment-facing preference on mobile and a user-facing fallback when unavailable.
- Start only after the user selects **Start camera**. On permission denial, missing hardware, or insecure context, show a localized explanation and retry action.
- Stop every `MediaStreamTrack` on close, route unmount, successful capture exit, and camera switch. Camera errors must not discard already captured pages.
- Capture at the actual video frame dimensions. Do not upscale source pixels and describe the result as higher resolution.

### 5.2 Edge candidates and crop

Downsample frames to a maximum analysis dimension of 640 pixels. Split luminance with an Otsu threshold, take the largest connected region whose tone differs from the frame border, and use its extreme points as the four corners. Scale the candidate back to source-image coordinates. A candidate is advisory only: show its outline and require confirmation. Reject non-convex, self-crossing, too-small, or out-of-bounds quadrilaterals. Provide four draggable handles and reset-to-full-frame. If detection finds no candidate, capture remains available with the full-frame crop.

### 5.3 Perspective and filters

Map the four source corners to a rectangular destination using a projective transform. Destination dimensions are the larger opposing-edge lengths, bounded by the source frame and `maxDimension`. Render into canvas, then apply `photo` unchanged, luminance grayscale, or a documented luminance threshold for black-and-white. Preview uses the same crop and filter implementation as export.

### 5.4 PDF output

Process pages in queue order. Encode normalized pages as JPEG using configurable quality (default 0.82) and a maximum dimension of 2480 pixels. Create one PDF page per image using its aspect ratio and embed the JPEG without adding a second raster pass. Export is a new PDF; captures remain unchanged in the queue. Report progress per page and release temporary canvases and object URLs after completion.

## 6. Public API

```typescript
detectDocumentQuad(image: ImageData): CropQuad | null
validateCropQuad(crop: CropQuad, width: number, height: number): boolean
processScanPage(page: ScanPage, options?: ScanOptions): Promise<Blob>
buildScannedPdf(pages: ScanPage[], options?: ScanOptions,
  onProgress?: (current: number, total: number) => void): Promise<Blob>
```

These functions are internal workspace APIs exposed through `@gopdf/scan` and its web thin re-export. No server endpoint or public HTTP API is introduced.

## 7. Web UI

Route: `/[locale]/tools/scan-to-pdf`.

1. Landing state explains camera use and offers **Start camera**.
2. Live state contains video, capture action, camera switch when multiple inputs exist, and a visible stop action.
3. Review state shows ordered page thumbnails and selected-page preview. Users can retake, delete, reorder, adjust four crop corners, reset crop, and select Photo, Grayscale, or Black & White.
4. **Add page** returns to live state without clearing the queue.
5. **Create PDF** exports all queued pages in order with per-page progress and downloads `scanned-document.pdf`.
6. Empty queue, unsupported camera, permission denial, capture failure, and export failure have distinct localized messages. Camera is optional; do not present upload as an alternate input in this RFC.

Use existing app conventions for `ToolShell`, `DownloadButton`, and history only if this flow supports them without uploading data. Camera controls must be keyboard reachable and have accessible labels; crop handles need keyboard nudging and announced corner identity.

## 8. Registration and i18n

- Register `scan-to-pdf` in `apps/web/lib/toolSlugRegistry.json`.
- Add the tool to the appropriate Header group, home tool list, and smoke route coverage.
- Add `.claude/skills/i18n-sync/specs/scan-to-pdf.json` with tool catalog, page title/description, camera states, permission and error messages, filter labels, crop controls, queue actions, and export progress.
- Translate all 11 supported locales using `translate_locales.js`; `messages:sync` alone is insufficient.
- Verify with `pnpm check:i18n` and `pnpm --filter @gopdf/i18n test`.

## 9. Security and privacy

- Camera access requires a secure context and explicit browser permission. Do not request permission on page load.
- Camera frames and captured pages remain in memory and are never sent to a server.
- Stop streams as soon as capture is closed. Do not persist image data in local storage, IndexedDB, analytics, or logs.
- Treat camera and canvas operations as user-controlled inputs. Enforce dimension and pixel-count limits before allocating processing canvases; surface an error instead of exhausting memory.

## 10. Limitations

| Case | Behavior |
|---|---|
| Low contrast, patterned, or shadowed background | Candidate may be absent or wrong; user can adjust corners or use full frame |
| Page rotated close to 45 degrees | Extreme-point corners degrade; user can adjust corners |
| Camera unavailable or permission denied | Explain the cause; keep the tool usable for no captures and allow retry |
| Image processing thread | Regular canvas on the main thread; `OffscreenCanvas` is not used |
| Very large capture queue | Sequential processing with progress; memory can still constrain the browser |
| OCR quality | No OCR is performed; output preserves captured pixels only |
| Small text or motion blur | Quality depends on source camera, focus, lighting, and capture resolution |
| Camera API in insecure context | Browser access is unavailable; explain secure-context requirement |

## 11. Tests

| Area | Coverage |
|---|---|
| `packages/scan/src/__tests__/crop.test.ts` | Corner validation, bounds, convexity, rejection of self-crossing and degenerate shapes |
| `packages/scan/src/__tests__/detectDocumentQuad.test.ts` | Synthetic high-contrast document, no-document image, and bounded analysis dimensions |
| `packages/scan/src/__tests__/processScanPage.test.ts` | Perspective output dimensions, grayscale and threshold pixels, quality/dimension limits |
| `packages/scan/src/__tests__/buildScannedPdf.test.ts` | Page count/order, aspect ratios, progress sequence, empty input rejection |
| `apps/web/app/components/__tests__/ScanToPdf.test.tsx` | Permission denial, no-device state, stream cleanup, capture queue retention, keyboard crop controls |
| `e2e/tests/scan-to-pdf.spec.ts` | Route and localized shell; mocked media capture through multi-page export flow |
| Existing registry/i18n checks | Slug mapping, all locales, smoke route |

Use synthetic images and mocked browser media devices. No network fixtures, external camera services, or paid services are needed.

## 12. Acceptance

1. User can explicitly start and stop a browser camera, capture a page, and recover from denied permission without losing queued pages.
2. User can capture, review, reorder, retake, and delete multiple pages.
3. Automatic crop candidates are bounded and user-confirmed; manual corner editing and full-frame fallback always work.
4. Perspective correction and all three filters are reflected identically in preview and exported PDF.
5. Export contains one ordered PDF page per queued capture, preserves the normalized aspect ratio, and applies documented image dimension and JPEG quality limits.
6. Synthetic test coverage exercises detection, invalid crop geometry, filters, export ordering, and progress.
7. Camera stream tracks and temporary resources are released on all exit paths.
8. Camera frames are not uploaded or persisted.
9. Tool is registered, included in navigation and smoke coverage, and translated to all 11 locales.
10. `pnpm check:i18n`, `pnpm --filter @gopdf/i18n test`, relevant package tests, and web build pass.

## 13. Success criteria

The acceptance criteria above are the complete ship list for this RFC. Keep the RFC Proposed until each criterion is implemented and verified.

## 14. Related RFCs

- **RFC 0071** — Tool slug registry and locale parity.
- **RFC 0077** — PDF runtime integration conventions; this feature creates PDFs from camera images and does not load source PDFs.
