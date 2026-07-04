# scripts/

Release-only scripts live here. All other monorepo dev tooling has moved to CLI packages.

## Release (`scripts/`)

| Script | Command | Purpose |
|--------|---------|---------|
| `publish.mjs` | `pnpm release:patch` / `minor` / `major` | Bump workspace versions, validate, commit, tag, push |
| `lib/release-version.mjs` | (imported by publish) | Semver bump helpers |

## Locale / i18n (`@gopdf/locale-cli`)

Binary: **`gopdf-locale`** — root alias: **`pnpm locale`**

| Command | Root alias | Purpose |
|---------|------------|---------|
| `gopdf-locale sync` | `pnpm locale sync` | Merge missing keys from `en-US.json` into other locales |
| `gopdf-locale prune` | `pnpm locale prune` | Remove stale keys not in `en-US.json` |
| `gopdf-locale translate <spec.json>` | `pnpm locale translate …` | Apply i18n spec to all 11 locale files |
| `gopdf-locale check` | `pnpm check:i18n` | Scan for missing registry/spec keys |

Implementation: `packages/locale-cli/src/` (TypeScript, Vite → `dist/cli.mjs`)

Build: `pnpm --filter @gopdf/locale-cli build` (also runs on `pnpm install` via `prepare`)

## Monorepo dev / PDF (`@gopdf/pdf-cli`)

Binary: **`gopdf-pdf`** — root alias: **`pnpm pdf`**

| Command | Root alias | Purpose |
|---------|------------|---------|
| `gopdf-pdf check-deps` | `pnpm check:deps` | Verify package.json declares all imports |
| `gopdf-pdf review` | `pnpm review:changes` | Pre-push code review gate |
| `gopdf-pdf validate` | `pnpm validate` | deps + i18n + test + lint + build |
| `gopdf-pdf diag <file.pdf>` | `pnpm pdf diag …` | PDF structural diagnostic |

Legacy alias: **`pdf-diag`** → `packages/pdf-cli/dist/diag.mjs`

Implementation: `packages/pdf-cli/src/` (TypeScript, Vite multi-entry → `dist/cli.mjs` + `dist/diag.mjs`)

Build: `pnpm --filter @gopdf/pdf-cli build` (also runs on `pnpm install` via `prepare`)

## Migration notes

Former `scripts/` files and their new homes:

- `scan-i18n-gaps.mjs` → `packages/locale-cli/src/check.ts`
- `check-package-deps.mjs` → `packages/pdf-cli/src/check-deps.ts`
- `review-changes.mjs` → `packages/pdf-cli/src/review.ts`
- `.claude/skills/i18n-sync/scripts/translate_locales.js` → `packages/locale-cli/src/translate.ts` (thin wrapper kept in skills for backward compat)

Tests live in each CLI package's `test/` directory (Vitest + TypeScript).
