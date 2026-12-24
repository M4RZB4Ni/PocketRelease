import type { ReleaseResolution } from "../domain/companion/release-resolution.ts";
import { isReleaseId } from "../domain/model/release.ts";
import type { ReleaseRepository } from "../domain/repository/release-repository.ts";

export function resolveRelease(ids: readonly string[], repository: ReleaseRepository): ReleaseResolution {
  const [id] = ids;
  if (ids.length !== 1 || !id || !isReleaseId(id)) return { kind: "invalid-request" };

  const result = repository.load();
  if (result.kind !== "success") return result;

  const release = result.catalog.find(id);
  return release ? { kind: "success", release } : { kind: "release-not-found" };
}
