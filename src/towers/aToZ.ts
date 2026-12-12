/**
 * A to Z (C-04), without the screen: every tower under the first letter of
 * its place, in alphabetical order, so any tower is three taps away: the
 * letter, then scrolling, then the tower.
 */
import { type TowerSummary, fold } from './tower';

export interface LetterGroup {
  letter: string;
  towers: TowerSummary[];
}

/** The letter a tower files under: the first letter of its place, or "#" for anything else. */
export function letterOf(tower: Pick<TowerSummary, 'place'>): string {
  const first = fold(tower.place).charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
}

const collator = new Intl.Collator('en-GB', { sensitivity: 'base', numeric: true });

/** Towers grouped by letter, letters in order with "#" last; only letters that have towers. */
export function aToZ(towers: readonly TowerSummary[]): LetterGroup[] {
  const groups = new Map<string, TowerSummary[]>();
  for (const t of towers) {
    const l = letterOf(t);
    const list = groups.get(l) ?? [];
    list.push(t);
    groups.set(l, list);
  }
  const letters = [...groups.keys()].sort((a, b) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)));
  return letters.map((letter) => ({
    letter,
    towers: groups
      .get(letter)!
      .slice()
      .sort((a, b) => collator.compare(a.place, b.place) || collator.compare(a.dedication, b.dedication) || a.id - b.id),
  }));
}
