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
