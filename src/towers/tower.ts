/**
 * The app's own short record of a tower, as the data converter (F-11) will
 * write it into the index. Search, A to Z, nearest tower and the photo
 * matcher all work from this, so they do not depend on the layout of
 * Dove's files.
 */
export interface TowerSummary {
  /** Dove's numeric tower id. */
  id: number;
  /** Place name, e.g. "Horton". */
  place: string;
  /** Dedication, e.g. "S Michael & All Angels". May be empty. */
  dedication: string;
  /** County or area, as the index groups them. */
  county: string;
  bells: number;
  /** Position in degrees, where known. */
  lat?: number;
  lon?: number;
}

/** Lower case, accents and punctuation removed, single spaces: for comparing names. */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
