import sdkUrl from "@tensorpass/aiconnect-elements/aiconnect-elements.js?url";
import { BundledReleaseRepository } from "../data/bundled-release-repository.ts";
import { openCompanion } from "../presentation/companion/companion.ts";
import { DomCompanionView } from "../presentation/companion/companion-view.ts";
import { AiConnectChat } from "./infrastructure/ai-connect/chat.ts";

const chat = new AiConnectChat(document.querySelector<HTMLElement>("#chat-widget")!, {
  hostname: location.hostname,
  protocol: location.protocol,
  siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY,
  sdkUrl,
});

void openCompanion(
  new URLSearchParams(location.search).getAll("release"),
  new BundledReleaseRepository(),
  new DomCompanionView(),
  chat,
);
