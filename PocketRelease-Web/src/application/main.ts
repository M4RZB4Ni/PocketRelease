import sdkUrl from "@tensorpass/aiconnect-elements/aiconnect-elements.js?url";
import { BundledReleaseRepository } from "../data/bundled-release-repository.ts";
import { openCompanion } from "../presentation/companion/companion.ts";
import { DomCompanionView } from "../presentation/companion/companion-view.ts";
import { AiConnectChat } from "./infrastructure/ai-connect/chat.ts";
import { resolveRelease } from "./resolve-release.ts";

const view = new DomCompanionView();

async function start(): Promise<void> {
  const ids = new URLSearchParams(location.search).getAll("release");
  const resolution = resolveRelease(ids, new BundledReleaseRepository());
  const chat = new AiConnectChat(document.querySelector<HTMLElement>("#chat-widget")!, {
    hostname: location.hostname,
    protocol: location.protocol,
    siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY,
    sdkUrl,
  });
  await openCompanion(resolution, view, chat);
}

void start().catch(() => view.showStatus("startup-failed"));
