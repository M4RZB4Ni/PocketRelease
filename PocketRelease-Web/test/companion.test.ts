import assert from "node:assert/strict";
import test from "node:test";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };
import { chatAvailable } from "../src/application/infrastructure/ai-connect/chat.ts";
import type { ReleaseResolution } from "../src/domain/companion/release-resolution.ts";
import { openCompanion, type CompanionView } from "../src/presentation/companion/companion.ts";

async function visit(resolution: ReleaseResolution, chat: "ready" | "failed" | "disabled") {
  const events: string[] = [];
  const view: CompanionView = {
    showNotes: release => events.push(`notes ${release.id}`),
    showStatus: status => events.push(status),
  };
  await openCompanion(resolution, view, {
    available: chat !== "disabled",
    async mount(session) {
      events.push(`mount ${session.notes.id}`);
      if (chat === "failed") throw new Error("SDK unavailable");
    },
  });
  return events;
}

test("resolution failures reach the view without rendering notes or mounting chat", async () => {
  for (const kind of ["invalid-request", "release-not-found", "invalid-catalog", "malformed-data"] as const) {
    assert.deepEqual(await visit({ kind }, "ready"), [kind]);
  }
});

test("notes render first and survive disabled or failed chat", async () => {
  for (const release of releases) {
    const resolution = { kind: "success", release } as const;
    const notes = `notes ${release.id}`;
    assert.deepEqual(await visit(resolution, "disabled"), [notes, "disabled"]);
    for (const outcome of ["ready", "failed"] as const) {
      assert.deepEqual(await visit(resolution, outcome), [notes, "loading", `mount ${release.id}`, outcome]);
    }
  }
});

test("only local development can omit HTTPS and a site key", () => {
  const config = { hostname: "notes.example", protocol: "https:" };
  assert.equal(chatAvailable(config), false);
  assert.equal(chatAvailable({ ...config, siteKey: "wrong" }), false);
  assert.equal(chatAvailable({ ...config, siteKey: " tpk_public " }), true);
  assert.equal(chatAvailable({ ...config, protocol: "http:", siteKey: "tpk_public" }), false);
  for (const hostname of ["localhost", "127.0.0.1"]) {
    assert.equal(chatAvailable({ ...config, protocol: "http:", hostname }), true);
  }
  assert.equal(chatAvailable({ ...config, hostname: "localhost.example" }), false);
});
