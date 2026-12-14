import { defineConfig, devices } from "@playwright/test";

const port = process.env.PLAYWRIGHT_PORT || "3000";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "mobile-chrome",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
        channel:
          process.env.PW_CHANNEL ||
          (process.platform === "win32" && !process.env.CI
            ? "msedge"
            : undefined),
      },
    },
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        channel:
          process.env.PW_CHANNEL ||
          (process.platform === "win32" && !process.env.CI
            ? "msedge"
            : undefined),
      },
    },
  ],
  webServer: {
    command:
      process.env.PLAYWRIGHT_USE_START === "1"
        ? `npx next start -p ${port}`
        : `npm run dev -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
