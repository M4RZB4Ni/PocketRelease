import bundle from "../../../PocketRelease-Shared/releases.json" with { type: "json" };
import { ReleaseCatalog, type Release } from "../domain/model/release.ts";
import type { ReleaseLoadResult, ReleaseRepository } from "../domain/repository/release-repository.ts";

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}

function isReleaseRecord(value: unknown): value is Release {
  if (value === null || typeof value !== "object") return false;
  const { id, title, date, changes, questions } = value as Partial<Release>;
  return typeof id === "string" && typeof title === "string" && typeof date === "string" &&
    isStringList(changes) && isStringList(questions);
}

export class BundledReleaseRepository implements ReleaseRepository {
  readonly #records: unknown;

  constructor(records: unknown = bundle) {
    this.#records = records;
  }

  load(): ReleaseLoadResult {
    const records = this.#records;
    if (!Array.isArray(records) || !records.every(isReleaseRecord)) return { kind: "malformed-data" };
    const catalog = ReleaseCatalog.create(records);
    return catalog ? { kind: "success", catalog } : { kind: "invalid-catalog" };
  }
}
