import { expect, test } from "@playwright/test";
import type { ToolSource } from "@tensorpass/aiconnect";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };

test("direct links mount a new SDK chat scoped to each release in the same tab", async ({ page }, testInfo) => {
  const prompts = new Set<string>();
  for (const release of releases) {
    await page.goto("/?release=" + release.id);
    await expect(page).toHaveTitle(release.id + " · PocketRelease");
    await expect(page.getByRole("heading", { name: release.title })).toBeVisible();
    await expect(page.locator("#notes li")).toHaveText(release.changes);
    const chat = page.locator("aiconnect-chat");
    await expect(page.getByRole("status")).toContainText(`Check answers against the ${release.id} notes.`);
    await expect(chat).toHaveAttribute("free-answers", "false");
    await expect(chat.getByText(release.questions[0]!, { exact: true })).toBeVisible();
    await expect(chat.getByRole("button", { name: "Use TensorPass" })).toBeVisible();
    if (release.id === "v1.2.0" && testInfo.project.name === "preview") {
      await page.screenshot({ path: "test-results/companion.png", fullPage: true, scale: "css" });
    }
    prompts.add((await chat.getAttribute("system"))!);
    const output = await chat.evaluate(async node =>
      (node as HTMLElement & { tools: ToolSource }).tools.callTool("read_release_notes", {}));
    const { id, title, date, changes } = release;
    expect(output).toBe(JSON.stringify({ id, title, date, changes }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(prompts.size).toBe(releases.length);
});

test("Use TensorPass requests the Android wallet intent", async ({ page }) => {
  await page.goto("/?release=v1.2.0");
  const chrome = await page.context().newCDPSession(page);
  await chrome.send("Page.enable");
  // Observe only the target package. A navigation request cannot prove wallet approval.
  let requestedWallet = false;
  chrome.on("Page.frameRequestedNavigation", ({ url }) => {
    if (url.startsWith("intent:") && url.includes(";package=app.tensorpass.aiwallet;")) {
      requestedWallet = true;
    }
  });
  await page.getByRole("button", { name: "Use TensorPass" }).click({ noWaitAfter: true });
  await expect.poll(() => requestedWallet).toBe(true);
});

test("invalid routes never initialise the SDK", async ({ page }) => {
  for (const query of ["", "?release=", "?release=unknown", "?release=v1.2.0%26next%3Dother", "?release=v1.2.0&release=v1.1.0"]) {
    await page.goto("/" + query);
    await expect(page).toHaveTitle("Release unavailable · PocketRelease");
    await expect(page.getByRole("status")).toContainText("Invalid release link");
    await expect(page.getByRole("button", { name: "Try again" })).toBeHidden();
    await expect(page.locator("aiconnect-chat")).toHaveCount(0);
    expect(await page.evaluate(() => !!customElements.get("aiconnect-chat"))).toBe(false);
  }
});

test("unknown versions offer a different release without loading the widget", async ({ page }) => {
  let version = 0;
  while (releases.some(r => r.id === `v0.0.${version}`)) version++;
  await page.goto(`/?release=v0.0.${version}`);
  await expect(page.getByRole("status")).toContainText("select another release");
  await expect(page.locator("#notes")).toBeHidden();
  await expect(page.locator("aiconnect-chat")).toHaveCount(0);
});

test("SDK load failure keeps notes readable and offers recovery", async ({ page }) => {
  const bundle = /\/aiconnect-elements[^/]*\.js$/;
  await page.route(bundle, route => route.abort());
  await page.goto("/?release=v1.2.0");
  await expect(page.locator("#notes")).toBeVisible();
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible();
  await page.unroute(bundle);
  await retry.click();
  await expect(page.getByRole("button", { name: "Use TensorPass" })).toBeVisible();
});
