import assert from "node:assert/strict";
import test from "node:test";
import manifest from "../package.json" with { type: "json" };
import lock from "../package-lock.json" with { type: "json" };

// npm ci accepts a lock entry with no integrity field.
test("AI Connect runtime and types pin the same version with registry integrity", () => {
  const version = manifest.dependencies["@tensorpass/aiconnect-elements"];
  assert.equal(manifest.devDependencies["@tensorpass/aiconnect"], version);
  for (const name of ["@tensorpass/aiconnect", "@tensorpass/aiconnect-elements"] as const) {
    const entry = lock.packages[`node_modules/${name}`];
    assert.equal(entry.version, version);
    assert.match(entry.integrity, /^sha512-[A-Za-z0-9+/]+={0,2}$/);
  }
});
