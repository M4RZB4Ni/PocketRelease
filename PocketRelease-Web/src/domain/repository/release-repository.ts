import type { ReleaseCatalog } from "../model/release.ts";

export type ReleaseLoadResult =
  | { kind: "success"; catalog: ReleaseCatalog }
  | { kind: "malformed-data" }
  | { kind: "invalid-catalog" };

export interface ReleaseRepository {
  load(): ReleaseLoadResult;
}
