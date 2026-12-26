import { BundledReleaseRepository } from "../data/bundled-release-repository.ts";
import { chatContent } from "../presentation/companion/chat-content.ts";
import { openCompanion } from "../presentation/companion/companion.ts";
import { DomCompanionView } from "../presentation/companion/companion-view.ts";
import { resolveChatConfig } from "./config/chat-config.ts";
import { createAiConnectChat } from "./infrastructure/ai-connect/chat.ts";
import { isPendingSignIn, resumeSignIn } from "./infrastructure/ai-connect/sign-in.ts";
import { bootstrapWallet } from "./infrastructure/ai-connect/wallet-landing.ts";
import { resolveRelease } from "./resolve-release.ts";

const view = new DomCompanionView();

async function start(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const ids = params.getAll("release");
  const config = resolveChatConfig(location, import.meta.env.VITE_TENSORPASS_SITE_KEY);
  if (location.hash.startsWith("#tensorpass-bind=")) {
    view.showStatus(await bootstrapWallet(config) ? "wallet-return" : "invalid-request");
    return;
  }
  if (params.has("code") || params.has("error") || params.has("state")) {
    if (!config || !await isPendingSignIn(params)) {
      history.replaceState(history.state, "", location.pathname);
      view.showStatus("sign-in-failed");
      return;
    }
    if (ids.length === 0) {
      if (!resumeSignIn()) view.showStatus("sign-in-failed");
      return;
    }
  }
  const resolution = resolveRelease(ids, new BundledReleaseRepository());
  const host = document.querySelector<HTMLElement>("#chat-widget")!;
  const chat = config && createAiConnectChat(host, config, chatContent);
  await openCompanion(resolution, view, chat);
}

void start().catch(() => view.showStatus("startup-failed"));
