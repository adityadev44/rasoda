import { defineConfig } from "@playwright/test";

const live = process.env.BASE_URL;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  snapshotPathTemplate: "test-results/prototype/{arg}{ext}",
  use: {
    baseURL: live ?? "http://localhost:3100",
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    timezoneId: "Asia/Kolkata",
    permissions: ["microphone"],
    launchOptions: {
      executablePath: process.env.CHROME_PATH || undefined,
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
    },
  },
  webServer: live ? undefined : { command: "npm run build && npx next start -p 3100", url: "http://localhost:3100", timeout: 240_000, reuseExistingServer: false },
});
