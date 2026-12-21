import { describe, expect, it } from 'vitest';
import {
  applyChange,
  completeChange,
  isPermutation,
  isRounds,
  isValidChange,
  notationToString,
  parsePlaceNotation,
  plainCourse,
  plainHuntLead,
  rounds,
  rowFromString,
  rowToString,
} from './placeNotation';

// The notation strings below are typed in for these tests only, to check the
// parser. Methods the app offers come from the Central Council library file
// (see scripts/methods), never from this file. The expected lengths are the
// ones the method design (D-08) shows.

describe('rows', () => {
  it('rounds is every bell in order, treble first', () => {
    expect(rowToString(rounds(6))).toBe('123456');
    expect(rowToString(rounds(12))).toBe('1234567890ET');
  });

  it('reads and writes rows with the Central Council characters', () => {
    expect(rowFromString('1234567890ET')).toEqual(rounds(12));
  });

  it('refuses stages outside 3 to 16', () => {
    expect(() => rounds(2)).toThrow(RangeError);
    expect(() => rounds(17)).toThrow(RangeError);
  });
});

describe('changes', () => {
  it('x swaps every pair', () => {
    expect(rowToString(applyChange(rounds(6), completeChange([], 6)))).toBe('214365');
  });

  it('adds the implied external places', () => {
    expect(completeChange([6], 6)).toEqual([1, 6]); // "6" on six bells is 16
    expect(completeChange([2], 6)).toEqual([1, 2]);
    expect(completeChange([3], 5)).toEqual([3]); // 12 and 45 swap round it
    expect(completeChange([2], 5)).toEqual([1, 2, 5]);
    expect(completeChange([1], 5)).toEqual([1]);
  });

  it('refuses x on an odd number of bells', () => {
    expect(() => completeChange([], 5)).toThrow(SyntaxError);
  });

  it('refuses places that strand a bell', () => {
    expect(completeChange([2, 5], 6)).toEqual([1, 2, 5, 6]);
    expect(() => completeChange([2, 4], 6)).toThrow(SyntaxError);
  });
});

describe('parsePlaceNotation', () => {
  it('reads plain notation', () => {
    expect(notationToString(parsePlaceNotation('x16x16', 6))).toBe('x16x16');
  });

  it('reads the comma form as two palindromes', () => {
    expect(notationToString(parsePlaceNotation('x16x16x16,12', 6))).toBe('x16x16x16x16x16x12');
  });

  it('reads the & and + form the same way', () => {
    expect(parsePlaceNotation('&x16x16x16,+12', 6)).toEqual(parsePlaceNotation('x16x16x16,12', 6));
    expect(parsePlaceNotation('&x16x16x16,12', 6)).toEqual(parsePlaceNotation('x16x16x16,12', 6));
  });

  it('reads dots and odd-bell notation', () => {
    expect(notationToString(parsePlaceNotation('5.1.5.1.5,125', 5))).toBe('5.1.5.1.5.1.5.1.5.125');
  });

  it('refuses characters that are not places', () => {
    expect(() => parsePlaceNotation('x1Qx', 6)).toThrow(SyntaxError);
  });
});

/** Every row is a full row of bells and each bell moves at most one place. */
function expectTrueRinging(rows: readonly (readonly number[])[]) {
  for (let i = 0; i < rows.length; i++) {
    expect(isPermutation(rows[i])).toBe(true);
    if (i > 0) expect(isValidChange(rows[i - 1], rows[i])).toBe(true);
  }
}

describe('plain courses', () => {
  for (const stage of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    it(`Plain Hunt on ${stage} comes round after ${2 * stage} changes`, () => {
      const course = plainCourse(plainHuntLead(stage), stage);
      expect(course.changes).toBe(2 * stage);
      expectTrueRinging(course.rows);
      // The treble hunts straight up and back down.
      const treblePlaces = course.rows.map((r) => r.indexOf(1) + 1);
      expect(Math.max(...treblePlaces)).toBe(stage);
    });
  }

  // Lead heads are left out where we have no library entry to check them against.
  const specimens: [string, string, number, number, string | null][] = [
    ['Plain Bob Minor', 'x16x16x16,12', 6, 60, '135264'],
    ['Cambridge Surprise Minor', 'x3x4x2x3x4x5,2', 6, 120, '156342'],
    ['Plain Bob Doubles', '5.1.5.1.5,125', 5, 40, '13524'],
    ['Grandsire Doubles', '3,1.5.1.5.1', 5, 30, null],
  ];
  for (const [name, notation, stage, length, leadHead] of specimens) {
    it(`${name} comes round after ${length} changes`, () => {
      const course = plainCourse(parsePlaceNotation(notation, stage), stage);
      expect(course.changes).toBe(length);
      if (leadHead) expect(rowToString(course.leadHead)).toBe(leadHead);
      expect(isRounds(course.rows[course.rows.length - 1])).toBe(true);
      expectTrueRinging(course.rows);
    });
  }

  it('gives up on a course that never comes round', () => {
    expect(() => plainCourse(parsePlaceNotation('x', 4), 4, 1)).toThrow(RangeError);
  });
});
