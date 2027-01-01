---
name: i18n-sync
description: >-
  Mandatory workflow when adding or changing @gopdf/web tool UI strings. Covers
  toolSlugRegistry.json, spec files, translate_locales.js, all 11 locales, and
  check:i18n. Use for new tools, ToolPages/ToolsCatalog/Tools keys, messages/*.json,
  MISSING_MESSAGE errors, or any next-intl copy change.
---

# i18n-sync — new tool & locale workflow

**Never edit only `en-US.json` or a single locale.** A missing key crashes SSR for foreign users (`MISSING_MESSAGE`).

## Single sources of truth

| File | Role |
|------|------|
| `apps/web/lib/toolSlugRegistry.json` | URL slug → camelCase message key (used by app **and** `pnpm check:i18n`) |
| `apps/web/messages/en-US.json` | English message tree shape |
| `.claude/skills/i18n-sync/specs/<feature>.json` | Translations injected into all 11 locales |

## New tool checklist (do all steps)

### 1 — Register slug

Add `"my-tool-slug": "myToolKey"` to **`apps/web/lib/toolSlugRegistry.json`**.

Also wire the tool in app code (Header, home grid, `toolSlugToMessageKey` tests, smoke e2e). No duplicate map elsewhere — registry JSON is canonical.

### 2 — English keys in `en-US.json`

Minimum for every tool with message key `myToolKey`:

```
Tools.myToolKey
ToolsCatalog.myToolKey.title
ToolsCatalog.myToolKey.homeDesc
ToolsCatalog.myToolKey.pageDesc
ToolPages.myToolKey.*   (every key used in page.tsx)
```

### 3 — Write translation spec

Create `.claude/skills/i18n-sync/specs/<feature>.json`:

```json
{
  "*": {
    "Tools.myToolKey": "English nav label",
    "ToolsCatalog.myToolKey.title": "English title",
    "ToolsCatalog.myToolKey.homeDesc": "English home blurb",
    "ToolsCatalog.myToolKey.pageDesc": "English page meta",
    "ToolPages.myToolKey.actionLabel": "English action"
  },
  "de": { "Tools.myToolKey": "…", "ToolsCatalog.myToolKey.title": "…" },
  "zh-CN": { "Tools.myToolKey": "…", "ToolsCatalog.myToolKey.title": "…" }
}
```

Rules:
- `"*"` = English fallback for **all** 11 locales
- Locale blocks (`de`, `zh-CN`, …) **override** `"*"` for that locale only
- Dot paths, deeply merged — `ToolPages.myTool.pageDesc` not nested JSON in spec
- Preserve ICU placeholders exactly: `{current}`, `{total}`, `{page}`, etc.

Locales: `de`, `en-CA`, `en-GB`, `en-US`, `es`, `fr`, `ja`, `ko`, `ru`, `zh-CN`, `zh-TW`

### 4 — Inject translations (required)

```bash
node .claude/skills/i18n-sync/scripts/translate_locales.js \
  .claude/skills/i18n-sync/specs/<feature>.json
```

Expect: `Updated 11/11 locale files`. **Committing without this step leaves English-only or missing keys.**

Optional structural sync after English-only edits:

```bash
pnpm --filter @gopdf/web messages:sync   # fill missing keys from en-US (English)
pnpm --filter @gopdf/web messages:prune  # remove orphans after key deletion
```

`sync` does **not** translate — use the spec + `translate_locales.js` for real translations.

### 5 — Verify (all must pass)

```bash
pnpm check:i18n                    # ToolsCatalog + Tools for every registered slug
pnpm --filter @gopdf/i18n test     # full leaf parity vs en-US, ICU placeholders
pnpm --filter @gopdf/web build
```

Spot-check: open `/zh-CN` home and tool page — no console `MISSING_MESSAGE`.

## Changing existing copy

1. Edit `en-US.json` (or spec `"*"` entry)
2. Update spec locale blocks for non-English strings
3. Re-run `translate_locales.js` on the spec
4. If keys removed from en-US: `pnpm --filter @gopdf/web messages:prune`
5. Run step 5 verify commands

## Anti-patterns

| Don't | Why |
|-------|-----|
| Add slug only to `toolSlugToMessageKey.ts` | Scan uses `toolSlugRegistry.json`; pre-commit will miss keys |
| Run only `messages:sync` | Fills English, not zh-CN/de/… translations |
| Skip spec for "small" tools | Same 4 namespaces required; home page needs ToolsCatalog |
| Trust `check:i18n` alone for ToolPages | It checks catalog keys; `@gopdf/i18n` parity catches ToolPages gaps |

## Scripts

| Script | Purpose |
|--------|---------|
| `.claude/skills/i18n-sync/scripts/translate_locales.js <spec>` | Merge spec into all 11 locale JSON files |
| `pnpm check:i18n` | `scripts/scan-i18n-gaps.mjs` — registry slugs × Tools/ToolsCatalog |
| `pnpm --filter @gopdf/web messages:sync\|prune` | Structural parity via `@gopdf/locale-cli` |

## Related skill

`gopdf-web-locale-messages` — ICU rules, sync/prune details, placeholder conventions.

## RFC tool workflow

Every **tool RFC** (see completed `0024`, `0025`, `0071`) must ship in one pass:

| Step | Deliverable |
|------|-------------|
| RFC | `.spec/rfc/completed/00XX-<slug>.md` with `[x]` success criteria |
| Registry | `apps/web/lib/toolSlugRegistry.json` |
| Logic | `packages/*/src/...` + `apps/web/lib/tools/*.ts` re-export |
| UI | `apps/web/app/[locale]/tools/<slug>/page.tsx`, Header, home, smoke e2e |
| i18n spec | `.claude/skills/i18n-sync/specs/<feature>.json` → `translate_locales.js` (11 locales) |
| Tests | package unit tests + e2e spec |
| Verify | `pnpm check:i18n`, `@gopdf/i18n test`, web build |

**Never** mark an RFC complete without step 5 (translated spec injection). `messages:sync` ≠ translation.
