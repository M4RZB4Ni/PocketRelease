import assert from "node:assert/strict";
import test from "node:test";
import { resolveRelease } from "../src/application/resolve-release.ts";
import { BundledReleaseRepository } from "../src/data/bundled-release-repository.ts";

const record = {
  id: "v10.22.333", title: "Test", date: "2024-02-29", changes: ["Added release notes"], questions: [],
};

test("invalid selectors fail before accessing the catalog", () => {
  const unused = { load(): never { assert.fail("Unexpected load"); } };
  for (const ids of [[], [""], ["v3"], ["v1.0.0", "v1.0.0"], ["v1.2.0&x=y"], ["__proto__"],
    [" v1.2.0"], ["v1.2.0\n"], ["v1.2.0", "v1.1.0"]]) {
    assert.deepEqual(resolveRelease(ids, unused), { kind: "invalid-request" });
  }
});

test("a well-formed ID must match a release exactly", () => {
  const repository = new BundledReleaseRepository([record]);
  assert.deepEqual(resolveRelease([record.id], repository), { kind: "success", release: record });
  assert.deepEqual(resolveRelease(["v10.22.33"], repository), { kind: "release-not-found" });
});

test("resolution preserves structured failures from the repository", () => {
  const resolve = (data: unknown) => resolveRelease([record.id], new BundledReleaseRepository(data));
  assert.deepEqual(resolve([{ ...record, changes: [null] }]), { kind: "malformed-data" });
  assert.deepEqual(resolve([record, record]), { kind: "invalid-catalog" });
});
