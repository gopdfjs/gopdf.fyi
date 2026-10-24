import { defineConfig, devices } from "@playwright/test";
import { DEV_BASE_URL } from "../apps/web/config/dev-port";

/** GitHub Actions sets CI=true. Local runs stay on `next dev`. */
const IS_CI = Boolean(process.env.CI);

const WEB_DEV_COMMAND = "pnpm --filter @gopdf/web dev";
/** Production server. The workflow builds `@gopdf/web` before this starts. */
const WEB_START_COMMAND = "pnpm --filter @gopdf/web start";

const LOCAL_SERVER_TIMEOUT_MS = 60_000;
const CI_SERVER_TIMEOUT_MS = 120_000;

/** Playwright runs this config from `e2e/`; pnpm filters resolve from the repo root. */
const REPO_ROOT = "..";

export default defineConfig({
    testDir: "./tests",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: [
        ["list"],
        ...(IS_CI ? ([["github"]] as const) : []),
        ["html", { outputFolder: "playwright-report", open: "never" }],
    ],
    outputDir: "test-results",
    use: {
        baseURL: process.env.BASE_URL ?? DEV_BASE_URL,
        locale: "en-US",
        trace: "on-first-retry",
        screenshot: "only-on-failure",
        video: "on-first-retry",
    },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },
        {
            name: "firefox",
            use: { ...devices["Desktop Firefox"] },
        },
    ],
    webServer: {
        command: IS_CI ? WEB_START_COMMAND : WEB_DEV_COMMAND,
        cwd: REPO_ROOT,
        url: DEV_BASE_URL,
        reuseExistingServer: !IS_CI,
        timeout: IS_CI ? CI_SERVER_TIMEOUT_MS : LOCAL_SERVER_TIMEOUT_MS,
    },
});
