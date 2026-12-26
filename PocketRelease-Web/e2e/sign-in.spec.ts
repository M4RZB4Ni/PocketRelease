import { expect, test } from "./fixtures.ts";
import type { BrowserContext } from "@playwright/test";

async function mockOpenRouter(context: BrowserContext, baseURL: string | undefined, selectors: string[] = []) {
  let exchanges = 0;
  await context.route("https://openrouter.ai/auth?**", route => {
    const url = new URL(route.request().url());
    const callback = new URL(url.searchParams.get("callback_url")!);
    expect(callback.origin).toBe(baseURL);
    callback.search = new URLSearchParams({
      code: "test-code", state: url.searchParams.get("state")!,
    }).toString();
    for (const id of selectors) callback.searchParams.append("release", id);
    return route.fulfill({ status: 302, headers: { location: callback.href } });
  });
  await context.route("https://openrouter.ai/api/v1/auth/keys", route => {
    exchanges++;
    expect(route.request().postDataJSON().code).toBe("test-code");
    return route.fulfill({ json: { key: "test-only-" + exchanges } });
  });
  return () => exchanges;
}

for (const id of ["v1.3.0", "v1.2.0"]) {
  test(`same-tab sign-in started on v1.3.0 stays there when the callback names ${id}`, async ({ page, context, baseURL }) => {
    const exchanges = await mockOpenRouter(context, baseURL, [id]);
    await page.addInitScript(() => { window.open = () => null; });
    const release = "/?release=v1.3.0";
    await page.goto(release);
    await page.getByRole("button", { name: "Sign in with OpenRouter" }).click();
    await expect(page.getByRole("button", { name: "Account" })).toBeVisible();
    await expect(page).toHaveURL(release);
    await expect(page.locator("aiconnect-chat")).toHaveAttribute("heading", "PocketRelease v1.3.0");
    expect(exchanges()).toBe(1);
  });
}

for (const selectors of [[""], ["v9.9.9"], ["v1.3.0", "v1.2.0"]]) {
  test(`a matched callback with invalid selectors ${JSON.stringify(selectors)} leaves a clean URL`,
    async ({ page, context, baseURL }) => {
      const exchanges = await mockOpenRouter(context, baseURL, selectors);
      await page.addInitScript(() => { window.open = () => null; });
      await page.goto("/?release=v1.3.0");
      await page.getByRole("button", { name: "Sign in with OpenRouter" }).click();
      await expect(page).toHaveURL("/");
      await expect(page.getByRole("status")).toContainText("Couldn’t resume sign-in");
      await expect(page.locator("#notes")).toBeHidden();
      await expect(page.locator("aiconnect-chat")).toHaveCount(0);
      expect(exchanges()).toBe(0);
    });
}

test("an interrupted redirect cannot override the release of a later sign-in", async ({ page, context, baseURL }) => {
  const exchanges = await mockOpenRouter(context, baseURL, ["v1.2.0"]);
  await page.addInitScript(() => { window.open = () => null; });
  const release = "/?release=v1.3.0";
  const login = page.getByRole("button", { name: "Sign in with OpenRouter" });
  await page.goto(release);
  // Interrupt the SDK's return to the original page before its scripts can start.
  await page.route(url => url.searchParams.has("code") && url.searchParams.get("release") === "v1.3.0",
    route => route.fulfill({ contentType: "text/html", body: "<p>Interrupted</p>" }), { times: 1 });
  await login.click();
  await expect(page.getByText("Interrupted")).toBeVisible();
  await page.goto(release);
  await login.click();
  await expect(page.getByRole("button", { name: "Account" })).toBeVisible();
  await expect(page).toHaveURL(release);
  expect(exchanges()).toBe(1);
});

test("OpenRouter cancellation without state returns to the initiating release", async ({ page, context, baseURL }) => {
  const exchanges = await mockOpenRouter(context, baseURL);
  await page.addInitScript(() => { window.open = () => null; });
  await context.route("https://openrouter.ai/auth?**", route => route.fulfill({
    status: 302, headers: { location: baseURL + "/?release=v1.2.0&error=access_denied" },
  }));
  const release = "/?release=v1.3.0";
  await page.goto(release);
  const login = page.getByRole("button", { name: "Sign in with OpenRouter" });
  await Promise.all([page.waitForURL(/error=access_denied/, { waitUntil: "commit" }), login.click()]);
  await expect(page).toHaveURL(release);
  await expect(login).toBeVisible();
  expect(exchanges()).toBe(0);
});

test("widget failure during sign-in leaves a clean release URL and retry cannot replay the code",
  async ({ page, context, baseURL }) => {
    const exchanges = await mockOpenRouter(context, baseURL, ["v1.3.0"]);
    await page.addInitScript(() => { window.open = () => null; });
    const release = "/?release=v1.3.0";
    await page.goto(release);
    const login = page.getByRole("button", { name: "Sign in with OpenRouter" });
    await expect(login).toBeVisible();
    const bundle = /\/aiconnect-elements[^/]*\.js$/;
    await page.route(bundle, route => route.abort());
    await login.click();
    const retry = page.getByRole("button", { name: "Try again" });
    await expect(retry).toBeVisible();
    await expect(page).toHaveURL(release);
    await expect(page.locator("#version")).toHaveText("v1.3.0");
    await page.unroute(bundle);
    await retry.click();
    await expect(login).toBeVisible();
    expect(exchanges()).toBe(0);
  });

