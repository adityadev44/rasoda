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
  webServer: live ? undefined : { command: "npm run build && npx next start -p 3100", url: "http://localhost:3100",
    // Local checks never spend AI credit. The real AI is checked on the live site, by live.spec.ts.
    env: { SARVAM_API_KEY: "", ANTHROPIC_API_KEY: "", OPENAI_API_KEY: "",
      // Never the live database. Run: eval "$(scripts/test-db.sh)"
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "" }, timeout: 240_000, reuseExistingServer: false },
});
