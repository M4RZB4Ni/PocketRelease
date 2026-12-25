import { finishSignIn } from "@tensorpass/aiconnect/callback";

// Some providers drop the release query. AI Connect matches the pending sign-in
// and either answers the opener or returns this tab to the original release.
export function resumeSignIn(): boolean {
  const result = finishSignIn();
  if (result !== "redirect" && !window.closed) {
    history.replaceState(history.state, "", location.pathname);
  }
  return result !== "none";
}
