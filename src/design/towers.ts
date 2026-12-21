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
export const towerById = (id: string) => STAFFS.find((t) => t.id === id);

/** One row of public/towers.json: id, place, dedication, bells, county, 1 if he rang there, and 1 if outside England (the "county" is then the country). */
export type TowerRow = [id: string, place: string, dedication: string, bells: number, county: string, rang: 0 | 1, beyond?: 1];

/** A list fetched once and then kept. now() is the list if it has already arrived, so a page he goes back to is drawn whole. */
export type Kept<T> = { (): Promise<T>; now: () => T | null };
export function fetchOnce<T>(file: string, empty: T): Kept<T> {
  let wait: Promise<T> | null = null, here: T | null = null;
  const load = () => (wait ??= fetch(import.meta.env.BASE_URL + file)
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; })
    .then((v) => (here = v))
    .catch(() => { wait = null; return empty; }));
  return Object.assign(load, { now: () => here });
}
/** The full list of towers. */
export const loadTowers = fetchOnce<TowerRow[]>('towers.json', []);

/** Dove's short forms written out in full, so a dedication reads as it would on a notice board. */
export function fullDedication(d: string): string {
  return d
    .replace(/\bK&M\b/g, 'King and Martyr')
    .replace(/\bCath\b/g, 'Cathedral')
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
export const loadRecords = fetchOnce<Rec[]>('records.json', []);
export const isPeal = (r: Rec) => r.changes >= 5000;
/** "A peal of", "A quarter peal of", or nothing for general ringing. */
export const lengthName = (r: Rec) => (r.changes >= 5000 ? 'A peal of' : r.changes >= 1250 ? 'A quarter peal of' : '');
/** Which bell he rang, in a ringer's words, or '' where the record gives no bell. */
export function hisBell(r: Rec): string {
  const b = r.band.find((x) => x[1] === RINGER)?.[0];
  const top = Math.max(0, ...r.band.map((x) => Number(x[0]) || 0));
  return !b ? '' : b === '1' ? 'the treble' : Number(b) === top ? 'the tenor' : `the ${b}`;
}
/** What he has on record, by kind, leaving out any there are none of: "1 peal, 2 quarter peals". */
export function kinds(list: Rec[]): string {
  const n = [list.filter(isPeal).length, list.filter((r) => !isPeal(r) && lengthName(r)).length, list.filter((r) => !lengthName(r)).length];
  const words = [['peal', 'peals'], ['quarter peal', 'quarter peals'], ['other performance', 'other performances']];
  return n.map((k, i) => (k ? `${k} ${words[i][k === 1 ? 0 : 1]}` : '')).filter(Boolean).join(', ');
}
/** The record that BellBoard itself marks as his first peal. */
export const firstPeal = (list: Rec[] | null): Rec | undefined => list?.find((r) => isPeal(r) && /^First peal\b/.test(r.note));
export const shortDate = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const longDate = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Church photographs, keyed by Dove id (public/photos.json).
export type Photo = { thumb: string; page: string; artist: string; licence: string; w: number; h: number };
export const loadPhotos = fetchOnce<Record<string, Photo>>('photos.json', {});
export const photoSrc = (p: Photo) => (/^https:\/\//.test(p.thumb) ? p.thumb : import.meta.env.BASE_URL + p.thumb);

// Finding a page for a tower.
export const HORTON_ID = '13635';
export const towerHash = (id: string) => (id === HORTON_ID ? '#/notebook' : `#/notebook-tower?id=${id}`);
export const countyHash = (county: string) => `#/notebook-churches?county=${encodeURIComponent(county)}`;
/** Where each tower sits on the outline maps (public/where.json, worked out from Dove's latitude and longitude). */
export const loadWhere = fetchOnce<Record<string, [x: number, y: number]>>('where.json', {});

/** The articles on each church and its place (public/history.json): [church, place], either may be ''. */
export const loadHistory = fetchOnce<Record<string, [church: string, place: string]>>('history.json', {});

const been = new Set<string>();
/** A church with a photograph that he has not ticked, and that he has not been shown since opening the app. */
export async function somewhereNew(): Promise<string> {
  const [rows, photos] = await Promise.all([loadTowers(), loadPhotos()]);
  const marks = rangIds();
  const fits = rows.filter((t) => photos[t[0]] && t[0] !== HORTON_ID && t[3] >= 3 && t[3] <= 12 && !isRang(marks, t[0], onRecord(t[0], t)));
  if (been.size >= fits.length) been.clear();
  const left = fits.filter((t) => !been.has(t[0]));
  const pick = left[Math.floor(Math.random() * left.length)];
  if (pick) been.add(pick[0]);
  return pick?.[0] ?? '';
}

/** Miles between two points on the outline maps, as the crow flies. The maps are plain longitude and latitude, scaled
 *  (57.75 units a degree across, 100 a degree down, Horton at 383.3, 788.3: scripts/build-photos.mjs), so they turn back. */
export function milesBetween(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const at = (p: [number, number]) => [(53.11354 - (p[1] - 788.3) / 100) * rad, ((p[0] - 383.3) / 57.75 - 2.08802) * rad];
  const [la, lo] = at(a), [lb, lob] = at(b);
  const h = Math.sin((lb - la) / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin((lob - lo) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}
/** The towers nearest one tower, nearest first, with the miles to each. Empty when the tower is not on the maps. */
export function nearest(where: Record<string, [number, number]>, id: string, count: number): { id: string; miles: number }[] {
  const here = where[id];
  if (!here) return [];
  return Object.entries(where).filter(([k]) => k !== id).map(([k, at]) => ({ id: k, miles: milesBetween(here, at) }))
    .sort((a, b) => a.miles - b.miles).slice(0, count);
}
/** Miles in words. Positions are good to a tenth of a mile or so, so nothing finer is claimed. */
export const milesWords = (m: number) => (m < 0.75 ? 'under a mile' : m < 1.5 ? 'about a mile' : `about ${Math.round(m)} miles`);
