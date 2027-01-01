# RFC 0070 - Article mode HTML to PDF

- **Status**: Draft
- **Author**: Antigravity
- **Date**: 2026-07-03

## 1. Objective

Extract main article content from noisy HTML (nav, ads, sidebars) before RFC 0023 conversion.

## 2. Scope

- Readability-style DOM extraction (e.g. `@mozilla/readability` or equivalent)
- Toggle in HTML-to-PDF workbench: raw HTML vs article mode
- Preview shows extracted content before convert

## 3. Success criteria

- [ ] Fixture with nav + article body → article mode strips nav from preview and PDF
- [ ] Raw mode unchanged from RFC 0023 behavior
- [ ] Client-side only
