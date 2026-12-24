import assert from "node:assert/strict";
import test from "node:test";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };
import { resolveChatConfig } from "../src/application/config/chat-config.ts";
import type { ReleaseResolution } from "../src/domain/companion/release-resolution.ts";
import { openCompanion, type CompanionView } from "../src/presentation/companion/companion.ts";

async function visit(resolution: ReleaseResolution, chat: "ready" | "failed" | "disabled") {
  const events: string[] = [];
  const view: CompanionView = {
    showNotes: release => events.push(`notes ${release.id}`),
    showStatus: status => events.push(status),
  };
  await openCompanion(resolution, view, chat === "disabled" ? undefined : {
    async mount(session) {
      events.push(`mount ${session.notes.id}`);
      return chat;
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
  const host = { hostname: "notes.example", protocol: "https:" };
  assert.equal(resolveChatConfig(host), undefined);
  assert.equal(resolveChatConfig(host, "wrong"), undefined);
  assert.deepEqual(resolveChatConfig(host, " tpk_public "), { siteKey: "tpk_public" });
  assert.equal(resolveChatConfig({ ...host, protocol: "http:" }, "tpk_public"), undefined);
  for (const hostname of ["localhost", "127.0.0.1"]) {
    assert.ok(resolveChatConfig({ protocol: "http:", hostname }));
  }
  assert.equal(resolveChatConfig({ ...host, hostname: "localhost.example" }), undefined);
});
