import { describe, expect, it } from 'vitest';
import { rounds } from './placeNotation';
import { blowInterval, blows, rowSeconds, rowStart, strokeOf, towerPaceRowSeconds } from './rhythm';

const MS = 1e-3;

describe('rhythm (E-04)', () => {
  it('rings Horton at 2.1 seconds a row at tower pace', () => {
    expect(towerPaceRowSeconds(6, 919)).toBeCloseTo(2.1, 6);
  });

  it('has three speeds, tower pace in the middle', () => {
    const [steady, tower, brisk] = (['steady', 'tower', 'brisk'] as const).map((s) => rowSeconds(s, 6, 919));
    expect(steady).toBeGreaterThan(tower);
    expect(brisk).toBeLessThan(tower);
  });

  it('rings heavier bells more slowly', () => {
    expect(towerPaceRowSeconds(6, 2000)).toBeGreaterThan(towerPaceRowSeconds(6, 919));
    expect(towerPaceRowSeconds(6, 400)).toBeLessThan(towerPaceRowSeconds(6, 919));
  });

  it('alternates handstroke and backstroke, starting at handstroke', () => {
    expect([0, 1, 2, 3].map(strokeOf)).toEqual(['hand', 'back', 'hand', 'back']);
  });

  it('leaves exactly one blow of gap before each handstroke and none before a backstroke', () => {
    const interval = blowInterval(2.1, 6);
    const times = [...blows(Array.from({ length: 12 }, () => rounds(6)), interval)].map((b) => b.time);
    expect(times).toHaveLength(72);
    for (let i = 1; i < times.length; i++) {
      const gap = times[i] - times[i - 1];
      const startsHandstroke = i % 12 === 0;
      expect(Math.abs(gap - (startsHandstroke ? 2 : 1) * interval)).toBeLessThan(MS);
    }
  });

  it('averages 2.1 seconds a row over whole pulls at Horton', () => {
    const interval = blowInterval(2.1, 6);
    expect(rowStart(20, 6, interval) / 20).toBeCloseTo(2.1, 9);
  });
});
