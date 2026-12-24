import { expect, test } from "@playwright/test";
import type { ChatResponse, WalletChatParams, WalletProvider } from "@tensorpass/aiconnect";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };

// Only the provider is simulated. The component, transcript and tool loop run in the SDK.
test("the SDK sends only the selected release to a simulated provider", async ({ page }) => {
  await page.addInitScript(() => {
    const calls: WalletChatParams[] = [];
    const provider: WalletProvider = {
      isAIWallet: true,
      host: "extension",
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
        const content = "Test response";
        onEvent?.({ kind: "text", delta: content });
        return {
          model, finishReason: "stop", message: { role: "assistant", content },
        } satisfies ChatResponse;
      },
    };
    Object.assign(window, { aiwallet: provider, testCalls: calls });
  });

  const chat = page.locator("aiconnect-chat");
  for (const { id, title, date, changes, questions } of releases) {
    await page.goto("/?release=" + id);
    await chat.getByRole("button", { name: questions[0]!, exact: true }).click();
    await expect(chat.getByText("Test response", { exact: true })).toBeVisible();
    const calls = await page.evaluate(() =>
      (window as typeof window & { testCalls: WalletChatParams[] }).testCalls);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.tools?.map(tool => tool.name)).toEqual(["read_release_notes"]);
    expect(calls[1]?.messages.at(-1)).toMatchObject({
      role: "tool",
      name: "read_release_notes",
      content: expect.stringContaining(JSON.stringify({ id, title, date, changes })),
    });
    for (const other of releases.filter(item => item.id !== id)) {
      expect(JSON.stringify(calls)).not.toContain(other.id);
    }
  }
});
