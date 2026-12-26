import { finishSignIn } from "@tensorpass/aiconnect/callback";

// OpenRouter can omit state. Leave matching and the pending request to the SDK,
// but never let a duplicate or conflicting result select the first value.
export async function isPendingSignIn(params: URLSearchParams): Promise<boolean> {
  const results = [...params.getAll("code"), ...params.getAll("error")];
  const states = params.getAll("state");
  if (results.length !== 1 || !results[0]?.trim() || states.length > 1 || states.some(s => !s.trim())) {
    return false;
  }
  const { isSignInReturn } = await import("@tensorpass/aiconnect");
  return isSignInReturn(location.href);
}

// Some providers drop the release query. AI Connect matches the pending sign-in
// and either answers the opener or returns this tab to the original release.
export function resumeSignIn(): boolean {
  const result = finishSignIn();
  if (result !== "redirect" && !window.closed) {
    history.replaceState(history.state, "", location.pathname);
  }
  return result !== "none";
}
