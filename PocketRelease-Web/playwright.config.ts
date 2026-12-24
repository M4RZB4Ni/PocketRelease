import { defineConfig, devices } from "@playwright/test";

const servers = [
  { name: "dev", port: 5173 },
  { name: "preview", port: 4173 },
];

export default defineConfig({
  testDir: "./e2e",
  use: { ...devices["Pixel 7"], viewport: { width: 360, height: 800 } },
  projects: servers.map(({ name, port }) => ({
    name,
    use: { baseURL: `http://127.0.0.1:${port}` },
  })),
  webServer: servers.map(({ name, port }) => ({
    command: `npm run ${name} -- --host 127.0.0.1 --port ${port} --strictPort`,
    env: { POCKETRELEASE_CERT: "", POCKETRELEASE_KEY: "" },
    url: `http://127.0.0.1:${port}`,
  })),
});
