# RFC 0063 - Monorepo Test Infrastructure

- **Status**: Proposed
- **Author**: Antigravity
- **Date**: 2026-03-22

## 1. Objective

After RFC 0062 establishes `packages/pdf-lib` with its own Vitest tests, this RFC extends unit test coverage to the remaining packages in the monorepo and ensures the turbo `test` pipeline runs consistently for every workspace.

## 2. Scope

| Package | Current state | Target |
|---|---|---|
| `packages/pdf-lib` | ✅ Done in RFC 0062 | — |
| `packages/i18n` | Has tests (runner unknown) | Migrate to Vitest, add `"test"` script |
| `packages/locale-cli` | Has `.mjs` tests (runner unknown) | Confirm runner, add `"test"` script |
| `packages/ui` | No tests | Add Vitest + `@testing-library/react` + `jsdom` |
| `apps/web` | No tests | Add no-op `"test"` script so turbo doesn't skip |

## 3. Chosen Runner: Vitest

- Native TypeScript + ESM support — no extra config
- Shared config model with Vite/Next.js bundler
- Fast enough for monorepo-wide runs

## 4. `packages/ui` Test Strategy

Components in `packages/ui` are mostly React + browser-DOM, so tests use `jsdom` as the environment.

Focus areas:
- Pure utility hooks (anything without side effects)
- Store slices (Zustand stores — pure state logic is easy to test)
- Stateless helper functions

Visual / interaction tests (drag-and-drop, canvas rendering) are deferred to Playwright E2E.

## 5. Turbo Wiring

The root `turbo.json` already declares a `test` task. Each package needs:

```json
"scripts": {
  "test": "vitest run",
  "test:coverage": "vitest run --coverage"
}
```

Once all packages have a `test` script, `pnpm test` from root will run everything via turbo with proper caching.

## 6. Verification & Success Criteria

- [ ] `pnpm test` from monorepo root runs all configured packages
- [ ] `pnpm test:coverage` produces coverage reports for each package
- [ ] No package silently no-ops in the turbo test pipeline
- [ ] `packages/ui` has at least one meaningful passing test for a utility hook or store

## 7. Non-Goals

- Playwright / E2E tests for browser-bound PDF tools — separate RFC
- Code coverage thresholds in CI — follow-up work
- Snapshot tests for React components
