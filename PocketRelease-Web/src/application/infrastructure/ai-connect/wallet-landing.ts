import type { ChatConfig } from "../../config/chat-config.ts";

// TensorPass opens the origin root, possibly in a different tab from the release.
// The SDK alone validates the fragment, adopts its pending session and starts the connection.
export async function bootstrapWallet(config: ChatConfig | undefined): Promise<boolean> {
  try {
    if (!config || location.pathname !== "/" || location.search) return false;
    const { AiConnect } = await import("@tensorpass/aiconnect");
    new AiConnect({ ...config, freeAnswers: false });
    // Consumption does not imply that the wallet connected or granted approval.
    return !location.hash;
  } finally {
    // Do not leave an unconsumed or malformed callback in the browser history.
    if (location.hash.startsWith("#tensorpass-bind=")) {
      history.replaceState(history.state, "", location.pathname);
    }
  }
}
