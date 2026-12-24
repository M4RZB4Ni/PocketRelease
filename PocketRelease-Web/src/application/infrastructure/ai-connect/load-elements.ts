export const chatTag = "aiconnect-chat";

export function loadElements(url: string): Promise<void> {
  if (customElements.get(chatTag)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    // Vite injects ESM imports in development. The production asset is the SDK's classic script.
    if (import.meta.env.DEV) script.type = "module";
    const timer = window.setTimeout(failed, 15_000);
    function failed() {
      clearTimeout(timer);
      script.remove();
      reject(new Error("Chat did not load"));
    }
    script.src = url;
    script.onerror = failed;
    script.onload = () => {
      clearTimeout(timer);
      if (customElements.get(chatTag)) resolve();
      else failed();
    };
    document.head.append(script);
  });
}
