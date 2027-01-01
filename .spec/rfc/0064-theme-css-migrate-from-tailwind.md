# RFC 0064 — Migrate from Tailwind to Theme / Branding CSS

- **Status**: Proposed
- **Author**: (team)
- **Date**: 2026-07-03

## 1. Objective

Replace Tailwind utility classes with **explicit theme + branding CSS** so styling no longer depends on build-time source scanning. PDF React components in `@gopdf/component` stay unstyled; all visual chrome lives in `apps/web` as normal CSS.

## 2. Problem (why Tailwind is the wrong fit here)

Tailwind is a **CSS compiler fed by string analysis** of TS/JS files. In a monorepo:

- Classes in `packages/*` are invisible unless `@source` or duplication hacks are added.
- Thin re-exports contain zero class strings → styles silently missing (`p-12`, `aspect-*`).
- Dynamic `className` composition is hard to statically analyze.
- Styling is coupled to **where the file lives**, not what it renders.

We already enforce: Tailwind only in `apps/web/app/components/`. That fixes symptoms but keeps the bad model — CSS still requires a JS parser to exist at runtime.

**Design principle for the migration:** CSS should be **declarative and loadable** without scanning application code.

## 3. Goals

| Goal | Detail |
|---|---|
| **No content scan for styles** | Import a stylesheet; browser applies it. Optional CSS Modules for component scope. |
| **Single brand source of truth** | Orange GoPDF theme (`#f97316`, etc.) as CSS custom properties — one file, documented tokens. |
| **Monorepo-safe components** | `@gopdf/component` = PDF React logic, zero presentation. Web wraps with classes from our theme. |
| **Incremental migration** | Tailwind and theme CSS can coexist briefly; remove Tailwind only when coverage is complete. |
| **Same visual design** | Pixel-parity with current UI is acceptable; redesign is out of scope. |

## 4. Non-goals

- Replacing React or Next.js
- Moving styled UI back into `@gopdf/component`
- Adopting another compile-time utility framework (Panda, UnoCSS) — same scan problem
- Dark mode / multi-theme (v2; structure should allow it)

## 5. Proposed architecture

```
apps/web/
  app/
    globals.css              ← entry: @import tokens + base + components (no tailwindcss)
  styles/
    tokens.css               ← :root brand variables (colors, spacing, radii, shadows)
    base.css                 ← reset-ish, body, typography
    components/              ← one file per UI pattern (BEM or semantic names)
      drop-zone.css
      tool-shell.css
      header.css
      modal.css
      thumb-card.css
      ...
    utilities.css            ← tiny set of opt-in helpers (.stack, .sr-only) — NOT tailwind-scale
  app/components/
    DropZone.tsx             ← className="gopdf-drop-zone" (+ optional DropZone.module.css)
```

### 5.1 Theme tokens (`styles/tokens.css`)

Migrate existing `@theme inline` values from `globals.css`:

```css
:root {
  /* Brand */
  --gopdf-color-brand: #f97316;
  --gopdf-color-brand-dark: #ea580c;
  --gopdf-color-brand-light: #fff7ed;

  /* Surfaces */
  --gopdf-color-bg: #ffffff;
  --gopdf-color-bg-muted: #f9fafb;
  --gopdf-color-fg: #171717;
  --gopdf-color-fg-muted: #6b7280;

  /* Layout */
  --gopdf-radius-sm: 0.5rem;
  --gopdf-radius-lg: 1rem;
  --gopdf-radius-xl: 1.5rem;
  --gopdf-shadow-card: 0 20px 25px -5px rgb(0 0 0 / 0.1);

  /* Tool shell */
  --gopdf-tool-shell-max-width: 48rem;
  --gopdf-drop-zone-padding: 3rem;
}
```

All component CSS references `var(--gopdf-*)` — rebrand = edit one file.

### 5.2 Component CSS naming

Use **stable semantic class names** prefixed to avoid collisions:

| Pattern | Example class | Replaces (Tailwind) |
|---|---|---|
| Drop zone | `.gopdf-drop-zone` | `border-dashed p-12 rounded-xl …` |
| Tool shell | `.gopdf-tool-shell`, `.gopdf-tool-shell__card` | `min-h-[calc(...)] rounded-3xl p-8 md:p-12` |
| Thumb card | `.gopdf-thumb-card` | `aspect-[3/4] rounded-xl border …` |
| Primary button | `.gopdf-btn`, `.gopdf-btn--brand` | `bg-brand hover:bg-brand-dark py-4 rounded-2xl …` |
| Header | `.gopdf-header`, `.gopdf-nav-dropdown` | sticky header utilities |

Optional **CSS Modules** (`DropZone.module.css`) where encapsulation helps; still imported as real CSS — no string scan.

### 5.3 Entry stylesheet

