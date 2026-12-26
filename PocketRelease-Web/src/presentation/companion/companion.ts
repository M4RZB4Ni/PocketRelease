import type { ReleaseChat } from "../../domain/companion/release-chat.ts";
import type { ReleaseResolution } from "../../domain/companion/release-resolution.ts";
import { ReleaseSession } from "../../domain/companion/release-session.ts";
import type { Release } from "../../domain/model/release.ts";

export type CompanionStatus =
  | Exclude<ReleaseResolution["kind"], "success">
  | "disabled" | "loading" | "failed" | "ready" | "startup-failed" | "sign-in-failed" | "wallet-return";

export interface CompanionView {
  showNotes(release: Release): void;
  showStatus(status: CompanionStatus): void;
}

export async function openCompanion(
  resolution: ReleaseResolution,
  view: CompanionView,
  chat?: ReleaseChat,
): Promise<void> {
  if (resolution.kind !== "success") {
    view.showStatus(resolution.kind);
    return;
  }

  view.showNotes(resolution.release);
  if (!chat) {
    view.showStatus("disabled");
    return;
  }

  view.showStatus("loading");
  const status = await chat.mount(new ReleaseSession(resolution.release));
  view.showStatus(status);
}
