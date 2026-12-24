import { BundledReleaseRepository } from "../data/bundled-release-repository.ts";
import { chatContent } from "../presentation/companion/chat-content.ts";
import { openCompanion } from "../presentation/companion/companion.ts";
import { DomCompanionView } from "../presentation/companion/companion-view.ts";
import { resolveChatConfig } from "./config/chat-config.ts";
import { createAiConnectChat } from "./infrastructure/ai-connect/chat.ts";
import { resolveRelease } from "./resolve-release.ts";

const view = new DomCompanionView();

async function start(): Promise<void> {
  const ids = new URLSearchParams(location.search).getAll("release");
  const resolution = resolveRelease(ids, new BundledReleaseRepository());
  const config = resolveChatConfig(location, import.meta.env.VITE_TENSORPASS_SITE_KEY);
  const host = document.querySelector<HTMLElement>("#chat-widget")!;
  const chat = config && createAiConnectChat(host, config, chatContent);
  await openCompanion(resolution, view, chat);
}

void start().catch(() => view.showStatus("startup-failed"));
