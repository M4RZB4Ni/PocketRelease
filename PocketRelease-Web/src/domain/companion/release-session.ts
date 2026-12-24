import type { Release } from "../model/release.ts";

// A conversation can read one snapshot. Suggested questions are separate from the evidence.
export class ReleaseSession {
  readonly notes: Pick<Release, "id" | "title" | "date" | "changes">;
  readonly suggestions: readonly string[];

  constructor({ id, title, date, changes, questions }: Release) {
    this.notes = Object.freeze({ id, title, date, changes: Object.freeze([...changes]) });
    this.suggestions = Object.freeze([...questions]);
    Object.freeze(this);
  }
}
