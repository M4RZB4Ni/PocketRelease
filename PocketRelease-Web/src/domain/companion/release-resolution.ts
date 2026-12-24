import type { Release } from "../model/release.ts";
import type { ReleaseLoadFailure } from "../repository/release-repository.ts";

export type ReleaseResolution =
  | { kind: "success"; release: Release }
  | { kind: "invalid-request" }
  | { kind: "release-not-found" }
  | ReleaseLoadFailure;
