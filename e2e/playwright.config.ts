import { defineConfig, devices } from "@playwright/test";
import { DEV_BASE_URL } from "../apps/web/config/dev-port";

export default defineConfig({
    testDir: "./tests",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: [["html", { outputFolder: "playwright-report", open: "never" }]],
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
        command: "pnpm --filter @gopdf/web dev",
        url: DEV_BASE_URL,
        reuseExistingServer: true,
        timeout: 60_000,
    },
});
