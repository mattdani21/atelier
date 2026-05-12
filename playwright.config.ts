import { defineConfig, devices } from "@playwright/test"

const PORT = process.env.PORT || 3000
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,    // Money tests share DB state — serialize
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  timeout: 30_000,

  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  webServer: {
    command: "true",           // Server already running — skip auto-start
    url: `${BASE_URL}/api/works`,
    reuseExistingServer: true,
    timeout: 5_000,
  },
})