```css
/* apps/web/app/globals.css — target end state */
@import "../styles/tokens.css";
@import "../styles/base.css";
@import "../styles/components/index.css";
@import "../styles/utilities.css";
```

Remove `@import "tailwindcss"` and `@tailwindcss/postcss` from the pipeline when migration completes.

### 5.4 `@gopdf/component` (unchanged rule)

- Generic PDF React components, **no** Tailwind, **no** `gopdf-*` classes required in the package.
- Web passes `className` from outside or wraps with themed shells.

## 6. Migration strategy (phased)

### Phase 0 — Foundation (1 PR)

- [ ] Add `apps/web/styles/` with `tokens.css`, `base.css`, empty `components/index.css`
- [ ] Import alongside Tailwind in `globals.css` (both active)
- [ ] Document tokens in RFC / CLAUDE.md cross-link
- [ ] Add `scripts/lint-no-tailwind-in-packages.mjs` — fail CI if `className=` + utility patterns appear under `packages/` (except tests)

### Phase 1 — Shared components (1–2 PRs)

Convert high-traffic, high-bug surface first (these broke during the Tailwind/monorepo incident):

- [ ] `DropZone.tsx` → `.gopdf-drop-zone`
- [ ] `ToolShell.tsx` → `.gopdf-tool-shell`
- [ ] `FileThumbnail.tsx`, `PageSelector.tsx` → `.gopdf-thumb-card` (use `aspect-ratio: 3/4` in CSS, delete `thumbnailLayout.ts` inline hack)
- [ ] `DownloadButton.tsx` → `.gopdf-btn--success`
- [ ] Visual check: rotate, merge, split pages

### Phase 2 — Layout chrome (1 PR)

- [ ] `Header.tsx`, `Footer.tsx`, `Modal.tsx`, `LanguagePicker.tsx`, `BuyMeCoffeeButton.tsx`

### Phase 3 — Tool pages (batched by traffic)

- [ ] Home, pricing, auth pages
- [ ] Tool pages (~25) — grep `className=` per file, extract repeated patterns into `styles/components/` or shared partials
- [ ] Compare viewer, edit canvas, understand-pdf dashboards (largest class counts)

### Phase 4 — Remove Tailwind

- [ ] Delete `tailwindcss`, `@tailwindcss/postcss` from `apps/web/package.json`
- [ ] Remove `postcss.config.mjs` Tailwind plugin (or entire file if unused)
- [ ] Strip remaining utility classes; grep for `\b(bg|text|p|m|flex|grid|rounded|border)-` in `apps/web`
- [ ] Update CLAUDE.md: Rule 2 becomes “styled UI uses `apps/web/styles/` + `app/components/`”, not Tailwind
- [ ] E2E smoke on top 5 tools

## 7. Alternatives considered

| Option | Verdict |
|---|---|
| **Keep Tailwind + `@source` per package** | Rejected — fragile, already caused production UI collapse |
| **Panda CSS / vanilla-extract** | Rejected — same static analysis model |
| **Styled-components** | Rejected — runtime cost, SSR complexity |
| **Full CSS Modules everywhere** | Acceptable — use where colocation helps; global semantic classes for layout chrome |
| **Plain global CSS + tokens** | **Chosen default** — simplest mental model, no scan |

## 8. Risks

| Risk | Mitigation |
|---|---|
| Large one-time diff | Phased migration; Tailwind coexistence during Phases 0–3 |
| Class name collisions | Mandatory `gopdf-` prefix |
| Responsive layouts | Use standard `@media` in component CSS files, not `sm:` utilities |
| Developer habit (utilities) | Lint rule blocking new Tailwind in migrated files; RFC checklist |
| Bundle size grows vs Tailwind purge | Accept modest CSS size (~20–40 KB gzip) for predictability; audit with `vite-bundle-visualizer` if needed |

## 9. Success criteria

- [ ] Zero `@import "tailwindcss"` in repo
- [ ] No build step scans TS for CSS generation
- [ ] `@gopdf/component` has no `className` with utility patterns
- [ ] Drop zone, tool shell, merge grid match pre-migration layout (manual + Playwright)
- [ ] Rebrand test: change `--gopdf-color-brand` only → header + buttons update globally

## 10. Open questions

1. **CSS Modules vs global semantic classes** for tool pages — recommend global semantic for shared patterns, modules only for one-off complex widgets (edit canvas).
2. **Container queries** — needed for compare viewer? Evaluate in Phase 3.
3. **Keep Geist via Next font** — yes; wire `--gopdf-font-sans` in `base.css`.

## 11. References

- Incident: `apps/web/app/components` symlink → `@gopdf/component` re-exports → missing `p-12`, collapsed DropZone (2026-07-03)
- CLAUDE.md — Component placement rules (Rule 1 / Rule 2)
- Current tokens: `apps/web/app/globals.css`
