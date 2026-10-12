# RFC 0065 - URL to PDF

- **Status**: Draft
- **Author**: Antigravity
- **Date**: 2026-07-03

## Summary

Convert a live HTTPS web page into a downloadable PDF document using a companion WebExtension capture workflow combined with GoPDF's existing client-side rendering pipeline (RFC 0023 / RFC 0077). This approach preserves GoPDF's pure client-side privacy architecture by capturing the fully-rendered client DOM in the user's authenticated browser session without routing URLs, session cookies, or page content through an intermediate server proxy.

## Problem

Browsers enforce strict Cross-Origin Resource Sharing (CORS) boundaries that block client-side JavaScript (`fetch`, `XMLHttpRequest`) from reading arbitrary third-party web pages. Web pages also frequently rely on client-side single-page application (SPA) JavaScript rendering, web fonts, authenticated session state, and responsive styling that cannot be reproduced by fetching static raw HTML. While RFC 0023 supports converting pasted HTML or uploaded `.html` files, users need a direct way to convert live URLs into high-quality PDFs without compromising document confidentiality or exposing intranet/authenticated pages to external servers.

## Goals

1. **Architecture Resolution**: Resolve the approach decision in favor of a client-side WebExtension capture flow, definitively ruling out centralized server rendering proxies.
2. **Complete DOM & Styling Capture**: Capture rendered DOM trees, computed styles, and serialized canvas/image assets directly within the browser context where the page resides.
3. **Reuse Existing Conversion Pipeline**: Feed captured sanitized DOM payloads directly into the RFC 0023 / `@gopdfjs/engine` pagination and rasterization pipeline.
4. **Preserve Privacy & Zero-Knowledge Contract**: Ensure zero URL transmission, zero proxy egress, and zero credential leakage to external servers.
5. **Measurable Verification**: Provide unambiguous, measurable acceptance criteria covering options, viewport parameters, asset loading timeouts, and explicit error states.

## Non-goals

1. **Centralized Headless Browser Backend**: Running Chromium/Puppeteer/Playwright server farms to fetch and render user-submitted URLs.
2. **Bypassing Paywalls or Anti-Bot Captchas**: Scraping protected pages or circumventing Cloudflare/CAPTCHA bot mitigation.
3. **Full Web Crawler / Multi-page Archiving**: Recursive link crawling or multi-page site mirroring (URL-to-PDF operates strictly on single target pages).
4. **General-purpose Extension Platform**: Providing broad browser automation beyond DOM capture and transmission to GoPDF.

## Approach Selection & Rationale

### Evaluation of Options

Two architectural models were evaluated for URL to PDF conversion:

| Criterion | Option A: Companion WebExtension (Selected) | Option B: Opt-In Server Proxy / Headless Cloud (Rejected) |
|---|---|---|
| **Privacy & Zero-Knowledge** | **100% Client-Side**. No URL, page text, cookies, or assets ever touch GoPDF servers. | **Breaks Privacy Promise**. Server receives URLs, page HTML, and sensitive documents. |
| **Authenticated & Intranet Pages** | **Supported**. Captures pages the user is already logged into (dashboards, receipts, internal wikis). | **Fails**. External servers cannot access `localhost`, VPN, intranet, or cookie-authenticated content. |
| **Dynamic SPAs & Canvas** | **High Fidelity**. Captures the post-hydration live DOM after client JS executes. | **High Complexity & Cost**. Requires remote headless Chromium rendering cluster and waiting heuristics. |
| **Operational & Infrastructure Cost** | **Zero server cost**. Execution is offloaded entirely to user devices. | **High recurring cost & maintenance**. CPU/RAM heavy headless browser cluster, proxy bandwidth. |
| **Security Surface** | Contained to extension permissions (`activeTab`) and postMessage origin validation. | Extreme SSRF risk (internal network scanning, AWS metadata access, proxy abuse). |
| **Friction / UX** | Requires one-time extension installation; one-click capture thereafter. | No extension install, but fails on auth/intranet and requires privacy disclosures. |

### Decision: Companion WebExtension Capture

GoPDF selects **Option A (Companion WebExtension)**. GoPDF's foundational brand promise across all tools is client-side privacy. Deploying a server-side proxy would introduce major privacy concerns, severe Server-Side Request Forgery (SSRF) vulnerabilities, substantial recurring hosting infrastructure overhead, and fundamental inability to capture intranet, localhost, or login-protected web pages.

