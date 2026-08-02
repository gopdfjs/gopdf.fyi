import { execSync } from "node:child_process";
import { runCheckDeps } from "./check-deps.js";
import { resolveRepoRoot } from "./resolve-repo-root.js";

const LOCALE_CHECK_CMD = "pnpm exec gopdf-locale check";
const TEST_CMD = "pnpm test";
const LINT_CMD = "pnpm lint";
const BUILD_CMD = "pnpm build";

function runStep(root: string, cmd: string): void {
  execSync(cmd, { cwd: root, stdio: "inherit" });
}

/** Full monorepo validation: deps, i18n, test, lint, build. */
export function runValidate(root: string = resolveRepoRoot()): number {
  if (runCheckDeps(root) !== 0) {
    return 1;
  }

  runStep(root, LOCALE_CHECK_CMD);
  runStep(root, TEST_CMD);
  runStep(root, LINT_CMD);
  runStep(root, BUILD_CMD);

  return 0;
}
