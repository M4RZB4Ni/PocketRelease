import type { ToolSource } from "@tensorpass/aiconnect";
import sdkUrl from "@tensorpass/aiconnect-elements/aiconnect-elements.js?url";
import { instructions, releaseTools } from "./assistant.ts";
import type { Release } from "./release.ts";

const key = (import.meta.env.VITE_TENSORPASS_SITE_KEY as string | undefined)?.trim();

function loadElements(): Promise<void> {
  if (customElements.get("aiconnect-chat")) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const timer = window.setTimeout(failed, 15000);
    function failed() {
      clearTimeout(timer);
      script.remove();
      reject(new Error("Chat did not load"));
    }
    script.src = sdkUrl;
    script.onerror = failed;
    script.onload = () => {
      clearTimeout(timer);
      if (customElements.get("aiconnect-chat")) resolve();
      else failed();
    };
    document.head.append(script);
  });
}

export async function startChat(chat: HTMLElement, item: Release) {
  const status = chat.querySelector<HTMLElement>('[role="status"]')!;
  const retry = chat.querySelector("button")!;
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  if (!local && (location.protocol !== "https:" || !key?.startsWith("tpk_"))) {
    status.textContent = "Chat is unavailable on this site. You can still read all the release notes.";
    return;
  }
  status.textContent = "Loading AI Connect…";
  try {
    await loadElements();
    const element = document.createElement("aiconnect-chat") as HTMLElement & { tools: ToolSource };
    const attributes = {
      variant: "inline",
      heading: `PocketTrail ${item.id}`,
      intro: "Ask about this release",
      placeholder: "Ask about a change…",
      suggestions: JSON.stringify(item.questions),
      system: instructions(item),
      "tool-labels": JSON.stringify({ read_release_notes: "Reading release notes" }),
      "free-answers": "false",
      credit: "",
    };
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    if (key) element.setAttribute("site-key", key);
    element.tools = releaseTools(item);
    const hint = document.createElement("p");
    hint.textContent = `Use your own AI account with TensorPass. Check answers against the ${item.id} notes.`;
    hint.className = "hint";
    chat.replaceChildren(element, hint);
  } catch {
    status.textContent = "Couldn’t load AI Connect. Check your connection and try again.";
    retry.hidden = false;
    retry.onclick = () => location.reload();
  }
}
