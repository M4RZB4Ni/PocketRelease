export interface ChatConfig {
  readonly siteKey?: string;
}

export function resolveChatConfig(
  { hostname, protocol }: Pick<Location, "hostname" | "protocol">,
  publicKey?: string,
): ChatConfig | undefined {
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  const siteKey = publicKey?.trim();
  if (!local && (protocol !== "https:" || !siteKey?.startsWith("tpk_"))) return undefined;
  return { siteKey };
}
