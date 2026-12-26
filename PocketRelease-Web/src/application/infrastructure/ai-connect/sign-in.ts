import { finishSignIn } from "@tensorpass/aiconnect/callback";

const redirectKey = "pocketrelease:sign-in-redirect";

// Consume the marker on the next page, even if the visitor interrupted the
// redirect and reopened a release. Reading notes never requires storage.
export function takeSignInRedirect(): boolean {
  try {
    const redirected = sessionStorage.getItem(redirectKey) === "1";
    if (redirected) sessionStorage.removeItem(redirectKey);
    return redirected;
  } catch {
    return false;
  }
}

// OpenRouter can omit state. Leave matching and the pending request to the SDK,
// but never let a duplicate or conflicting result select the first value.
async function isPendingSignIn(params: URLSearchParams): Promise<boolean> {
  const results = [...params.getAll("code"), ...params.getAll("error")];
  const states = params.getAll("state");
  if (results.length !== 1 || !results[0]?.trim() || states.length > 1 || states.some(s => !s.trim())) {
    return false;
  }
  const { isSignInReturn } = await import("@tensorpass/aiconnect");
  return isSignInReturn(location.href);
}

// The provider can drop or change the selector. Always let the SDK return to
// its saved URL first. Only the next page in this tab should mount the widget
// to finish that redirect. The marker contains no OAuth data.
export async function resumeSignIn(
  params: URLSearchParams, redirected: boolean,
): Promise<"handled" | "mount" | "failed"> {
  if (!await isPendingSignIn(params)) return "failed";
  if (redirected) return params.has("release") ? "mount" : "failed";

  // Fail before requesting a redirect if the tab cannot remember it.
  try {
    sessionStorage.setItem(redirectKey, "1");
  } catch {
    return "failed";
  }
  const result = finishSignIn();
  if (result !== "redirect") sessionStorage.removeItem(redirectKey);
  return result === "none" ? "failed" : "handled";
}

export function clearSignInReturn(releaseId?: string): void {
  if (!window.closed) {
    const query = releaseId ? "?" + new URLSearchParams({ release: releaseId }) : "";
    history.replaceState(history.state, "", location.pathname + query);
  }
}
