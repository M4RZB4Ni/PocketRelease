import releases from "../../PocketRelease-Shared/releases.json" with { type: "json" };

export type Release = Readonly<(typeof releases)[number]>;

// Only an exact, unique ID from the bundled catalog may select a release.
export function selectedRelease(ids: readonly string[]): Release | undefined {
  if (ids.length !== 1) return;
  const matches = releases.filter(item => item.id === ids[0]);
  return matches.length === 1 ? matches[0] : undefined;
}
