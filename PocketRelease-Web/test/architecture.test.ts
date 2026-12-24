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
  const [layer, feature, integration] = relative(root, file).split(sep);
  if (!layer) return false;
  if (specifier.startsWith("@tensorpass/")) {
    return layer === "application" && feature === "infrastructure" && integration === "ai-connect";
  }
  if (!specifier.startsWith(".")) return false;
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
    // Only composition and SDK script loading need Vite's environment.
    const normalized = path.split(sep).join("/");
    if (normalized !== "application/main.ts" && normalized !== "application/infrastructure/ai-connect/load-elements.ts"
      && /\bimport\.meta\.env\b/.test(source)) violations.push(`${path} -> import.meta.env`);
    // Include type-only imports, re-exports and dynamic imports with literal paths.
    for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
      if (!permitted(file, fileName)) violations.push(`${path} -> ${fileName}`);
    }
  }
  assert.deepEqual(seen, new Set(allowed.keys()));
  assert.deepEqual(violations, []);
});

test("SDK imports, shared data and feature dependencies stay with their owners", () => {
  const cases: [string, string, boolean][] = [
    ["application/infrastructure/ai-connect/chat.ts", "@tensorpass/aiconnect", true],
    ["application/main.ts", "@tensorpass/aiconnect-elements/aiconnect-elements.js?url", false],
    ["domain/model/release.ts", "node:fs", false],
    ["data/repository.ts", "../../domain/model/release.ts", false],
    ["data/repository.ts", "../domain/model/release.ts", true],
    ["data/repository.ts", "../../../PocketRelease-Shared/releases.json", true],
    ["application/main.ts", "../../../PocketRelease-Shared/releases.json", false],
    ["presentation/companion/view.ts", "./companion.ts", true],
    ["presentation/companion/view.ts", "../other/view.ts", false],
    ["presentation/companion/view.ts", "../../application/main.ts", false],
  ];
  for (const [file, dependency, expected] of cases) {
    assert.equal(permitted(resolve(root, file), dependency), expected, `${file} -> ${dependency}`);
  }
});

test("domain compiles without browser, Vite or Node globals", () => {
  const files = globSync("domain/**/*.ts", { cwd: root }).map(path => resolve(root, path));
  assert.ok(files.length);
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ["lib.es2023.d.ts"], types: [], allowImportingTsExtensions: true, noEmit: true, strict: true,
  });
  const errors = ts.getPreEmitDiagnostics(program).map(d => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
  assert.deepEqual(errors, []);
});
