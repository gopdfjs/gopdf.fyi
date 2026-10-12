# RFC 0069 - Author PDF quality gates

- **Status:** Implemented
- **Author**: Antigravity
- **Date**: 2026-07-03

## Summary

Add automated visual and responsiveness regression gates for the raster PDF output produced by the HTML-to-PDF and Markdown-to-PDF tools. The gates exercise equivalent long-form article fixtures through the real browser conversion workflow.

## Problem

Existing unit and end-to-end coverage checks that authoring tools produce valid PDFs and paginate equivalent content consistently. It does not detect text rows clipped at page boundaries or a conversion that blocks the browser's main thread for too long.

## Goals

- Detect clipped or split text rows at page boundaries in a stable article fixture.
- Measure browser main-thread long tasks while converting a 20-page article and fail when a task exceeds 1 second.
- Run both gates through `html-to-pdf` and `markdown-to-pdf`.

## Scope

- Playwright end-to-end tests and shared fixture/rendering helpers.
- Browser-side PDF page rendering and pixel inspection for boundary clipping.
- Browser `PerformanceObserver` long-task measurements during conversion.

## Design

The end-to-end suite converts semantically equivalent article fixtures through both tools. Each reference row has a distinct solid color. PDF pages are rasterized and those colors are located in the output pixels; a row color appearing on more than one page signals that the row was cut across a page boundary. The performance fixture generates at least 20 PDF pages and observes browser long tasks during conversion. It reports conversion duration, page count, and the longest task in each elapsed-time page window, and enforces a 1,000 ms maximum task threshold. The Long Task API gate runs in Chromium, where that API is supported.

## Acceptance

- CI fails if any reference row marker appears on more than one PDF page, indicating a row was bisected.
- A conversion of at least 20 pages reports its duration, page count, and per-page-window longest main-thread tasks; CI fails if any observed task exceeds 1,000 ms.
- Both visual and performance checks exercise `html-to-pdf` and `markdown-to-pdf`.

## Out of scope

- Changing the conversion engine's pagination or scheduling implementation.
- Pixel-perfect full-page golden snapshots, which are sensitive to browser and font rendering differences.
