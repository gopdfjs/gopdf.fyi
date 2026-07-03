@AGENTS.md

## URL routing (next-intl)

All app routes live under **`app/[locale]/`**. Locale segment appears **once** in the path.

**Pattern:** `/{locale}/tools/{tool}`

| Example | Valid? |
|---------|--------|
| `/en-US/tools/sign` | yes |
| `/zh-CN/tools/edit` | yes |
| `/en-US/en/tools/sign` | **no** — double locale / extra `/en` |
| `/en/tools/sign` | **no** — `en` is not a locale; use `en-US`, `en-GB`, or `en-CA` |

**Locales** (from `packages/i18n/src/locales.ts`): `zh-CN`, `zh-TW`, `ja`, `ko`, `en-US`, `en-GB`, `en-CA`, `fr`, `es`, `de`, `ru`. Default: `en-US`.

**Local dev:** `http://localhost:3000/en-US/tools/sign`

When linking or navigating, use next-intl helpers from `@gopdf/i18n` — do not hand-build paths like `/${locale}/en/tools/...`.

## Package architecture

Split by **function** (what the code does), one module per concern — not vague names like `ops`, `tools`, or `core`.

```
packages/
  browser-files/  @gopdf/browser-files  — File → ArrayBuffer in the browser
  document/       @gopdf/document         — pdf-lib mutations (merge, split, protect, sign, …)
  page-render/    @gopdf/page-render      — pdf.js worker, load, canvas render, PdfDocument types
  annotate/       @gopdf/annotate         — Fabric/edit annotations on PDF pages
  shrink/         @gopdf/shrink           — compress / reduce PDF size
  extract/        @gopdf/extract          — pdfToJpg, extractImages, pdfToWord, ocr
  inspect/        @gopdf/inspect          — PDF structure analysis (understand)
  author/         @gopdf/author           — htmlToPdf, markdownToPdf
  diff/           @gopdf/diff             — visual + text compare (uses page-render)
  component/      @gopdf/component       — generic React for PDF (no Tailwind); context, hooks, unstyled PDF UI
  i18n/           @gopdf/i18n
```

Run `pnpm check:deps` after splitting or moving code — each package must declare every external import (Next resolves per-package, not hoisted like Vitest).

## Component placement (React)

Two rules — **never mix Tailwind into `@gopdf/component`**.

### Rule 1 — `@gopdf/component`

Generic **React components designed for PDF** live here: context/providers, hooks, unstyled or `style={}` primitives, headless PDF UI that could ship outside this Next app.

- **Allowed:** `@gopdf/i18n`, `@gopdf/page-render`, `@gopdf/browser-files`, other `@gopdf/*` logic packages as needed.
- **Forbidden:** Tailwind / `className` utility strings, `@source` hacks, importing from `apps/web`.

### Rule 2 — `apps/web/app/components/`

Anything that uses **Tailwind** lives here: layout chrome (Header, Footer, Modal, ToolShell, DropZone), tool shells, thumbnails, workbenches, marketing UI.

Tailwind is scanned from `apps/web` only. Do **not** put Tailwind class strings in workspace packages.

Web may **wrap** `@gopdf/component` exports with styled shells:

```ts
// apps/web/app/components/AuthProvider.tsx
export { AuthProvider, useAuth } from "@gopdf/component";
```

PDF thumbnails (`PageThumbnail`, `PageSelector`, `FileThumbnail`) use Tailwind + `@/lib/pdfWorker` → **`apps/web/app/components/`**.

## Import rules (Next.js app)

Three layers. **Never skip a layer.**

### 1. Tool pages → `@/lib/tools/*` only

```ts
import { mergePdfs } from "@/lib/tools/merge";
import { ocrPdf } from "@/lib/tools/ocr";
```

`apps/web/lib/tools/*.ts` are **thin re-exports** to `@gopdf/*` packages. Pages do **not** import `@gopdf/*` directly.

### 2. pdf.js in the app → `@/lib/pdfWorker` only

```ts
import { pdfjs } from "@/lib/pdfWorker";
```

`apps/web/lib/pdfWorker.ts` is the **only** web entry to `@gopdf/page-render`.

**Forbidden in app code:**

```ts
await import("@gopdf/page-render")   // NO
await import("@/lib/pdfWorker")        // NO — use static import
import { pdfjs } from "@gopdf/page-render"  // NO in pages/components
```

### 3. Workspace packages — static imports only

Inside `packages/*`, import siblings and npm deps at the top of the file:

```ts
import { pdfjs } from "@gopdf/page-render";
import { readFileAsArrayBuffer } from "@gopdf/browser-files";
```

**Forbidden:** `await import("@gopdf/…")`, `import("@gopdf/…")` — static only.

### 4. No dynamic `import()` in app or package source

Use **static** `import` everywhere. The only exception is `apps/web/i18n/request.ts` locale JSON loading (next-intl requirement).

| Tool pages | Package (via `@/lib/tools/*`) |
|---|---|
| merge, split, rotate, … | `@gopdf/document` |
| edit, fabric annotations | `@gopdf/annotate` |
| compress | `@gopdf/shrink` |
| pdfToJpg, ocr, pdfToWord, … | `@gopdf/extract` |
| understand | `@gopdf/inspect` |
| html/markdown to PDF | `@gopdf/author` |
| compare | `@gopdf/diff` |
