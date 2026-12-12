import { describe, expect, it } from 'vitest';
import { aToZ, letterOf } from './aToZ';
import { KM_PER_MILE, distanceKm, nearestUnmarked } from './nearest';
import { bestPhoto, churchWords, matchPhoto } from './photoMatch';
import { MIN_LETTERS, searchTowers } from './search';
import { type TowerSummary, fold } from './tower';

// Made-up towers for tests only. None is a real place or church.
const T = (id: number, place: string, dedication: string, county: string, lat?: number, lon?: number): TowerSummary => ({
  id, place, dedication, county, bells: 6, lat, lon,
});
const wexley = T(1, 'Upper Wexley', 'S Aldric & All Angels', 'Testshire', 52.0, -2.0);
const wexleyChapel = T(2, 'Upper Wexley', 'S Brannoc', 'Testshire', 52.002, -2.0);
const amble = T(3, 'Amblecote Parva', 'S Mary', 'Mockshire', 52.1, -2.0);
const eel = T(4, 'Éelmoor', 'Christ Church', 'Testshire', 52.0, -2.1);
const numbered = T(5, '2 Oaks', 'S Petroc', 'Mockshire');
const all = [wexley, wexleyChapel, amble, eel, numbered];

describe('fold', () => {
  it('ignores case, accents and punctuation', () => {
    expect(fold("Éelmoor, S Aldric's")).toBe('eelmoor s aldric s');
  });
});

describe('A to Z (C-04)', () => {
  it('files each tower under the first letter of its place, accents ignored', () => {
    expect(letterOf(eel)).toBe('E');
    expect(letterOf(numbered)).toBe('#');
  });

  it('gives only letters that have towers, in order, with "#" last', () => {
    expect(aToZ(all).map((g) => g.letter)).toEqual(['A', 'E', 'U', '#']);
  });

  it('orders towers in a letter by place, then dedication', () => {
    const u = aToZ(all).find((g) => g.letter === 'U')!;
    expect(u.towers.map((t) => t.id)).toEqual([1, 2]);
  });

  it('loses no tower', () => {
    expect(aToZ(all).reduce((n, g) => n + g.towers.length, 0)).toBe(all.length);
  });
});

describe('typing search (C-12)', () => {
  it('shows nothing before the third letter', () => {
    expect(MIN_LETTERS).toBe(3);
    expect(searchTowers(all, 'up')).toEqual([]);
    expect(searchTowers(all, 'upp').map((t) => t.id)).toEqual([1, 2]);
  });

  it('puts places that start with the letters first, then words inside places, then dedications and counties', () => {
    const ids = (q: string) => searchTowers(all, q).map((t) => t.id);
    expect(ids('wex')).toEqual([1, 2]);
    expect(ids('par')).toEqual([3]);
    expect(ids('mar')).toEqual([3]);
    expect(ids('mock')).toEqual([5, 3]);
  });

  it('ignores accents and case', () => {
    expect(searchTowers(all, 'EEL').map((t) => t.id)).toEqual([4]);
  });

  it('keeps to the limit', () => {
    expect(searchTowers(all, 'wex', 1)).toHaveLength(1);
  });
});

describe('next tower (C-12)', () => {
  it('measures straight-line distance', () => {
    expect(distanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(111.195, 2);
    expect(KM_PER_MILE).toBe(1.609344);
  });

  it('finds the nearest tower he has not marked', () => {
    const n = nearestUnmarked(wexley, all, new Set())!;
    expect(n.tower.id).toBe(2);
    expect(n.km).toBeCloseTo(0.222, 2);
    expect(n.miles).toBeCloseTo(n.km / KM_PER_MILE, 9);
  });

  it('skips towers he has marked and towers with no position', () => {
    expect(nearestUnmarked(wexley, all, new Set([2]))!.tower.id).toBe(4);
    expect(nearestUnmarked(wexley, all, new Set([2, 3, 4]))).toBeNull();
    expect(nearestUnmarked(numbered, all, new Set())).toBeNull();
  });
});

describe('photo matching (C-06)', () => {
  const at = (lat: number, lon: number) => ({ lat, lon });

  it('takes the words that name the church from a dedication', () => {
    expect(churchWords('S Aldric & All Angels')).toEqual(['aldric']);
    expect(churchWords('Christ Church')).toEqual(['christ']);
    expect(churchWords('S Mary')).toEqual(['mary']);
  });

  it('matches by Dove id, and refuses a photo that names another tower', () => {
    expect(matchPhoto(wexley, { title: 'anything', doveId: 1 })).toEqual({ match: true, by: 'dove-id' });
    expect(matchPhoto(wexley, { title: 'Upper Wexley, S Aldric', doveId: 2, ...at(52, -2) })).toEqual({ match: false, reason: 'other-tower' });
  });

  it('matches within 400 m when the title names the place and the church', () => {
    const m = matchPhoto(wexley, { title: "Upper Wexley: St Aldric's church", ...at(52.001, -2.0) });
    expect(m.match && m.by).toBe('nearby-title');
  });

  it('refuses anything less', () => {
    const why = (p: Parameters<typeof matchPhoto>[1]) => {
      const m = matchPhoto(wexley, p);
      return m.match ? 'match' : m.reason;
    };
    expect(why({ title: 'Upper Wexley, St Aldric', ...at(52.005, -2.0) })).toBe('too-far');
    expect(why({ title: 'Upper Wexley, St Aldric' })).toBe('no-position');
    expect(why({ title: 'Lower Wexley, St Aldric', ...at(52.001, -2.0) })).toBe('title-misses-place');
    expect(why({ title: 'Upper Wexley church', ...at(52.001, -2.0) })).toBe('title-misses-church');
  });

  it('does not take a word inside another word as the church name', () => {
    const m = matchPhoto(amble, { title: 'Amblecote Parva, Maryport Road', ...at(52.1005, -2.0) });
    expect(m.match).toBe(false);
  });

  it('picks the photo matched by Dove id first, then the nearest', () => {
    const near = { title: 'Upper Wexley S Aldric', ...at(52.0005, -2.0) };
    const nearer = { title: 'Upper Wexley S Aldric', ...at(52.0001, -2.0) };
    const byId = { title: 'x', doveId: 1, ...at(52.003, -2.0) };
    expect(bestPhoto(wexley, [near, nearer])).toBe(nearer);
    expect(bestPhoto(wexley, [near, byId, nearer])).toBe(byId);
    expect(bestPhoto(wexley, [{ title: 'nothing' }])).toBeNull();
  });
});
