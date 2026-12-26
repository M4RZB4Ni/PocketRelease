import type { CompanionStatus, CompanionView } from "./companion.ts";
import type { Release } from "../../domain/model/release.ts";

const catalogMessage = "Release notes are unavailable. Please try again later.";
const messages = {
  "invalid-request": "Invalid release link. Return to PocketRelease and select a release.",
  "release-not-found": "Release unavailable. Return to PocketRelease and select another release.",
  "malformed-data": catalogMessage,
  "invalid-catalog": catalogMessage,
  "startup-failed": "Couldn’t open the companion. Please try again.",
  "sign-in-failed": "Couldn’t resume sign-in. Reopen your release and sign in again.",
  "wallet-return": "Return to the tab where you selected your release to continue with TensorPass.",
  disabled: "Chat is unavailable on this site. You can still read all the release notes.",
  loading: "Loading AI Connect…",
  failed: "Couldn’t load AI Connect. Check your connection and try again.",
};

export class DomCompanionView implements CompanionView {
  readonly #notes = document.querySelector<HTMLElement>("#notes")!;
  readonly #status = document.querySelector<HTMLElement>("#chat [role=status]")!;
  readonly #retry = document.querySelector<HTMLButtonElement>("#chat button")!;
  #hint = "";

  constructor() {
    this.#retry.onclick = () => location.reload();
  }

  showNotes(release: Release): void {
    document.title = `${release.id} · PocketRelease`;
    this.#notes.querySelector("#version")!.textContent = release.id;
    this.#notes.querySelector("h1")!.textContent = release.title;
    const time = this.#notes.querySelector("time")!;
    time.dateTime = release.date;
    time.textContent = new Date(release.date).toLocaleDateString("en-GB", {
      dateStyle: "long", timeZone: "UTC",
    });
    this.#notes.querySelector("ul")!.replaceChildren(...release.changes.map(change => {
      const row = document.createElement("li");
      row.textContent = change;
      return row;
    }));
    this.#hint = `Use your own AI account with TensorPass. Check answers against the ${release.id} notes.`;
    this.#notes.hidden = false;
  }

  showStatus(status: CompanionStatus): void {
    if (status === "wallet-return") document.title = "TensorPass · PocketRelease";
    else if (status === "sign-in-failed") document.title = "Sign-in failed · PocketRelease";
    else if (this.#notes.hidden) document.title = "Release unavailable · PocketRelease";
    this.#status.classList.toggle("hint", status === "ready");
    this.#status.textContent = status === "ready" ? this.#hint : messages[status];
    this.#retry.hidden = status !== "failed" && status !== "startup-failed";
  }
}
