/**
 * The next tower (C-12), without the screen: the nearest tower he has not
 * marked, from where he is looking. Distance is in a straight line, not by
 * road, and is said that way.
 */
import type { TowerSummary } from './tower';

const EARTH_RADIUS_KM = 6371.0088;
export const KM_PER_MILE = 1.609344;

export interface Point {
  lat: number;
  lon: number;
}

/** Great-circle distance in kilometres. */
export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface Nearest {
  tower: TowerSummary;
  km: number;
  miles: number;
}

const placed = (t: TowerSummary): t is TowerSummary & Point =>
  typeof t.lat === 'number' && typeof t.lon === 'number' && Number.isFinite(t.lat) && Number.isFinite(t.lon);

/** The nearest tower to `from` that is not `from` itself and not in `marked`, or null. */
export function nearestUnmarked(
  from: TowerSummary,
  towers: readonly TowerSummary[],
  marked: ReadonlySet<number>,
): Nearest | null {
  if (!placed(from)) return null;
  let best: Nearest | null = null;
  for (const t of towers) {
    if (t.id === from.id || marked.has(t.id) || !placed(t)) continue;
    const km = distanceKm(from, t);
    if (!best || km < best.km || (km === best.km && t.id < best.tower.id)) best = { tower: t, km, miles: km / KM_PER_MILE };
  }
  return best;
}
