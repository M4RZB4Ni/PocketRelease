import assert from "node:assert/strict";
import test from "node:test";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };
import { instructions, releaseTools } from "../src/assistant.ts";
import { selectedRelease } from "../src/release.ts";

test("the three stable IDs resolve to the canonical fixture", () => {
  assert.deepEqual(releases.map(r => r.id), ["v1.2.0", "v1.1.0", "v1.0.0"]);
  for (const release of releases) {
    assert.deepEqual(selectedRelease([release.id]), release);
    assert.ok(release.changes.length && release.questions.length >= 2);
    assert.match(release.id, /^v\d+\.\d+\.\d+$/);
  }
});

test("reject missing, unknown, repeated and injected release IDs", () => {
  for (const ids of [[], [""], ["v3"], ["v1.2.0", "v1.2.0"], ["v1.2.0&x=y"], ["__proto__"]]) {
    assert.equal(selectedRelease(ids), undefined);
  }
});

test("each chat has its own instructions and returns only its selected notes", async () => {
  assert.equal(new Set(releases.map(instructions)).size, releases.length);
  for (const release of releases) {
    const tools = releaseTools(release);
    const definitions = await tools.listTools();
    assert.equal(definitions.length, 1);
    assert.equal(definitions[0]?.annotations?.readOnlyHint, true);
    assert.ok(instructions(release).includes(release.id));
    const { id, title, date, changes } = release;
    assert.equal(await tools.callTool("read_release_notes", {}), JSON.stringify({ id, title, date, changes }));
  }
});

test("no tool can choose a release, navigate or write", async () => {
  const tools = releaseTools(releases[0]!);
  for (const args of [{ id: "v1.0.0" }, { url: "https://example.org" }, [], new Date(), null, 0, ""]) {
    await assert.rejects(tools.callTool("read_release_notes", args as Record<string, unknown>));
  }
  await assert.rejects(tools.callTool("delete_release", {}));
});
