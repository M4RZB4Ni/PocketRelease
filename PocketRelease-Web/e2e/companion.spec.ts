import { expect, serveCatalog, test } from "./fixtures.ts";
import type { ToolSource } from "@tensorpass/aiconnect";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };

const latest = releases[0]!;
const latestLink = "/?release=" + latest.id;

test("direct links mount a new SDK chat scoped to each release in the same tab", async ({ page }, testInfo) => {
  const prompts = new Set<string>();
  for (const release of releases) {
    await page.goto("/?release=" + release.id);
    await expect(page).toHaveTitle(release.id + " · PocketRelease");
    await expect(page.getByRole("banner")).toHaveText("PocketRelease");
    await expect(page.locator("#notes .meta")).toContainText("Project milestone");
    await expect(page.getByRole("heading", { name: release.title })).toBeVisible();
    await expect(page.locator("#notes li")).toHaveText(release.changes);
    const chat = page.locator("aiconnect-chat");
    await expect(chat).toHaveAttribute("heading", `PocketRelease ${release.id}`);
    await expect(page.locator('#chat > [role="status"]')).toContainText(`Check answers against the ${release.id} notes.`);
    await expect(chat).toHaveAttribute("free-answers", "false");
    await expect(chat).toHaveAttribute("variant", "inline");
    await expect(chat).toHaveAttribute("suggestions", JSON.stringify(release.questions));
    const [suggestion] = release.questions;
    if (suggestion) await expect(chat.getByText(suggestion, { exact: true }).first()).toBeVisible();
    await expect(chat.getByRole("button", { name: "Use TensorPass" })).toBeVisible();
    if (release === latest && testInfo.project.name === "preview") {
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

// A wallet handoff leaves a pending session in its tab. Use a fresh context for each release.
for (const { id } of releases.slice(0, 2)) {
  test(`the Android wallet intent preserves the ${id} release URL`, async ({ page, baseURL }) => {
    const releaseUrl = new URL("/?release=" + id, baseURL).href;
    await page.goto(releaseUrl);
    const chrome = await page.context().newCDPSession(page);
    await chrome.send("Page.enable");
    // Keep the session parameters out of assertion failures and test logs.
    const expected = { destination: true, https: true, wallet: true, release: true };
    let walletRequest: typeof expected | undefined;
    chrome.on("Page.frameRequestedNavigation", ({ url }) => {
      if (!url.startsWith("intent:")) return;
      const intent = new URL(url);
      const fields = intent.hash.split(";");
      walletRequest = {
        destination: intent.host === "tensorpass.app" && intent.pathname === "/open",
        https: fields.includes("scheme=https"),
        wallet: fields.includes("package=app.tensorpass.aiwallet"),
        release: intent.searchParams.getAll("url").length === 1 && intent.searchParams.get("url") === releaseUrl,
      };
    });
    await page.getByRole("button", { name: "Use TensorPass" }).click({ noWaitAfter: true });
    await expect.poll(() => walletRequest).toEqual(expected);
  });
}

test("blocked device access offers recovery and keeps release notes available", async ({ page, context, baseURL }) => {
  // Grant nothing to this origin, including Chrome's loopback-network permission.
  await context.grantPermissions([], { origin: baseURL });
  await page.goto(latestLink);
  const wallet = page.getByRole("button", { name: "Use TensorPass" });
  const guidance = page.locator("aiconnect-chat").getByRole("status");
  await expect(guidance).toContainText("Apps on device");
  await expect(wallet).toBeHidden();
  await expect(page.getByRole("button", { name: "Sign in with OpenRouter" })).toBeVisible();
  await expect(page.locator("#notes li")).toHaveText(latest.changes);

  await context.clearPermissions();
  await expect(wallet).toBeVisible();
  await expect(page).toHaveURL(latestLink);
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

test("broken catalog records never blame the link or offer a futile retry", async ({ page }, testInfo) => {
  for (const records of [[{ id: latest.id }], []]) {
    await serveCatalog(page, testInfo.project.name, records);
    await page.goto(latestLink);
    await expect(page.getByRole("status")).toContainText("Release notes are unavailable");
    await expect(page.locator("#notes")).toBeHidden();
    await expect(page.getByRole("button", { name: "Try again" })).toBeHidden();
    expect(await page.evaluate(() => !!customElements.get("aiconnect-chat"))).toBe(false);
  }
});

test("a new release can open chat without suggested questions", async ({ page }, testInfo) => {
  const release = {
    id: "v10.22.333", title: "Test release", date: "2026-12-24", changes: ["Added release notes"], questions: [],
  };
  await serveCatalog(page, testInfo.project.name, [release]);
  await page.goto("/?release=" + release.id);
  await expect(page.getByRole("heading", { name: release.title })).toBeVisible();
  await expect(page.locator("aiconnect-chat")).toHaveAttribute("suggestions", "[]");
  await expect(page.getByRole("button", { name: "Use TensorPass" })).toBeVisible();
});

test("an unexpected startup failure shows safe recovery without technical details", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("recovered")) return;
    sessionStorage.setItem("recovered", "yes");
    const original = URLSearchParams.prototype.getAll;
    URLSearchParams.prototype.getAll = function (name) {
      if (name === "release") throw new Error("internal error");
      return original.call(this, name);
    };
  });
  await page.goto(latestLink);
  await expect(page.getByRole("status")).toHaveText("Couldn’t open the companion. Please try again.");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Use TensorPass" })).toBeVisible();
});

test("SDK load failure keeps notes readable and offers recovery", async ({ page }) => {
  const bundle = /\/aiconnect-elements[^/]*\.js$/;
  await page.route(bundle, route => route.abort());
  await page.goto(latestLink);
  await expect(page.locator("#notes")).toBeVisible();
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible();
  await page.unroute(bundle);
  // A downloaded script that never registers its element must also be recoverable.
  await page.route(bundle, route => route.fulfill({ contentType: "text/javascript", body: "/* empty */" }));
  await retry.click();
  await expect(page.locator("#notes")).toBeVisible();
  await expect(retry).toBeVisible();
  await page.unroute(bundle);
  await retry.click();
  await expect(page.getByRole("button", { name: "Use TensorPass" })).toBeVisible();
});
