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
  // Named by him as "Stoke" and "Stone": Dove lists one tower in each place.
  { id: '15103', place: 'Stoke on Trent', dedication: 'Minster Church of St Peter ad Vincula', bells: 10 },
  { id: '12438', place: 'Stone', dedication: 'St Michael and St Wulfad', bells: 10 },
];
// Named by him, but Dove has two towers in the place (Cheadle, Keele) or none (Hanley), so no page until he says which.
export const STAFFS_TO_COME = ['Cheadle', 'Hanley', 'Keele'];
export const towerById = (id: string) => STAFFS.find((t) => t.id === id);

/** One row of public/towers.json: id, place, dedication, bells, county, 1 if he rang there, and 1 if outside England (the "county" is then the country). */
export type TowerRow = [id: string, place: string, dedication: string, bells: number, county: string, rang: 0 | 1, beyond?: 1];
let list: Promise<TowerRow[]> | null = null;
/** The full list is fetched once, only by the pages that need it. */
export const loadTowers = (): Promise<TowerRow[]> =>
  (list ??= fetch(import.meta.env.BASE_URL + 'towers.json').then((r) => (r.ok ? (r.json() as Promise<TowerRow[]>) : [])).catch(() => { list = null; return []; }));

/** Dove's short forms written out in full, so a dedication reads as it would on a notice board. */
export function fullDedication(d: string): string {
  return d
    .replace(/\bK&M\b/g, 'King and Martyr')
    .replace(/\bCh of\b/g, 'Church of')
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

// "I rang here" marks. Kept on this device only; the app works the same without them.
// A plain id is a church he added. "-id" is a church on record that he has taken off, in case the record is wrong.
const RANG_KEY = 'ringers-guide.rang';
export function rangIds(): Set<string> {
  try { const v: unknown = JSON.parse(localStorage.getItem(RANG_KEY) ?? '[]'); return new Set(Array.isArray(v) ? v.map(String) : []); } catch { return new Set(); }
}
/** Whether a church counts as one he rang at. onRecord: it is in the list of churches already known. */
export const isRang = (marks: Set<string>, id: string, onRecord: boolean) => (onRecord ? !marks.has('-' + id) : marks.has(id));
/** Whether the records already have him ringing at this church. */
export const onRecord = (id: string, row?: TowerRow) => row?.[5] === 1 || !!towerById(id);
/** Ticks or unticks a church, and returns whether it is now ticked. */
export function toggleRang(id: string, record: boolean): boolean {
  const marks = rangIds();
  const key = record ? '-' + id : id;
  if (marks.has(key)) marks.delete(key); else marks.add(key);
  try { localStorage.setItem(RANG_KEY, JSON.stringify([...marks])); } catch { /* private browsing: the mark lasts for this visit only */ }
  return isRang(marks, id, record);
}

/** One performance from public/records.json, copied from BellBoard (data/bellboard.xml: his Staffordshire and Derbyshire performances). Nothing is added or reworded. */
export type Rec = { id: string; date: string; tower: string; changes: number; method: string; details: string; mins: number; band: [bell: string, name: string, conductor: 0 | 1][]; note: string; assoc: string };
/** His name as BellBoard records it, so his line can be picked out of each band. */
export const RINGER = 'Philip Wood';
let recs: Promise<Rec[]> | null = null;
export const loadRecords = (): Promise<Rec[]> =>
  (recs ??= fetch(import.meta.env.BASE_URL + 'records.json').then((r) => (r.ok ? (r.json() as Promise<Rec[]>) : [])).catch(() => { recs = null; return []; }));
export const isPeal = (r: Rec) => r.changes >= 5000;
/** "A peal of", "A quarter peal of", or nothing for general ringing. */
export const lengthName = (r: Rec) => (r.changes >= 5000 ? 'A peal of' : r.changes >= 1250 ? 'A quarter peal of' : '');
/** Which bell he rang, in a ringer's words, or '' where the record gives no bell. */
export function hisBell(r: Rec): string {
  const b = r.band.find((x) => x[1] === RINGER)?.[0];
  const top = Math.max(0, ...r.band.map((x) => Number(x[0]) || 0));
  return !b ? '' : b === '1' ? 'the treble' : Number(b) === top ? 'the tenor' : `the ${b}`;
}
export const longDate = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Church photographs, keyed by Dove id (public/photos.json).
export type Photo = { thumb: string; page: string; artist: string; licence: string; w: number; h: number };
let photoList: Promise<Record<string, Photo>> | null = null;
/** The photo list is large, so it is fetched once, after the page has drawn, and only by pages that show a photograph. */
export const loadPhotos = (): Promise<Record<string, Photo>> => (photoList ??= fetch(import.meta.env.BASE_URL + 'photos.json').then((r) => (r.ok ? (r.json() as Promise<Record<string, Photo>>) : {})).catch(() => { photoList = null; return {}; }));
export const photoSrc = (p: Photo) => (/^https:\/\//.test(p.thumb) ? p.thumb : import.meta.env.BASE_URL + p.thumb);
