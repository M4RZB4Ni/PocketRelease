import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import test from "node:test";
import ts from "typescript";

const root = resolve(import.meta.dirname, "../src");
const allowed = new Map([
  ["domain", ["domain"]],
  ["data", ["data", "domain"]],
  ["presentation", ["presentation", "domain"]],
  ["application", ["application", "presentation", "data", "domain"]],
]);

function permitted(file: string, specifier: string): boolean {
  const [layer, feature] = relative(root, file).split(sep);
  if (!layer) return false;
  if (specifier.startsWith("@tensorpass/")) return layer === "application";
  if (!specifier.startsWith(".")) return !specifier.startsWith("/");
  const target = resolve(dirname(file), specifier);
  if (target === resolve(root, "../../PocketRelease-Shared/releases.json")) return layer === "data";
  const [dependency, targetFeature] = relative(root, target).split(sep);
  if (!dependency) return false;
  if (layer === "presentation" && dependency === "presentation") return feature === targetFeature;
  return allowed.get(layer)?.includes(dependency) ?? false;
}

test("production imports respect layer boundaries", () => {
  const seen = new Set<string>();
  const violations: string[] = [];
  for (const path of globSync("**/*.ts", { cwd: root })) {
    const file = resolve(root, path);
    seen.add(path.split(sep)[0]!);
    const source = readFileSync(file, "utf8");
    // Include type-only imports, re-exports and dynamic imports with literal paths.
    for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
      if (!permitted(file, fileName)) violations.push(`${path} -> ${fileName}`);
    }
  }
  assert.deepEqual(seen, new Set(allowed.keys()));
  assert.deepEqual(violations, []);
});
