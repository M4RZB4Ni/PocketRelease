import { selectedRelease, type Release } from "./release.ts";
import { startChat } from "./chat.ts";

const notes = document.querySelector<HTMLElement>("#notes")!;
const chat = document.querySelector<HTMLElement>("#chat")!;
const release = selectedRelease(new URLSearchParams(location.search).getAll("release"));

if (!release) {
  document.title = "Release unavailable · PocketRelease";
  chat.querySelector('[role="status"]')!.textContent =
    "Release unavailable. Return to PocketRelease and select a release.";
} else {
  renderNotes(release);
  void startChat(chat, release);
}

function renderNotes(item: Release) {
  document.title = `${item.id} · PocketRelease`;
  notes.querySelector("#version")!.textContent = item.id;
  notes.querySelector("h1")!.textContent = item.title;
  const time = notes.querySelector("time")!;
  time.dateTime = item.date;
  time.textContent = new Date(item.date).toLocaleDateString("en-GB", {
    dateStyle: "long", timeZone: "UTC",
  });
  const list = notes.querySelector("ul")!;
  for (const change of item.changes) {
    const row = document.createElement("li");
    row.textContent = change;
    list.append(row);
  }
  notes.hidden = false;
}
