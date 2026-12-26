import { expect, test } from "./fixtures.ts";
import type { Page } from "@playwright/test";
import type { ChatResponse, WalletChatParams, WalletProvider } from "@tensorpass/aiconnect";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };

// Only the provider is simulated. The component, transcript and tool loop run in the SDK.
for (const host of ["extension", "app"] as const) {
  test(`the SDK isolates releases with a simulated ${host} provider`, async ({ page }) => {
    await checkReleaseIsolation(page, host);
  });
}

async function checkReleaseIsolation(page: Page, host: "extension" | "app") {
  await page.addInitScript(walletHost => {
    const calls: WalletChatParams[] = [];
    const provider: WalletProvider = {
      isAIWallet: true,
      host: walletHost,
      onLink: () => () => {},
      async request(method, params, onEvent) {
        const model = "Test model";
        if (method === "status") return { connected: true, providerName: "Simulated", model };
        if (method !== "chat") throw new Error(`Unexpected request: ${method}`);
        const chat = params as WalletChatParams;
        calls.push(structuredClone(chat));
        onEvent?.({ kind: "start", providerName: "Simulated", model });
        if (chat.messages.at(-1)?.role === "user") {
          const toolCalls = [{ id: "read", name: "read_release_notes", arguments: {} }];
          return {
            model, finishReason: "toolCalls", message: { role: "assistant", content: "", toolCalls },
          } satisfies ChatResponse;
        }
        const content = "Test response for " + new URLSearchParams(location.search).get("release");
        onEvent?.({ kind: "text", delta: content });
        return {
          model, finishReason: "stop", message: { role: "assistant", content },
        } satisfies ChatResponse;
      },
    };
    Object.assign(window, { aiwallet: provider, testCalls: calls });
  }, host);

  const chat = page.locator("aiconnect-chat");
  for (const { id, title, date, changes, questions } of releases) {
    await page.goto("/?release=" + id);
    const [suggestion] = questions;
    if (suggestion) {
      await chat.getByRole("button", { name: suggestion, exact: true }).first().click();
    } else {
      await chat.getByPlaceholder("Ask about a change…").fill("What changed?");
      await chat.getByRole("button", { name: "Send", exact: true }).click();
    }
    await expect(chat.getByText(`Test response for ${id}`, { exact: true })).toBeVisible();
    const calls = await page.evaluate(() =>
      (window as typeof window & { testCalls: WalletChatParams[] }).testCalls);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.tools?.map(tool => tool.name)).toEqual(["read_release_notes"]);
    expect(calls[1]?.messages.at(-1)).toMatchObject({
      role: "tool",
      name: "read_release_notes",
      content: expect.stringContaining(JSON.stringify({ id, title, date, changes })),
    });
    // A previous release's transcript must never reach this conversation.
    expect(calls[0]?.messages.filter(m => m.role !== "system").map(m => m.role)).toEqual(["user"]);
    expect(calls[1]?.messages.filter(m => m.role === "tool")).toHaveLength(1);
  }

  // Returning in the same tab should recover only the selected release's saved conversation.
  const demo = releases[0]!.id;
  await page.goto("/?release=" + demo);
  await expect(chat.getByText(/^Test response for /)).toHaveText([`Test response for ${demo}`]);
}
