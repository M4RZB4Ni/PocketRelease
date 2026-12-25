import { test as base, expect, type Page } from "@playwright/test";

// Keep the real widget and the local Vite server. No test needs an external account or service.
export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    // Include the first navigation of sign-in popups, which page routes cannot intercept.
    await page.context().route("**/*", route => new URL(route.request().url()).origin === baseURL
      ? route.continue()
      : route.abort());
    await use(page);
  },
});
export { expect };

export async function serveCatalog(page: Page, project: string, records: unknown): Promise<void> {
  const json = JSON.stringify(records);
  if (project === "dev") {
    await page.route(/\/PocketRelease-Shared\/releases\.json(?:\?.*)?$/, route =>
      route.fulfill({ contentType: "text/javascript", body: `export default ${json};` }), { times: 1 });
    return;
  }

  // Production inlines the catalog. Rebuild the entry in memory without touching dist or the shared file.
  const { build } = await import("vite");
  const result = await build({
    logLevel: "error",
    build: { write: false },
    plugins: [{
      name: "test-catalog",
      enforce: "pre",
      load(id) { return id.endsWith("/PocketRelease-Shared/releases.json") ? json : null; },
    }],
  });
  const bundle = Array.isArray(result) ? result[0] : result;
  if (!bundle || !("output" in bundle)) throw new Error("Missing production build");
  const entry = bundle.output.find(file => file.type === "chunk" && file.isEntry);
  if (entry?.type !== "chunk") throw new Error("Missing companion entry");
  await page.route("**/assets/index-*.js", route =>
    route.fulfill({ contentType: "text/javascript", body: entry.code }), { times: 1 });
}
