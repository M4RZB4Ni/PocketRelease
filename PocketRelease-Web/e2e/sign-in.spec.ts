import { expect, test } from "./fixtures.ts";

// Use the real widget to start the sign-in and create its pending state. Only
// OpenRouter is simulated. The return URL deliberately loses the release query.
for (const mode of ["a popup", "the same tab"] as const) {
  test(`OpenRouter returns to the selected release in ${mode}`, async ({ page, context, baseURL }) => {
    const release = "/?release=v1.1.0";
    let exchanges = 0;
    await context.route("https://openrouter.ai/auth?**", route => {
      const url = new URL(route.request().url());
      const callback = new URL(url.searchParams.get("callback_url")!);
      expect(callback.origin).toBe(baseURL);
      callback.search = new URLSearchParams({
        code: "test-code", state: url.searchParams.get("state")!,
      }).toString();
      return route.fulfill({ status: 302, headers: { location: callback.href } });
    });
    await context.route("https://openrouter.ai/api/v1/auth/keys", route => {
      exchanges++;
      expect(route.request().postDataJSON().code).toBe("test-code");
      return route.fulfill({ json: { key: "test-only" } });
    });
    if (mode === "the same tab") await page.addInitScript(() => { window.open = () => null; });
    await page.goto(release);
    const popup = mode === "a popup" && page.waitForEvent("popup");
    await page.getByRole("button", { name: "Sign in with OpenRouter" }).click();
    if (popup) await popup;
    await expect.poll(() => exchanges).toBe(1);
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
