import type { ReleaseCatalog } from "../model/release.ts";

export type ReleaseLoadFailure =
  | { kind: "malformed-data" }
  | { kind: "invalid-catalog" };

export type ReleaseLoadResult = { kind: "success"; catalog: ReleaseCatalog } | ReleaseLoadFailure;

export interface ReleaseRepository {
  load(): ReleaseLoadResult;
}
