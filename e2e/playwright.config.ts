import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./tests",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: [["html", { outputFolder: "playwright-report", open: "never" }]],
    outputDir: "test-results",
    use: {
        baseURL: process.env.BASE_URL ?? "http://localhost:3000",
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
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 60_000,
    },
});
