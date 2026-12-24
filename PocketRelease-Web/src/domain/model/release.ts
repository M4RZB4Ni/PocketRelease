export interface Release {
  readonly id: string;
  readonly title: string;
  readonly date: string;
  readonly changes: readonly string[];
  readonly questions: readonly string[];
}

export function isReleaseId(value: string): boolean {
  return /^v\d+\.\d+\.\d+$/.test(value);
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  // A date such as February 30 rolls over to March in JavaScript.
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValid(release: Release): boolean {
  const hasText = (value: string) => value.trim().length > 0;
  return isReleaseId(release.id) && isCalendarDate(release.date) &&
    hasText(release.title) && release.changes.length > 0 &&
    release.changes.every(hasText) && release.questions.every(hasText);
}

export class ReleaseCatalog {
  readonly #byId = new Map<string, Release>();

  private constructor() {}

  static create(records: readonly Release[]): ReleaseCatalog | undefined {
    if (!records.length) return undefined;
    const catalog = new ReleaseCatalog();
    for (const item of records) {
      if (!isValid(item) || catalog.#byId.has(item.id)) return undefined;
      catalog.#byId.set(item.id, Object.freeze({
        id: item.id,
        title: item.title,
        date: item.date,
        changes: Object.freeze([...item.changes]),
        questions: Object.freeze([...item.questions]),
      }));
    }
    return catalog;
  }

  find(id: string): Release | undefined {
    return this.#byId.get(id);
  }
}
