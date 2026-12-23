import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    env: { POCKETRELEASE_CERT: "", POCKETRELEASE_KEY: "" },
    url: baseURL,
  },
});
