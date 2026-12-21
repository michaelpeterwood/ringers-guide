/**
 * Typing search (C-12), without the screen. Results start at the third
 * letter. Place names that begin with what he typed come first, then places
 * with a word that begins with it, then dedications and counties.
 */
import { type TowerSummary, fold } from './tower';

export const MIN_LETTERS = 3;
export const MAX_RESULTS = 50;

function rank(t: TowerSummary, q: string): number | null {
  const place = fold(t.place);
  if (place.startsWith(q)) return 0;
  if (place.split(' ').some((w) => w.startsWith(q))) return 1;
  if (place.includes(q)) return 2;
  if (fold(t.dedication).split(' ').some((w) => w.startsWith(q))) return 3;
  if (fold(t.county).split(' ').some((w) => w.startsWith(q))) return 4;
  return null;
}

const collator = new Intl.Collator('en-GB', { sensitivity: 'base', numeric: true });

export function searchTowers(towers: readonly TowerSummary[], typed: string, limit = MAX_RESULTS): TowerSummary[] {
  const q = fold(typed);
  if (q.replace(/ /g, '').length < MIN_LETTERS) return [];
  const hits: { t: TowerSummary; r: number }[] = [];
  for (const t of towers) {
    const r = rank(t, q);
    if (r !== null) hits.push({ t, r });
  }
  hits.sort((a, b) => a.r - b.r || collator.compare(a.t.place, b.t.place) || a.t.id - b.t.id);
  return hits.slice(0, limit).map((h) => h.t);
}
