---
name: gopdf-web-locale-messages
description: >-
  Maintains next-intl JSON message bundles for the GoPDF web app (apps/web/messages).
  The monorepo CLI package @gopdf/locale-cli provides gopdf-locale sync|prune; run prune
  after removing keys from en-US.json and sync to fill missing keys from English. Covers
  translating locales while preserving ICU MessageFormat and placeholders, and verifying
  parity. Use when editing translations, locale keys, i18n strings, messages/*.json,
  gopdf-locale, @gopdf/locale-cli, or multilingual UI copy for @gopdf/web.
---

# GoPDF web locale messages (next-intl)

## Scope

- **Slug registry**: `apps/web/lib/toolSlugRegistry.json` — add every new `/tools/[slug]` here first (`pnpm check:i18n` reads this file).
- **Source of truth**: `apps/web/messages/en-US.json` — add, rename, or remove keys here first.
- **Supported locales** (must have a matching `*.json`): defined in `packages/i18n/src/locales.ts` (`zh-CN`, `zh-TW`, `ja`, `ko`, `en-US`, `en-GB`, `en-CA`, `fr`, `es`, `de`, `ru`).
- **App**: `apps/web` (`@gopdf/web`), Next.js App Router + `next-intl`.

## CLI (monorepo)

**Package:** `packages/locale-cli` (`@gopdf/locale-cli`). **Binary:** `gopdf-locale`.

Implementation lives in the workspace package so it can be **reused or copied** into another repo (see `packages/locale-cli/lib/`). `@gopdf/web` depends on it and exposes npm scripts with `cwd` = `apps/web` (default messages dir = `./messages`).

From repo root:

```bash
pnpm --filter @gopdf/web messages:sync
pnpm --filter @gopdf/web messages:prune
```

Direct CLI (any cwd; pass `--messages-dir` or `MESSAGES_DIR`):

```bash
pnpm exec gopdf-locale sync --messages-dir=apps/web/messages
pnpm exec gopdf-locale prune --messages-dir=apps/web/messages
```

| Command | Purpose |
|---------|---------|
| `gopdf-locale sync` | Deep-merges **missing** keys from `en-US.json` into every other `messages/*.json`. **Existing translations are not overwritten**; new paths get English text until translated. |
| `gopdf-locale prune` | Deletes keys in other locales that **no longer exist** in `en-US.json`. **Does not** read or write `en-US.json`. |

### `gopdf-locale prune` (behavior)

Use this when **`en-US.json` has fewer or different keys** than before (removed section, renamed path, flattened tree). Locales otherwise keep **orphan keys** forever; next-intl may ignore them, but they confuse diffs and translators.

1. Loads `messages/en-US.json` as the shape template.
2. For each `messages/*.json` **except** `en-US.json`, walks the locale object recursively:
   - If a key exists in the locale but **not** in `en-US` at the same path, **delete** that key from the locale.
   - If both sides are nested objects, recurse into children.
3. Writes each locale file back with `JSON.stringify(..., null, 2)` and a trailing newline.

**Does not:** add keys, change English, or merge translations. For new keys from English, run **sync** after editing `en-US.json`.

**Safety:** Overwrites every non–`en-US` locale file in `messages/`. Review `git diff` after running.

### Sync vs prune order

| Situation | Run |
|-----------|-----|
| Added keys only in `en-US.json` | **sync** (then translate) |
| Removed or renamed keys in `en-US.json` | **prune** (then translate any new paths if you also added keys: **sync** first to fill missing, or **sync** then **prune** depending on edits — if you both add and remove, edit `en-US` once, then **sync** then **prune** so orphans are removed and new paths get English fallbacks) |
| Both add and remove | **sync** then **prune** (sync adds missing English; prune removes keys absent from current `en-US`) |

### Typical workflows

1. **New copy added in English**  
   Update `en-US.json` → **sync** → translate new strings in each non-English locale (or leave English until translated).

2. **Keys removed or moved in English**  
   Update `en-US.json` → **prune** so other locales do not keep dead keys.

3. **Add and remove keys in one edit**  
   Finalize `en-US.json` → **sync** → **prune** → translate new strings → `pnpm test`.

4. **Full locale pass**  
   Ensure structure matches `en-US.json` (same nested keys). Replace string values with human translations; do not invent new keys on a single locale file.

## Translation rules (must preserve)

1. **Placeholders** — Copy names and braces exactly: `{brand}`, `{count}`, `{amount}`, `{percent}`, `{degrees}`, `{size}`, `{page}`, `{n}`, `{current}`, `{total}`, `{name}`, `{progress}`, `{pageToken}`, `{totalToken}`, etc. Never rename or drop them.

2. **ICU MessageFormat** — Keep `plural`, `select`, and inner `{variable}` blocks structurally valid. Examples:
   - English often uses `one` / `other`.
   - Spanish and French typically use `one` / `other`.
   - Russian needs `one` / `few` / `many` / `other` for correct plural categories; align wording with each branch.

3. **Header/footer tokens** — Strings that explain tokens must keep `{pageToken}` and `{totalToken}` (the app passes values that map to real page labels). Do not substitute `{page}` / `{total}` inside those *documentation* strings unless the source English already does.

4. **Regional English** — `en-GB` may use British spelling/wording; `en-CA` may mirror `en-US` if product choice is to keep North American English for Canada.

## Verification

1. **Structural parity** — Every **string leaf** path in `en-US.json` should exist in each locale file (and vice versa after prune). Optional check:

```bash
cd apps/web && python3 <<'PY'
import json
from pathlib import Path

def leaves(obj, prefix=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            p = f"{prefix}.{k}" if prefix else k
            yield from leaves(v, p)
    else:
        yield prefix, type(obj).__name__

def leaf_paths_strings(obj):
    return {p for p, t in leaves(obj) if t == "str"}

base = Path("messages")
en = json.loads((base / "en-US.json").read_text(encoding="utf-8"))
en_paths = leaf_paths_strings(en)
for name in sorted(base.glob("*.json")):
    if name.name == "en-US.json":
        continue
    loc = json.loads(name.read_text(encoding="utf-8"))
    lp = leaf_paths_strings(loc)
    print(name.name, "missing", len(en_paths - lp), "extra", len(lp - en_paths))
PY
```

2. **Automated tests** — `@gopdf/i18n` Vitest checks every `locales` entry has `messages/{locale}.json`, string leaf paths match `en-US`, ICU-style placeholder names match English per leaf, and header/footer token strings still contain `{pageToken}` / `{totalToken}`.

```bash
pnpm test
# or
pnpm --filter @gopdf/i18n test
```

Coverage (Vitest + c8): `pnpm test:coverage` (runs `@gopdf/i18n` and `@gopdf/locale-cli`). HTML reports under each package’s `coverage/` directory.

3. **Build** — After edits:

```bash
pnpm --filter @gopdf/web build
```

## Anti-patterns

- Copying one non-English locale wholesale into another (e.g. German text inside `es.json`).
- Running **sync** expecting it to **translate** — it only fills **missing** keys with English.
- Running **prune** expecting it to **add** keys — use **sync** for that; **prune** only removes orphans.
- Skipping **prune** after deleting keys from `en-US.json` — leaves stale keys in `de.json`, `fr.json`, etc.
- Editing only `fr.json` with new keys but not updating `en-US.json` — breaks single-source-of-truth.
- Adding a tool slug without updating `toolSlugRegistry.json` — `check:i18n` will not scan the new tool.

## New tool translations

Use the **`i18n-sync`** skill (`.claude/skills/i18n-sync/SKILL.md`): spec file + `translate_locales.js` for all 11 locales. `messages:sync` alone only copies English.

## Related paths

- Slug registry: `apps/web/lib/toolSlugRegistry.json`

- Messages: `apps/web/messages/*.json`
- CLI package: `packages/locale-cli` (`gopdf-locale` binary)
- Locale list: `packages/i18n/src/locales.ts`
- Routing: `packages/i18n/src/routing.ts`
