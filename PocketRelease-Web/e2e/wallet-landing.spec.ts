import { LOCAL_CONNECT_SOURCES } from "@tensorpass/aiconnect/local-connection";
import { expect, test } from "./fixtures.ts";

test("the root landing adopts the pending session and leaves the original release in its tab", async ({ page, context }) => {
  const release = "/?release=v1.3.0";
  await page.goto(release);
  const chrome = await context.newCDPSession(page);
  await chrome.send("Page.enable");
  let session: string | null = null;
  chrome.on("Page.frameRequestedNavigation", ({ url }) => {
    if (url.startsWith("intent://tensorpass.app/open?")) session = new URL(url).searchParams.get("session");
  });
  await page.getByRole("button", { name: "Use TensorPass" }).click({ noWaitAfter: true });
  await expect.poll(() => Boolean(session)).toBe(true);

  const landing = await context.newPage();
  let attemptedConnection = false;
  await landing.routeWebSocket(url => LOCAL_CONNECT_SOURCES.includes(url.origin), async socket => {
    attemptedConnection = new URL(socket.url()).searchParams.get("session") === session;
    await socket.close();
  });
  // Set a synthetic fragment before boot so no code appears in Playwright navigation logs.
  await landing.addInitScript(id => {
    history.replaceState(null, "", "/#tensorpass-bind=" + id + "." + "A".repeat(43));
  }, session);
  await landing.goto("/");
  await expect(landing.getByRole("status")).toContainText("Return to the tab");
  expect(await landing.evaluate(() => location.hash === "")).toBe(true);
  await expect.poll(() => attemptedConnection).toBe(true);
  await expect(landing.locator("#notes")).toBeHidden();
  await expect(landing.locator("aiconnect-chat")).toHaveCount(0);
  await landing.close();
  await expect(page).toHaveURL(release);
  await expect(page.locator("aiconnect-chat")).toHaveAttribute("heading", "PocketRelease v1.3.0");
});

test("malformed and mixed wallet returns expose no chat or release", async ({ page }) => {
  await page.addInitScript(() => {
    const value = location.search ? "A".repeat(22) + "." + "A".repeat(43) : "invalid";
    history.replaceState(null, "", location.href + "#tensorpass-bind=" + value);
  });
  for (const link of ["/", "/?release=v1.3.0", "/?code=mock&state=mock"]) {
    await page.goto(link);
    await expect(page.getByRole("status")).toContainText("Invalid release link");
    expect(await page.evaluate(() => location.hash === "")).toBe(true);
    await expect(page.locator("#notes")).toBeHidden();
    await expect(page.locator("aiconnect-chat")).toHaveCount(0);
  }
});