### System Architecture Boundaries

```
┌────────────────────────────────────────────────────────────────────────┐
│ USER'S BROWSER SESSION                                                 │
│                                                                        │
│  Target Web Page Tab (https://example.com/article)                     │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Active DOM (Post-SPA Render, Auth Sessions, Styles, SVGs, Canvas)│  │
│  └─────────────────────────────────┬────────────────────────────────┘  │
│                                    │ content_script (activeTab)        │
│                                    ▼                                   │
│  GoPDF Companion Extension (Manifest V3)                               │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 1. Capture snapshot: DOMClone + computed styles + asset URLs     │  │
│  │ 2. Inline images & fonts as Data URIs / Blobs                    │  │
│  │ 3. Send structured payload via chrome.runtime / window.postMsg   │  │
│  └─────────────────────────────────┬────────────────────────────────┘  │
│                                    │ Target origin: https://gopdf.fyi  │
│                                    ▼                                   │
│  GoPDF Web App Tab (https://gopdf.fyi/tools/url-to-pdf)                │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ UrlToPdfWorkbench                                                │  │
│  │ 1. Validate Origin & Message Integrity                           │  │
│  │ 2. DOMPurify sanitize (strip <script>, <iframe>, active event hdl)│  │
│  │ 3. Offscreen container render & Preview canvas                   │  │
│  │ 4. Paginate & cut lines via @gopdfjs/engine (RFC 0023 pipeline)  │  │
│  │ 5. Generate PDF Uint8Array via pdf-lib                           │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

## User Flow & UI Specifications

1. **User Navigation**:
   - The user navigates to `/tools/url-to-pdf` on GoPDF.
2. **Input & Extension Detection**:
   - The page displays a URL input box and detects whether the GoPDF Companion Extension is installed via custom DOM dispatch event or external extension messaging ping.
   - If installed: User can enter an HTTPS URL, or click "Capture Current Tab" / "Capture Live Page" from the extension toolbar popup while viewing the target tab.
   - If not installed: A prominent, non-blocking onboarding banner offers:
     - Direct install link for Chrome Web Store / Firefox Add-ons.
     - Fallback guide to copy/paste page HTML or save as `.html` directly into the HTML-to-PDF tool (RFC 0023).
     - Browser native print shortcut instructions (`Cmd+P` / `Ctrl+P` → Save as PDF).
3. **Capture Execution**:
   - The extension requests temporary `activeTab` access on the target tab upon user click.
   - The content script serializes the page DOM, computed CSS properties, and canvas elements.
   - The payload is transferred securely to the GoPDF URL-to-PDF workbench.
4. **Preview & Configuration Workbench**:
   - The workbench presents a side-by-side or stacked preview of the captured document.
   - User configures page layout parameters before final generation.
5. **Generation & Download**:
   - User clicks **Convert to PDF**. The document is rasterized, paginated, sliced, and assembled into a PDF.
   - A standard browser file download prompt delivers `<page-title>.pdf`.

## Supported Options

URL to PDF supports identical geometry options to RFC 0023 (HTML to PDF):

| Option | Type | Values | Default | Description |
|---|---|---|---|---|
| `pageSize` | Enum | `a4`, `letter`, `legal`, `a3`, `a5` | `a4` | Output PDF page dimensions |
| `orientation` | Enum | `portrait`, `landscape` | `portrait` | Page orientation |
| `margin` | Enum / Object | `none` (0mm), `normal` (10mm), `wide` (20mm), or custom `{ top, right, bottom, left }` | `normal` | Margin borders applied per page |
| `scale` | Number | `0.5` to `2.0` (step `0.05`) | `1.0` | Content zoom/scale factor |
| `printBackground` | Boolean | `true`, `false` | `true` | Include background colors and CSS images |
| `articleMode` | Boolean | `true`, `false` | `false` | Extract readable article content (RFC 0070 integration) |
| `waitForTimeout` | Number (ms) | `500` to `10000` | `2000` | Quiescence delay for delayed images/fonts |

## Supported URL & Page Behavior

1. **Protocol Restriction**: Only `https://` and local testing origins (`http://localhost`, `http://127.0.0.1`) are permitted. Insecure public `http://` URLs prompt a warning. Unsupported protocols (`file://`, `chrome://`, `javascript:`) are rejected immediately.
2. **Dynamic Client-Side SPAs**: Single Page Applications built with React, Vue, Angular, or Svelte are captured in their live post-render state after DOM hydration.
3. **Canvas & SVG Graphics**: Canvas elements (`<canvas>`) are serialized to Data URLs (`image/png`) by the content script; SVGs are preserved inline.
4. **Web Fonts & Typography**: `document.fonts.ready` promise is awaited before DOM serialization with a fallback timeout of 3000ms.
5. **Sticky & Fixed Navigation Elements**: The content script temporarily neutralizes fixed floating elements (headers, cookie banners, chat widgets) or provides a toggle to hide fixed/sticky overlays during capture.

