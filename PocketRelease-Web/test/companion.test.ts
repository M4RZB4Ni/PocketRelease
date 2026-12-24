import assert from "node:assert/strict";
import test from "node:test";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };
import { chatAvailable } from "../src/application/infrastructure/ai-connect/chat.ts";
import { BundledReleaseRepository } from "../src/data/bundled-release-repository.ts";
import type { ReleaseChat } from "../src/domain/companion/release-session.ts";
import { openCompanion, type CompanionView } from "../src/presentation/companion/companion.ts";

const repository = new BundledReleaseRepository();

async function visit(ids: string[], options = { available: true, fail: false }) {
  const events: string[] = [];
  const view: CompanionView = {
    showNotes: release => events.push(`notes ${release.id}`),
    showStatus: status => events.push(status),
  };
  const chat: ReleaseChat = {
    available: options.available,
    async mount(session) {
      events.push(`mount ${session.notes.id}`);
      if (options.fail) throw new Error("SDK unavailable");
    },
  };
  await openCompanion(ids, repository, view, chat);
  return events;
}

test("missing, unknown, repeated and injected IDs never load a widget", async () => {
  for (const ids of [[], [""], ["v3"], ["v1.2.0", "v1.2.0"], ["v1.2.0&x=y"], ["__proto__"]]) {
    assert.deepEqual(await visit(ids), ["unavailable"]);
  }
});

test("notes render before the matching chat session starts", async () => {
  for (const { id } of releases) {
    assert.deepEqual(await visit([id]), [`notes ${id}`, "loading", `mount ${id}`, "ready"]);
  }
});

test("disabled chat and SDK errors leave the notes in place", async () => {
  assert.deepEqual(await visit(["v1.1.0"], { available: false, fail: false }), ["notes v1.1.0", "disabled"]);
  assert.deepEqual(await visit(["v1.1.0"], { available: true, fail: true }),
    ["notes v1.1.0", "loading", "mount v1.1.0", "failed"]);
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

test("invalid routes skip storage and invalid catalogs skip chat", async () => {
  const events: string[] = [];
  const view: CompanionView = {
    showNotes() { assert.fail("Unexpected release"); },
    showStatus(status) { events.push(status); },
  };
  const chat: ReleaseChat = { available: true, async mount() { assert.fail("Unexpected chat"); } };
  const unused = { load(): never { return assert.fail("Unexpected load"); } };
  await openCompanion(["v1.0.0", "v1.2.0"], unused, view, chat);
  await openCompanion(["v1.0.0"], new BundledReleaseRepository([]), view, chat);
  await openCompanion(["v1.0.0"], new BundledReleaseRepository(null), view, chat);
  assert.deepEqual(events, ["unavailable", "unavailable", "unavailable"]);
});
