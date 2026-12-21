// Staffordshire churches he rang at that have a page. Every fact here is copied from data/photos_progress.jsonl
// (Dove's tower id, place, dedication and number of bells); nothing is filled in from memory.
// Dove's short forms are written out in full: "Conf" the Confessor, "Bapt" the Baptist, "&" and.
export type Tower = { id: string; place: string; dedication: string; bells: number };
export const STAFFS: Tower[] = [
  { id: '11278', place: 'Biddulph', dedication: 'St Lawrence', bells: 6 },
  { id: '12033', place: 'Draycott in the Moors', dedication: 'St Margaret', bells: 8 },
  { id: '15792', place: 'Ellastone', dedication: 'St Peter', bells: 6 },
  { id: '16714', place: 'Kingsley', dedication: 'St Werburgh', bells: 6 },
  { id: '11585', place: 'Leek', dedication: 'St Edward the Confessor', bells: 10 },
  { id: '16315', place: 'Mayfield', dedication: 'St John the Baptist', bells: 6 },
  { id: '11221', place: 'Norton in the Moors', dedication: 'St Bartholomew', bells: 8 },
  { id: '12603', place: 'Sheen', dedication: 'St Luke', bells: 6 },
];
// Named by him, but the list has two churches in the place, or none, so no page until he says which.
export const STAFFS_TO_COME = ['Cheadle', 'Hanley', 'Keele', 'Stoke', 'Stone'];
export const towerById = (id: string) => STAFFS.find((t) => t.id === id);

/** One row of public/towers.json: id, place, dedication, bells, county, and 1 if he rang there. */
export type TowerRow = [id: string, place: string, dedication: string, bells: number, county: string, rang: 0 | 1];
let list: Promise<TowerRow[]> | null = null;
/** The full list is fetched once, only by the pages that need it. */
export const loadTowers = (): Promise<TowerRow[]> =>
  (list ??= fetch(import.meta.env.BASE_URL + 'towers.json').then((r) => (r.ok ? (r.json() as Promise<TowerRow[]>) : [])).catch(() => { list = null; return []; }));

/** Dove's short forms written out in full, so a dedication reads as it would on a notice board. */
export function fullDedication(d: string): string {
  return d
    .replace(/\bK&M\b/g, 'King and Martyr')
    .replace(/\s*&\s*/g, ' and ')
    .replace(/\bS (?=[A-Z])/g, 'St ')
    .replace(/\bMary V\b/g, 'Mary the Virgin')
    .replace(/\bBapt\b/g, 'the Baptist')
    .replace(/\bEv\b/g, 'the Evangelist')
    .replace(/\bAp\b/g, 'the Apostle')
    .replace(/\bConf\b/g, 'the Confessor')
    .replace(/\bMagd\b/g, 'Magdalene')
    .replace(/\bGt\b/g, 'the Great');
}
