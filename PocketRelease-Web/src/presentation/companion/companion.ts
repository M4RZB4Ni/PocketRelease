import { ReleaseSession, type ReleaseChat } from "../../domain/companion/release-session.ts";
import type { Release } from "../../domain/model/release.ts";
import type { ReleaseRepository } from "../../domain/repository/release-repository.ts";

export type ChatStatus = "unavailable" | "disabled" | "loading" | "failed" | "ready";

export interface CompanionView {
  showNotes(release: Release): void;
  showStatus(status: ChatStatus): void;
}

export async function openCompanion(
  ids: readonly string[],
  repository: ReleaseRepository,
  view: CompanionView,
  chat: ReleaseChat,
): Promise<void> {
  const [id] = ids;
  if (!id || ids.length !== 1) {
    view.showStatus("unavailable");
    return;
  }
  const result = repository.load();
  const release = result.kind === "success" ? result.catalog.find(id) : undefined;
  if (!release) {
    view.showStatus("unavailable");
    return;
  }

  view.showNotes(release);
  if (!chat.available) {
    view.showStatus("disabled");
    return;
  }

  view.showStatus("loading");
  try {
    await chat.mount(new ReleaseSession(release));
  } catch {
    view.showStatus("failed");
    return;
  }
  view.showStatus("ready");
}
