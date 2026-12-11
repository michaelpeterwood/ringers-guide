import { describe, expect, it } from 'vitest';
import { type Method, builtInMethods, coveringBell, methodRows, ringingBells } from './method';
import { isRounds, isValidChange, plainCourse, rowToString } from './placeNotation';
import { stageName, stagesForTower } from './stages';

// Test-only entries to exercise covering; app methods come from the library file.
const doubles: Method = { title: 'Plain Bob Doubles', stage: 5, notation: '5.1.5.1.5,125', source: 'cccbr' };

describe('stage names', () => {
  it('names every stage from 5 to 12', () => {
    expect([5, 6, 7, 8, 9, 10, 11, 12].map(stageName)).toEqual([
      'Doubles', 'Minor', 'Triples', 'Major', 'Caters', 'Royal', 'Cinques', 'Maximus',
    ]);
  });

  it('lists the stages a six can ring, heaviest first', () => {
    expect(stagesForTower(6)).toEqual([6, 5, 4, 3]);
  });
});

describe('built-in methods', () => {
  it('puts Rounds then Plain Hunt at the top', () => {
    expect(builtInMethods(6).map((m) => m.title)).toEqual(['Rounds', 'Plain Hunt on 6']);
  });

  it('Rounds stays in rounds', () => {
    for (const row of methodRows(builtInMethods(8)[0], 8, 10)) expect(isRounds(row)).toBe(true);
  });
});

describe('covering (E-03)', () => {
  const cases: [number, number][] = [
    [5, 6], // Doubles on six
    [7, 8], // Triples on eight
    [9, 10], // Caters on ten
    [11, 12], // Cinques on twelve
  ];
  for (const [stage, tower] of cases) {
    it(`${stageName(stage)} on ${tower} rings with the tenor covering`, () => {
      const hunt = builtInMethods(stage)[1];
      expect(ringingBells(hunt, tower)).toBe(tower);
      expect(coveringBell(hunt, tower)).toBe(tower);
      const rows = [...methodRows(hunt, tower, plainCourse([[stage], [1]], stage).changes * 4)];
      let previous: readonly number[] | null = null;
      for (const row of rows) {
        expect(row).toHaveLength(tower);
        expect(row[tower - 1]).toBe(tower);
        if (previous) expect(isValidChange(previous, row)).toBe(true);
        previous = row;
      }
    });
  }

  it('covers behind a library method too', () => {
    const rows = [...methodRows(doubles, 6, 40)];
    expect(rows.every((r) => r[5] === 6)).toBe(true);
    expect(rowToString(rows[39])).toBe('123456');
  });

  it('does not cover with an even stage, or when there is no spare bell', () => {
    expect(coveringBell(builtInMethods(6)[1], 8)).toBeNull();
    expect(coveringBell(doubles, 5)).toBeNull();
  });

  it('refuses a method with more bells than the tower', () => {
    expect(() => ringingBells(builtInMethods(8)[1], 6)).toThrow(RangeError);
  });
});
