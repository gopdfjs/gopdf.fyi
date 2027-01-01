# RFC 0071 - Tool slug i18n registry & scan parity

- **Status**: Implemented
- **Author**: Cursor
- **Date**: 2026-07-03
- **Completed**: 2026-07-03

## 1. Problem

RFC 0024 / 0025 shipped with full locale specs, but `scripts/scan-i18n-gaps.mjs` (`pnpm check:i18n`) used a **duplicate hard-coded** slug map that omitted `pdf-to-excel` and `pdf-to-ppt`. Pre-commit passed while `zh-CN` home crashed with:

`MISSING_MESSAGE: ToolsCatalog.pdfToPpt.title`

Root cause: two sources of truth (`toolSlugToMessageKey.ts` vs scan script) drifted.

## 2. Objective

Single registry for tool slugs; `check:i18n` and app code read the same file. Document mandatory i18n workflow in `i18n-sync` skill so every new tool RFC includes translated locales, not English-only `messages:sync`.

## 3. Solution

| Artifact | Role |
|---|---|
| `apps/web/lib/toolSlugRegistry.json` | Canonical slug → camelCase message key |
| `apps/web/lib/toolSlugToMessageKey.ts` | Re-exports registry for app |
| `scripts/scan-i18n-gaps.mjs` | Reads registry JSON for required `Tools` / `ToolsCatalog` keys |
| `.claude/skills/i18n-sync/SKILL.md` | New-tool checklist: registry → spec → `translate_locales.js` → verify |
| `.claude/skills/i18n-sync/specs/_template.json` | Spec template for new tools |
| `scripts/__tests__/scan-i18n-gaps.test.mjs` | Asserts scan uses registry (no inline slug map) |

## 4. New tool RFC workflow (required for tool RFCs)

When implementing any tool RFC (0024-style):

1. **RFC** — draft in `.spec/rfc/`, implement, move to `.spec/rfc/completed/` with success criteria checked.
2. **Registry** — add slug to `toolSlugRegistry.json`.
3. **Package** — pure logic in `packages/*`, thin re-export in `apps/web/lib/tools/`.
4. **UI** — `apps/web/app/[locale]/tools/<slug>/page.tsx`, Header + home grid + smoke e2e.
5. **i18n** — spec under `.claude/skills/i18n-sync/specs/<feature>.json` with `"*"` + per-locale translations; run:
   ```bash
   node .claude/skills/i18n-sync/scripts/translate_locales.js .claude/skills/i18n-sync/specs/<feature>.json
   ```
   Do **not** rely on `messages:sync` alone (English fallback only).
6. **Verify**:
   ```bash
   pnpm check:i18n
   pnpm --filter @gopdf/i18n test
   pnpm --filter @gopdf/web build
   ```

## 5. Success criteria

- [x] `toolSlugRegistry.json` is sole slug map for app + scan
- [x] `pdf-to-excel` and `pdf-to-ppt` covered by `pnpm check:i18n`
- [x] `i18n-sync` skill documents full workflow + anti-patterns
- [x] Regression test prevents re-introducing inline slug map in scan script
- [x] `gopdf-web-locale-messages` skill cross-links registry + `i18n-sync`

## 6. Non-goals

- Auto-generating specs from `page.tsx` (future)
- Replacing `@gopdf/i18n` leaf-parity tests (still required for `ToolPages.*`)
