# RFC 0065 - URL to PDF

- **Status**: Draft
- **Author**: Antigravity
- **Date**: 2026-07-03

## 1. Objective

Convert a live web page URL into a PDF.

## 2. Problem

Browsers block cross-origin `fetch` of arbitrary pages (CORS). Client-only HTML paste (RFC 0023) cannot fetch remote URLs.

## 3. Options (pick one before implementation)

| Approach | Tradeoff |
|---|---|
| Browser extension | User installs extension; extension fetches page HTML/DOM; feeds RFC 0023 pipeline |
| Opt-in server proxy | Breaks pure client-side promise for this tool only; requires infra + privacy policy |

## 4. Success criteria

- [ ] User supplies HTTPS URL; receives PDF download
- [ ] Same page options as RFC 0023 (size, orientation, margin)
- [ ] Documented privacy model for whichever approach is chosen
