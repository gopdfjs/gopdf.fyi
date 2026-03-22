---
name: I18n Locale Parity & Synchronization
description: Strict workflow for ensuring every new UI string is universally translated across all supported languages.
---

# Critical Requirement

When adding any frontend copy that uses `next-intl` (e.g. `useTranslations`), you are **STRICTLY FORBIDDEN** from only updating one or two locale files. A single missing key throws a fatal `MISSING_MESSAGE` SSR crash for any foreign user.

The app is localized into exactly **11 locales** in `/Volumes/ORICO/ws/prj/systembug/ilovepdf/apps/web/messages/`:

| File | Language |
|---|---|
| `de.json` | German |
| `en-CA.json` | English – Canada |
| `en-GB.json` | English – UK |
| `en-US.json` | English – US |
| `es.json` | Spanish |
| `fr.json` | French |
| `ja.json` | Japanese |
| `ko.json` | Korean |
| `ru.json` | Russian |
| `zh-CN.json` | Simplified Chinese |
| `zh-TW.json` | Traditional Chinese |

---

# Workflow: Adding New Keys

## Step 1 — Write a spec file

Create a JSON spec file under `.agents/skills/i18n-sync/specs/<feature-name>.json`.

**Format:** Each top-level key is a locale code (or `"*"` for all locales). Values are objects with **dot-separated key paths** as keys and translated strings as values.

- `"*"` entries are applied to ALL locales as the default/fallback.
- Locale-specific entries override the `"*"` default for that locale.
- Key paths may use any depth, e.g. `"ToolPages.pdfToWord.convertingPage"`.

**Example:**
```json
{
  "*": {
    "ToolPages.myTool.actionLabel": "Process File"
  },
  "de": {
    "ToolPages.myTool.actionLabel": "Datei verarbeiten"
  },
  "zh-CN": {
    "ToolPages.myTool.actionLabel": "处理文件"
  }
}
```

## Step 2 — Run the injection script

```bash
# // turbo
node .agents/skills/i18n-sync/scripts/translate_locales.js \
  .agents/skills/i18n-sync/specs/<feature-name>.json
```

The script will deeply merge the spec into all 11 locale files and print a summary.

## Step 3 — Verify

```bash
pnpm tsc --noEmit
```

Confirm zero type errors. Optionally test by navigating to a non-English locale in the browser.

---

# Script Reference

**`scripts/translate_locales.js`** — General-purpose injection CLI.
- Args: path to a spec JSON file (see format above)
- Reads all 11 locale files, deeply merges key paths, writes back atomically

**`scripts/sync_locales.js`** — English-only structural parity tool.
- Use this when you only need English fallbacks to pass a build check
