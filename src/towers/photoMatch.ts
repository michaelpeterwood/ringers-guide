/**
 * Matching photographs to towers (C-06), the rule only. A photograph is
 * offered for a tower when its record names the tower's Dove id, or when it
 * was taken within 400 m and its title names both the place and the church.
 * Anything less is no match: no photograph rather than a doubtful one (R4).
 *
 * This does not search any photo site. A build-time script will gather
 * candidates and run them through this rule.
 */
import { distanceKm } from './nearest';
import { type TowerSummary, fold } from './tower';

export const MAX_DISTANCE_M = 400;

export interface PhotoCandidate {
  title: string;
  lat?: number;
  lon?: number;
  /** A Dove tower id the photo's record gives, if any. */
  doveId?: number;
}

export type PhotoMatch =
  | { match: true; by: 'dove-id'; distanceM?: number }
  | { match: true; by: 'nearby-title'; distanceM: number }
  | { match: false; reason: 'too-far' | 'no-position' | 'title-misses-place' | 'title-misses-church' | 'no-church-name' | 'other-tower' };

/** Words in a dedication that do not name the church on their own. */
const COMMON = new Set([
  's', 'st', 'saint', 'saints', 'ss', 'the', 'and', 'of', 'all', 'church', 'chapel', 'parish', 'priory', 'abbey',
  'cathedral', 'minster', 'blessed', 'holy', 'virgin', 'angels', 'in', 'at', 'with', 'our', 'lady',
]);

/** The words of a dedication that name the church, e.g. "S Michael & All Angels" gives ["michael"]. */
export function churchWords(dedication: string): string[] {
  return fold(dedication)
    .split(' ')
    .filter((w) => w.length > 1 && !COMMON.has(w));
}

const hasWord = (text: string, word: string) => ` ${text} `.includes(` ${word} `);

export function matchPhoto(tower: TowerSummary, photo: PhotoCandidate): PhotoMatch {
  const distanceM =
    typeof tower.lat === 'number' && typeof tower.lon === 'number' && typeof photo.lat === 'number' && typeof photo.lon === 'number'
      ? distanceKm({ lat: tower.lat, lon: tower.lon }, { lat: photo.lat, lon: photo.lon }) * 1000
      : undefined;
  if (photo.doveId !== undefined) {
    if (photo.doveId !== tower.id) return { match: false, reason: 'other-tower' };
    return distanceM === undefined ? { match: true, by: 'dove-id' } : { match: true, by: 'dove-id', distanceM };
  }
  if (distanceM === undefined) return { match: false, reason: 'no-position' };
  if (distanceM > MAX_DISTANCE_M) return { match: false, reason: 'too-far' };
  const title = fold(photo.title);
  if (!hasWord(title, fold(tower.place))) return { match: false, reason: 'title-misses-place' };
  const words = churchWords(tower.dedication);
  if (words.length === 0) return { match: false, reason: 'no-church-name' };
  if (!words.some((w) => hasWord(title, w))) return { match: false, reason: 'title-misses-church' };
  return { match: true, by: 'nearby-title', distanceM };
}

/** The best matching photograph for a tower: by Dove id first, then the nearest. */
export function bestPhoto<P extends PhotoCandidate>(tower: TowerSummary, photos: readonly P[]): P | null {
  let best: { p: P; score: number } | null = null;
  for (const p of photos) {
    const m = matchPhoto(tower, p);
    if (!m.match) continue;
    const score = (m.by === 'dove-id' ? 0 : 1e6) + (m.distanceM ?? 0);
    if (!best || score < best.score) best = { p, score };
  }
  return best?.p ?? null;
}
