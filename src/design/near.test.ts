import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { milesBetween, milesWords, nearest } from './towers';

const where = JSON.parse(readFileSync('public/where.json', 'utf8')) as Record<string, [number, number]>;
const HORTON = '13635', LEEK = '11585';

describe('towers near here', () => {
  it('measures Horton to Leek as a few miles (they are neighbouring parishes)', () => {
    const m = milesBetween(where[HORTON], where[LEEK]);
    expect(m).toBeGreaterThan(1.5);
    expect(m).toBeLessThan(5);
  });
  it('lists the nearest first, never the tower itself', () => {
    const near = nearest(where, HORTON, 12);
    expect(near).toHaveLength(12);
    expect(near.some((x) => x.id === HORTON)).toBe(false);
    for (let i = 1; i < near.length; i++) expect(near[i].miles).toBeGreaterThanOrEqual(near[i - 1].miles);
    expect(near.some((x) => x.id === LEEK)).toBe(true);
  });
  it('gives nothing for a tower that is not on the maps', () => expect(nearest(where, 'none', 5)).toEqual([]));
  it('says miles in round words', () => {
    expect(milesWords(0.4)).toBe('under a mile');
    expect(milesWords(1.2)).toBe('about a mile');
    expect(milesWords(6.6)).toBe('about 7 miles');
  });
});