## Privacy & Security Model

1. **No External Egress**: Page content, URLs, query parameters, authorization tokens, cookies, and generated PDFs remain 100% local to the user's browser.
2. **Manifest V3 Least Privilege**:
   - Uses `activeTab` permission: access to tab content is granted only upon explicit user gesture (clicking extension icon or action button).
   - No broad `<all_urls>` background interception or silent history access.
3. **Sanitization Boundary**:
   - All captured HTML received from the extension passes through `DOMPurify` before insertion into the workbench offscreen container.
   - All `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, and inline JavaScript event handlers (`onclick`, `onload`, `onerror`) are stripped.
4. **Cross-Window Messaging Integrity**:
   - Extension messaging validates sender ID and target origin (`window.postMessage` checks `event.origin === window.location.origin`).
5. **Session & Cookie Protection**:
   - Session cookies and `Authorization` headers are never extracted or serialized into the capture payload.

## Failure Modes & Error Handling

| Error Code | Trigger Condition | User-Facing Message | Recovery Action |
|---|---|---|---|
| `EXT_NOT_INSTALLED` | Extension not detected on capture attempt | "Companion extension is required to capture live URLs." | Display install button with fallback to RFC 0023 paste mode. |
| `INVALID_PROTOCOL` | User provides unsupported URI scheme | "Only secure HTTPS URLs can be converted." | Prompt user for valid `https://` address. |
| `TAB_ACCESS_DENIED` | Permission dismissed or restricted tab | "Cannot access browser system page or restricted tab." | Instruct user to navigate to a regular public or intranet web page. |
| `DOM_SERIALIZE_TIMEOUT` | Page heavy with unresolvable network assets | "Capture timed out while waiting for external assets." | Offer conversion with loaded assets or retry capture. |
| `PAYLOAD_TOO_LARGE` | Captured serialized DOM > 50MB | "Page content exceeds maximum in-memory capture limit (50MB)." | Recommend Article Mode or splitting page sections. |
| `PAGE_RENDER_FAILED` | html2canvas or pdf-lib rasterization failure | "Failed to paginate and assemble PDF document." | Provide diagnostics and option to print via native browser print dialogue. |

## Acceptance

1. **Architecture & Scope**:
   - RFC explicitly commits to the companion WebExtension capture model and rejects server proxies with documented rationale.
   - Clear architectural boundary between target tab, WebExtension content script, and GoPDF web application workbench.
2. **Behavioral & Parameter Coverage**:
   - Full specification of supported protocols (`https://`), dynamic SPA handling, canvas/SVG handling, and font readiness.
   - Full specification of geometry options: page size (`a4`, `letter`, etc.), orientation, margins, scaling, background printing, and timeouts.
3. **Security & Privacy Coverage**:
   - Comprehensive documentation of zero-knowledge privacy guarantee.
   - Strict DOMPurify sanitization rules stripping executable scripts, frames, and handlers.
   - Manifest V3 least-privilege scoping (`activeTab`) and postMessage origin checks.
4. **Error Handling**:
   - Defined error taxonomy for uninstalled extension, invalid schemes, access rejection, timeouts, and payload boundaries.
5. **Measurable Success Criteria**:
   - Unit test verification of URL schema validation and error code emission.
   - Benchmark test ensuring serialized DOMs under 5MB serialize and sanitize in < 1500ms on modern hardware.
   - Successful end-to-end capture and PDF generation verified against representative fixture pages (static article, dynamic chart canvas, responsive layout).
   - Specification validation passes with zero errors via `specify.mjs validate`.
