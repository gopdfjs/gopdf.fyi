# RFC 0068 - Markdown PDF enrichments

- **Status**: Draft
- **Author**: Antigravity
- **Date**: 2026-07-03

## 1. Objective

Extend RFC 0038 with math, themes, TOC, and syntax-highlighted code blocks in PDF output.

## 2. Scope

| Feature | Approach |
|---|---|
| Math (inline/block) | KaTeX + `marked-katex-extension` |
| Theme choice | Stylesheet swap (Simple / Academic / Modern) |
| Auto table of contents | Generated HTML TOC before rasterize |
| Code block highlighting in PDF | `highlight.js` pass on fenced blocks |
| Include backgrounds toggle | html2canvas `backgroundColor` null vs white (RFC 0023 workbench option) |

## 3. Success criteria

- [ ] `$E=mc^2$` and `$$` block math render in preview and PDF
- [ ] At least two themes produce visibly different PDF output
- [ ] TOC appears for `#`-heading documents
- [ ] Fenced code blocks use distinct colors in PDF
- [ ] Background toggle changes PDF output when enabled
