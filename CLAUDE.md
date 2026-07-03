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
  redact/         @gopdf/redact           — secure PDF redaction (raster flatten)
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
| redact | `@gopdf/redact` |

## Golden rules — RFC & features

**Read before any RFC or new tool.** Violations have shipped broken locales and false-green `check:i18n`.

### RFC workflow

1. **Design first** — Expand the RFC in `.spec/rfc/00XX-*.md` to the same depth as completed **0024** / **0025** / **0026** (package placement, data model, pipeline, UI, i18n key list, tests, success criteria) **before** writing feature code.
2. **Status** — Keep `Proposed` / `Draft` until § success criteria are all `[x]` and verified. Then move to `.spec/rfc/completed/` with `Completed` date.
3. **§13 = ship list** — Everything in the parent RFC success criteria (§13) **must be implemented** in that RFC’s task. Do **not** punt §13 items to sibling RFCs or leave them unbuilt.
4. **Bigger work → full sibling RFC** — Features **out of scope** for the current RFC (too large, different tool, later milestone) get a **separate numbered RFC** at the **same depth** as 0024–0026 (not a stub). Example: 0026 → 0072–0075 are real specs, not “Out of scope for 0026” one-pagers.
5. **No TBD / no defer in prose** — Never end an RFC with “follow-up”, “future”, or `TBD`. Link sibling RFCs from § “Follow-up RFCs” only when they are **fully written** or explicitly **not** part of §13.
6. **No scope creep in parent** — Do not add §13 items mid-implementation without updating the RFC first. Do not create sibling RFC files just to avoid writing design or code for work that belongs in the parent.

**Anti-patterns (never again):**
- Stub sibling RFC (`0076-foo.md` with 10 lines) instead of designing in parent or writing a full sibling.
- Listing batch / xref / password in §15 “follow-up” while §13 says single-file only — either §13 includes them and you build them, or §15 points to a **full** sibling RFC and they stay out of §13.
- Shipping code + registry without `translate_locales.js` → 11 locales (see RFC 0071).

### New tool implementation (after RFC approved)

Match completed tool RFCs + **RFC 0071**:

| Step | Deliverable |
|------|-------------|
| Registry | `apps/web/lib/toolSlugRegistry.json` — single slug map (app + `pnpm check:i18n`) |
| Logic | `packages/<domain>/` pure functions + Vitest |
| Web | `apps/web/lib/tools/<name>.ts` re-export; `app/[locale]/tools/<slug>/page.tsx` |
| Wire | Header group, `HOME_TOOL_SLUGS`, smoke e2e slug list |
| i18n | `.claude/skills/i18n-sync/specs/<feature>.json` → `node .claude/skills/i18n-sync/scripts/translate_locales.js …` (**11 locales**). `messages:sync` alone is **English only** — not sufficient. |
| Verify | `pnpm check:i18n` · `pnpm --filter @gopdf/i18n test` · `pnpm --filter @gopdf/web build` |

Skills: `.claude/skills/i18n-sync/SKILL.md`, `.claude/skills/gopdf-web-locale-messages/SKILL.md`.

### Commits

Do not mark RFC complete or commit a tool without i18n spec applied and registry updated. Pre-commit runs `check:i18n` — registry must list every new slug or foreign locales crash at runtime (`MISSING_MESSAGE`).
