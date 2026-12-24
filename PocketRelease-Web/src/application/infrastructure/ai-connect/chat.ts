import type { ToolSource } from "@tensorpass/aiconnect";
import { type ReleaseChat, type ReleaseSession } from "../../../domain/companion/release-session.ts";
import { chatTag, loadElements } from "./load-elements.ts";
import { instructionsFor } from "./instructions.ts";
import { readNotesTool, releaseTools } from "./tools.ts";

interface ChatHost {
  readonly hostname: string;
  readonly protocol: string;
  readonly siteKey?: string;
}

export function chatAvailable({ hostname, protocol, siteKey }: ChatHost): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" ||
    (protocol === "https:" && !!siteKey?.trim().startsWith("tpk_"));
}

export class AiConnectChat implements ReleaseChat {
  readonly #host: HTMLElement;
  readonly #sdkUrl: string;
  readonly #siteKey?: string;
  readonly available: boolean;

  constructor(host: HTMLElement, options: ChatHost & { sdkUrl: string }) {
    this.#host = host;
    this.#sdkUrl = options.sdkUrl;
    this.#siteKey = options.siteKey?.trim();
    this.available = chatAvailable(options);
  }

  async mount(session: ReleaseSession): Promise<void> {
    if (!this.available) throw new Error("Chat is not configured for this host");
    await loadElements(this.#sdkUrl);
    const element = document.createElement(chatTag) as HTMLElement & { tools: ToolSource };
    const attributes = {
      variant: "inline",
      heading: `PocketTrail ${session.notes.id}`,
      intro: "Ask about this release",
      placeholder: "Ask about a change…",
      suggestions: JSON.stringify(session.suggestions),
      system: instructionsFor(session.notes.id),
      "tool-labels": JSON.stringify({ [readNotesTool]: "Reading release notes" }),
      "free-answers": "false",
      credit: "",
    };
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    if (this.#siteKey) element.setAttribute("site-key", this.#siteKey);
    element.tools = releaseTools(session);
    this.#host.replaceChildren(element);
  }
}
