import assert from "node:assert/strict";
import test from "node:test";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };
import { BundledReleaseRepository } from "../src/data/bundled-release-repository.ts";
import { ReleaseSession } from "../src/domain/companion/release-session.ts";
import { releaseTools } from "../src/application/infrastructure/ai-connect/tools.ts";

test("the bundled releases resolve by ID and preserve the original notes", () => {
  const result = new BundledReleaseRepository().load();
  assert.equal(result.kind, "success");
  const { catalog } = result;
  assert.deepEqual(releases.map(r => r.id), ["v1.2.0", "v1.1.0", "v1.0.0"]);
  for (const release of releases) {
    assert.deepEqual(catalog.find(release.id), release);
    assert.ok(release.changes.length && release.questions.length >= 2);
    assert.match(release.id, /^v\d+\.\d+\.\d+$/);
  }
});

test("incomplete or ambiguous input invalidates the entire catalog", () => {
  const first = releases[0]!;
  const second = releases[1]!;
  for (const bad of [
    null, first, { ...second, id: "v1.2.0&x=y" }, { ...second, date: "2026-02-29" },
    { ...second, title: " " }, { ...second, changes: [] }, { ...second, changes: [42] },
    { ...second, questions: [""] },
  ]) {
    assert.notEqual(new BundledReleaseRepository([first, bad]).load().kind, "success");
  }
  assert.equal(new BundledReleaseRepository({}).load().kind, "malformed-data");
  assert.equal(new BundledReleaseRepository([first, first]).load().kind, "invalid-catalog");
  assert.equal(new BundledReleaseRepository([]).load().kind, "invalid-catalog");
});

test("a new release can be added without changing routing or exposing extra fields", () => {
  const source = { ...releases[0]!, id: "v10.22.333", changes: ["Original"], internal: "draft" };
  const result = new BundledReleaseRepository([source]).load();
  assert.equal(result.kind, "success");
  const { catalog } = result;
  source.changes[0] = "Modified later";
  const item = catalog.find(source.id)!;
  assert.deepEqual(item.changes, ["Original"]);
  const notes = JSON.parse(new ReleaseSession(item).readNotes());
  assert.deepEqual(notes, { id: source.id, title: source.title, date: source.date, changes: ["Original"] });
});

test("each chat has its own instructions and returns only its selected notes", async () => {
  const sessions = releases.map(release => new ReleaseSession(release));
  assert.equal(new Set(sessions.map(session => session.instructions)).size, releases.length);
  for (const [index, session] of sessions.entries()) {
    const tools = releaseTools(session);
    const definitions = await tools.listTools();
    assert.equal(definitions.length, 1);
    assert.equal(definitions[0]?.annotations?.readOnlyHint, true);
    assert.ok(session.instructions.includes(session.id));
    const { id, title, date, changes, questions } = releases[index]!;
    assert.deepEqual(session.suggestions, questions);
    assert.equal(await tools.callTool("read_release_notes", {}), JSON.stringify({ id, title, date, changes }));
  }
});

test("no tool can choose a release, navigate or write", async () => {
  const tools = releaseTools(new ReleaseSession(releases[0]!));
  for (const args of [
    { id: "v1.0.0" }, { url: "https://example.org" }, [], new Date(), null, 0, "",
    Object.create({ id: "v1" }), { [Symbol("hidden")]: 1 },
  ]) {
    await assert.rejects(tools.callTool("read_release_notes", args as Record<string, unknown>));
  }
  await assert.rejects(tools.callTool("delete_release", {}));
});
