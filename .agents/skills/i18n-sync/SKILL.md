---
name: I18n Locale Parity & Synchronization
description: Strict workflow for ensuring every new UI string is universally translated across all supported languages.
---

# Critical Requirement
When you (the AI Agent) are tasked with adding a new tool, an interface element, a button, or any frontend copy that uses `next-intl` (e.g. `useTranslations`), you are STRICTLY FORBIDDEN from only updating `en-US.json` and/or `zh-CN.json`. 

The web application is tightly localized in a Next.js / Turbopack monorepo. If a single locale dictionary is missing a strictly typed rendering key, Next-Intl will throw a fatal `MISSING_MESSAGE` SSR crash when a foreign user attempts to render the component.

# Instructions for Adding Keys
Whenever you introduce a new translation key, you MUST natively translate and inject it into exactly ALL 11 locale dictionaries located inside `/Volumes/ORICO/ws/prj/systembug/ilovepdf/apps/web/messages/`:

1. `de.json` (German)
2. `en-CA.json` (English - Canada)
3. `en-GB.json` (English - UK)
4. `en-US.json` (English - US)
5. `es.json` (Spanish)
6. `fr.json` (French)
7. `ja.json` (Japanese)
8. `ko.json` (Korean)
9. `ru.json` (Russian)
10. `zh-CN.json` (Simplified Chinese)
11. `zh-TW.json` (Traditional Chinese)

# Best Practice
Do not try to perform manual string edits on all 11 files using standard replacement chunks, as JSON brackets and trailing commas are extremely brittle. 

**Recommended Workflow:**
1. Modify the existing translation mappings inside `.agents/skills/i18n-sync/scripts/translate_locales.js`.
2. Execute the script natively using Node: `node .agents/skills/i18n-sync/scripts/translate_locales.js` to forcefully inject them into `apps/web/messages`.
3. Alternatively, if you only need English fallbacks structural parity to pass a build, use `node .agents/skills/i18n-sync/scripts/sync_locales.js`.
4. Execute `pnpm run build` in `apps/web` to guarantee the parity test passes and the keys resolve without SSR exceptions.