// Use the real widget to start the sign-in and create its pending state. Only
// OpenRouter is simulated. The return URL deliberately loses the release query.
for (const mode of ["a popup", "the same tab"] as const) {
  test(`OpenRouter returns to the selected release in ${mode}`, async ({ page, context, baseURL }) => {
    const release = "/?release=v1.1.0";
    const exchanges = await mockOpenRouter(context, baseURL);
    if (mode === "the same tab") await page.addInitScript(() => { window.open = () => null; });
    await page.goto(release);
    const popup = mode === "a popup" && page.waitForEvent("popup");
    await page.getByRole("button", { name: "Sign in with OpenRouter" }).click();
    if (popup) await popup;
    await expect.poll(exchanges).toBe(1);
    await expect(page).toHaveURL(release);
    await expect(page.locator("aiconnect-chat")).toHaveAttribute("heading", "PocketRelease v1.1.0");
    await expect(page.getByText("OpenRouter", { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Ask about a change…" })).toBeEnabled();
    await expect.poll(() => context.pages().length).toBe(1);
  });
}

test("an unmatched sign-in return offers recovery without opening any release", async ({ page }) => {
  await page.goto("/?code=test-code&state=unmatched");
  await expect(page.getByRole("status")).toContainText("Couldn’t resume sign-in");
  await expect(page).toHaveURL("/");
  await expect(page.locator("aiconnect-chat")).toHaveCount(0);
});

test("a conflicting result is rejected even when its state matches a pending sign-in", async ({ page, context, baseURL }) => {
  const exchanges = await mockOpenRouter(context, baseURL);
  await page.addInitScript(() => { window.open = () => null; });
  await context.route("https://openrouter.ai/auth?**", route => {
    const state = new URL(route.request().url()).searchParams.get("state")!;
    const callback = new URL("/", baseURL);
    callback.search = new URLSearchParams({ code: "test-code", error: "access_denied", state }).toString();
    return route.fulfill({ status: 302, headers: { location: callback.href } });
  });
  await page.goto("/?release=v1.3.0");
  await page.getByRole("button", { name: "Sign in with OpenRouter" }).click();
  await expect(page.getByRole("status")).toContainText("Couldn’t resume sign-in");
  await expect(page).toHaveURL("/");
  expect(exchanges()).toBe(0);
});

test("ambiguous OpenRouter returns cannot open chat or exchange a code", async ({ page, context, baseURL }) => {
  const exchanges = await mockOpenRouter(context, baseURL);
  for (const query of ["code=", "state=test", "code=a&code=b", "code=a&error=denied",
    "code=a&state=x&state=y", "release=v1.3.0&code=a&state=", "release=v1.3.0&code=a&state=unknown"]) {
    await page.goto("/?" + query);
    await expect(page.getByRole("status")).toContainText("Couldn’t resume sign-in");
    await expect(page).toHaveURL("/");
    await expect(page.locator("aiconnect-chat")).toHaveCount(0);
  }
  expect(exchanges()).toBe(0);
});

test("a second OpenRouter sign-in cannot recover another release's saved chat from the first account",
  async ({ page, context, baseURL }) => {
    const exchanges = await mockOpenRouter(context, baseURL);
    const requests: string[] = [];
    await context.route("https://openrouter.ai/api/v1/chat/completions", route => {
      requests.push(JSON.stringify(route.request().postDataJSON().messages));
      const content = "Test answer " + requests.length;
      const chunk = { choices: [{ index: 0, delta: { content }, finish_reason: "stop" }] };
      return route.fulfill({ contentType: "text/event-stream", body: `data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n` });
    });
    const login = page.getByRole("button", { name: "Sign in with OpenRouter" });
    const account = page.getByRole("button", { name: "Account" });
    const chat = page.locator("aiconnect-chat");
    const first = "/?release=v1.3.0";
    await page.goto(first);
    await login.click();
    await expect(account).toBeVisible();
    await chat.getByRole("textbox").fill("First account question");
    await chat.getByRole("button", { name: "Send", exact: true }).click();
    await expect(chat.getByText("Test answer 1")).toBeVisible();
    await page.reload();
    await expect(chat.getByText("Test answer 1")).toBeVisible();

    // Sign out on a different release so the original conversation is off screen.
    await page.goto("/?release=v1.2.0");
    await expect(account).toBeVisible();
    await expect(chat.getByText("Test answer 1")).toHaveCount(0);
    await account.click();
    await page.getByRole("menuitem", { name: "Sign out of OpenRouter" }).click();
    await login.click();
    await expect(account).toBeVisible();
    expect(exchanges()).toBe(2);
    await page.goto(first);
    await expect(account).toBeVisible();
    await expect(chat.getByText("First account question")).toHaveCount(0);
    await expect(chat.getByText("Test answer 1")).toHaveCount(0);
    await chat.getByRole("textbox").fill("Second account question");
    await chat.getByRole("button", { name: "Send", exact: true }).click();
    await expect(chat.getByText("Test answer 2")).toBeVisible();
    expect(requests[0]).toContain("First account question");
    expect(requests[1]).toContain("Second account question");
    expect(requests[1]).not.toMatch(/First account question|Test answer 1/);
  });
