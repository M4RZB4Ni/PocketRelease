import { BundledReleaseRepository } from "../data/bundled-release-repository.ts";
import { chatContent } from "../presentation/companion/chat-content.ts";
import { openCompanion } from "../presentation/companion/companion.ts";
import { DomCompanionView } from "../presentation/companion/companion-view.ts";
import { resolveChatConfig } from "./config/chat-config.ts";
import { createAiConnectChat } from "./infrastructure/ai-connect/chat.ts";
import { clearSignInReturn, resumeSignIn, takeSignInRedirect } from "./infrastructure/ai-connect/sign-in.ts";
import { bootstrapWallet } from "./infrastructure/ai-connect/wallet-landing.ts";
import { resolveRelease } from "./resolve-release.ts";

const view = new DomCompanionView();

async function start(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const redirected = takeSignInRedirect();
  const config = resolveChatConfig(location, import.meta.env.VITE_TENSORPASS_SITE_KEY);
  if (location.hash.startsWith("#tensorpass-bind=")) {
    view.showStatus(await bootstrapWallet(config) ? "wallet-return" : "invalid-request");
    return;
  }
  const callback = params.has("code") || params.has("error") || params.has("state");
  let restoredId: string | undefined;
  try {
    const ids = params.getAll("release");
    const resolution = resolveRelease(ids, new BundledReleaseRepository());
    if (callback) {
      const validRoute = ids.length === 0 || resolution.kind === "success";
      const result = config && validRoute ? await resumeSignIn(params, redirected) : "failed";
      if (result === "handled") return;
      if (result === "failed" || resolution.kind !== "success") {
        view.showStatus("sign-in-failed");
        return;
      }
      restoredId = resolution.release.id;
    }
    const host = document.querySelector<HTMLElement>("#chat-widget")!;
    const chat = config && createAiConnectChat(host, config, chatContent);
    await openCompanion(resolution, view, chat);
  } finally {
    // The widget normally consumes the callback itself. Clean up on failure too.
    if (callback) clearSignInReturn(restoredId);
  }
}

void start().catch(() => view.showStatus("startup-failed"));
