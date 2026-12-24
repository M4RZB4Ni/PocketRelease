import type { ToolSource } from "@tensorpass/aiconnect";
import type { ReleaseChat } from "../../../domain/companion/release-chat.ts";
import type { chatContent } from "../../../presentation/companion/chat-content.ts";
import type { ChatConfig } from "../../config/chat-config.ts";
import { instructionsFor } from "./instructions.ts";
import { chatTag, loadElements } from "./load-elements.ts";
import { readNotesTool, releaseTools } from "./tools.ts";

export function createAiConnectChat(
  host: HTMLElement,
  config: ChatConfig,
  content: typeof chatContent,
): ReleaseChat {
  return {
    async mount(session) {
      const attributes = {
        variant: "inline",
        heading: content.heading(session.notes.id),
        intro: content.intro,
        placeholder: content.placeholder,
        suggestions: JSON.stringify(session.suggestions),
        system: instructionsFor(session.notes.id),
        "tool-labels": JSON.stringify({ [readNotesTool]: content.readNotesLabel }),
        "free-answers": "false",
        credit: "",
      };
      try {
        await loadElements();
        const element = document.createElement(chatTag) as HTMLElement & { tools: ToolSource };
        for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
        if (config.siteKey) element.setAttribute("site-key", config.siteKey);
        element.tools = releaseTools(session);
        host.replaceChildren(element);
        return "ready";
      } catch {
        return "failed";
      }
    },
  };
}
