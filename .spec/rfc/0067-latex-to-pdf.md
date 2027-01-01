# RFC 0067 - LaTeX to PDF

- **Status**: Draft
- **Author**: Antigravity
- **Date**: 2026-07-03

## 1. Objective

Convert LaTeX source (preamble, packages, `\documentclass`) into PDF, client-side where feasible.

## 2. Background

RFC 0038 covers Markdown → PDF only. LaTeX requires a TeX engine (e.g. SwiftLaTeX WASM).

## 3. Scope

- LaTeX editor + compile to PDF
- Error surfacing from TeX engine
- Tool slug TBD (e.g. `latex-to-pdf`)

## 4. Success criteria

- [ ] Sample article.tex compiles to valid PDF
- [ ] Common packages (`amsmath`, `graphicx`) work or fail with clear errors
- [ ] Processing model documented (WASM vs server)
