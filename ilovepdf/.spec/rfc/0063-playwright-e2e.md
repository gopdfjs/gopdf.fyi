# RFC 0063 — Playwright E2E Test Suite

- **Status**: Proposed → Implemented
- **Author**: Antigravity
- **Date**: 2026-03-28

## 1. Objective
Establish a Playwright-based end-to-end test suite at the monorepo level that covers critical user flows across the GoPDF web app.

## 2. Why Playwright

| Criterion | Playwright | Cypress |
|---|---|---|
| Multi-browser (Chromium, Firefox, WebKit) | ✅ | Chromium only (free tier) |
| Built-in PDF download testing | ✅ | ❌ |
| Native file upload/download | ✅ | Workaround needed |
| Worker/WASM friendly | ✅ | Partial |
| Works in CI without a display server | ✅ | ✅ |
| TypeScript-first | ✅ | ✅ |

Playwright also integrates cleanly with Turborepo via a `test:e2e` task.

## 3. Monorepo Structure

```
/
├── apps/web/                    ← Next.js app (existing)
│   └── tests/unit/              ← Vitest unit tests (existing)
├── e2e/                         ← NEW: Playwright suite (monorepo root sibling)
│   ├── playwright.config.ts
│   ├── fixtures/
│   │   └── sample.pdf           ← Real PDF for upload tests
│   └── tests/
│       ├── home.spec.ts         ← Homepage smoke test
│       ├── edit-pdf.spec.ts     ← Full Edit PDF flow
│       ├── merge-pdf.spec.ts    ← Merge flow
│       └── navigation.spec.ts   ← Nav & locale switching
└── turbo.json                   ← Add test:e2e task
```

## 4. Configuration

```typescript
// e2e/playwright.config.ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    locale: 'en-US',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox',  use: { browserName: 'firefox' } },
  ],
  webServer: {
    command: 'pnpm dev --filter @gopdf/web',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
  },
});
```

## 5. Test Coverage Plan

### `home.spec.ts`
- Page title is "GoPDF"
- All tool cards render (16 tools)
- Clicking a card navigates to correct URL

### `navigation.spec.ts`
- Language switcher changes locale in URL
- "Back to Tools" returns to home

### `edit-pdf.spec.ts`
- Dropzone accepts a PDF file
- After upload: Fabric.js canvas renders (canvas element present)
- Clicking Rect → canvas gains a fabric object
- Save button enables when objects exist
- Download triggered after save

### `merge-pdf.spec.ts`
- Upload 2 PDFs
- Merge button activates
- Download link appears after merge

## 6. Turborepo Integration

```json
// turbo.json addition
"test:e2e": {
  "dependsOn": ["^build"],
  "outputs": ["e2e/test-results/**", "e2e/playwright-report/**"]
}
```

## 7. CI Considerations
- Run against production build (`next build && next start`) in CI
- Locally reuse existing `pnpm dev` server via `reuseExistingServer: true`
- Screenshots/videos saved on failure to `e2e/test-results/`

## 8. Success Criteria
- [ ] Playwright installed, `pnpm test:e2e` runs from monorepo root
- [ ] Home, navigation, Edit PDF, and Merge PDF tests all pass
- [ ] Works on Chromium and Firefox
