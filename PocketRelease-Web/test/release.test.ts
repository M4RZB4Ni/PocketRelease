import assert from "node:assert/strict";
import test from "node:test";
import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };
import { BundledReleaseRepository } from "../src/data/bundled-release-repository.ts";

const first = {
  id: "v10.22.333", date: "2024-02-29", title: "First", changes: ["Original"], questions: ["Why?"],
};
const second = { ...first, id: "v1.0.0" };

test("every bundled release resolves with the published fields and a unique ID", () => {
  const result = new BundledReleaseRepository().load();
  assert.equal(result.kind, "success");
  assert.ok(releases.length > 0);
  assert.equal(new Set(releases.map(r => r.id)).size, releases.length);
  for (const { id, title, date, changes, questions } of releases) {
    assert.match(id, /^v\d+\.\d+\.\d+$/);
    assert.deepEqual(result.catalog.find(id), { id, title, date, changes, questions });
  }
});

test("the project history preserves the four original milestones in newest-first order", () => {
  const milestones = [
    ["v1.3.0", "2026-12-24", "What happens if chat fails to load?", "Try again"],
    ["v1.2.0", "2026-12-24", "Which layers do both clients use?", "Application, Presentation, Domain and Data"],
    ["v1.1.0", "2026-12-23", "What information can the AI tool read?", "read_release_notes"],
    ["v1.0.0", "2026-12-23", "Can I read the notes offline?", "changelog offline"],
  ] as const;
  let previous = -1;
  for (const [id, date, question, evidence] of milestones) {
    const index = releases.findIndex(r => r.id === id);
    assert.ok(index > previous, `Missing or out-of-order milestone ${id}`);
    const release = releases[index]!;
    assert.equal(release.date, date);
    assert.ok(release.questions.includes(question));
    assert.ok(release.changes.some(change => change.includes(evidence)));
    previous = index;
  }
});

test("malformed records reject the entire bundle before domain validation", () => {
  for (const bad of [null, {}, { ...second, title: null }, { ...second, changes: [42] },
    { ...second, questions: undefined }]) {
    assert.equal(new BundledReleaseRepository([first, bad]).load().kind, "malformed-data");
  }
  assert.equal(new BundledReleaseRepository({}).load().kind, "malformed-data");
});

test("well-formed records must satisfy catalog rules together", () => {
  for (const bad of [
    first, { ...second, id: "v1.2.0&x=y" }, { ...second, date: "2026-02-29" },
    { ...second, title: " " }, { ...second, changes: [] }, { ...second, changes: [" "] },
    { ...second, questions: [""] },
  ]) {
    assert.equal(new BundledReleaseRepository([first, bad]).load().kind, "invalid-catalog");
  }
  assert.equal(new BundledReleaseRepository([]).load().kind, "invalid-catalog");
});

test("new releases support optional suggestions and cannot expose or retain mutable input", () => {
  const source = { ...first, changes: ["Original"], internal: "draft" };
  const result = new BundledReleaseRepository([source, { ...second, questions: [] }]).load();
  assert.equal(result.kind, "success");
  source.changes[0] = "Modified later";
  assert.deepEqual(result.catalog.find(source.id), first);
  assert.deepEqual(result.catalog.find(second.id)?.questions, []);
});
