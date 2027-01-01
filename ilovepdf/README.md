## 🏗️ Architecture (Monorepo)

Split by **function** — one package per concern, not vague names like `ops` or `tools`.

| Package | Role | Examples |
|---|---|---|
| `@gopdf/browser-files` | browser file IO | `readFileAsArrayBuffer` |
| `@gopdf/document` | pdf-lib mutations | merge, split, protect, sign |
| `@gopdf/page-render` | pdf.js rendering | worker, load, canvas render |
| `@gopdf/annotate` | page annotations | edit, Fabric overlays |
| `@gopdf/shrink` | size reduction | compress |
| `@gopdf/extract` | content extraction | pdfToJpg, ocr, pdfToWord |
| `@gopdf/inspect` | structure analysis | understand |
| `@gopdf/author` | document authoring | htmlToPdf, markdownToPdf |
| `@gopdf/diff` | comparison | visual + text diff |
| `@gopdf/component` | React | generic PDF React components (no Tailwind) |
| `@gopdf/i18n` | — | locales, routing |

- **`apps/web`**: Next.js app — pages, **`app/components/`** (Tailwind UI), thin `lib/tools/*` re-exports.
- See `CLAUDE.md` for dependency rules and import conventions.
