# RFC 0069 - Author PDF quality gates

- **Status**: Draft
- **Author**: Antigravity
- **Date**: 2026-07-03

## 1. Objective

Automated quality gates for RFC 0023 / 0038 raster PDF output beyond current unit/e2e coverage.

## 2. Scope

- **Visual mid-line cut**: assert no text line bisected on page boundary for plain-article fixture (PDF page image analysis or golden snapshot)
- **Performance**: 20-page fixture converts with ≤ 1 s main-thread block per page (yield between slices); benchmark in CI or perf script

## 3. Success criteria

- [ ] CI test fails if cut line splits a known text row in reference fixture
- [ ] Perf script reports per-page timing; fails if any page exceeds 1 s block threshold
- [ ] Gates run for both `html-to-pdf` and `markdown-to-pdf` paths
