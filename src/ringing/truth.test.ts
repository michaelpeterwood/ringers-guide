import { describe, expect, it } from 'vitest';
import { parsePlaceNotation, plainCourse, rounds, rowFromString, rowsEqual } from './placeNotation';
import { type CallDef, composeTouch, extentLength, findTrueTouches, offerableTouches, proveRows, proveTouch } from './truth';

const bobMinor = parsePlaceNotation('x16x16x16,12', 6);
// Test fixtures only: calls that swap the lead-end change for another valid
// change. They exercise the engine; they are not claims about tower practice.
const FIXTURE_CALLS: CallDef[] = [
  { name: 'Bob', changes: parsePlaceNotation('14', 6) },
  { name: 'Single', changes: parsePlaceNotation('1234', 6) },
];

describe('extentLength', () => {
  it('counts every row', () => {
    expect(extentLength(5)).toBe(120);
    expect(extentLength(6)).toBe(720);
    expect(extentLength(8)).toBe(40320);
  });
});

describe('composeTouch', () => {
  it('rings the plain course when no calls are made', () => {
    const t = composeTouch(bobMinor, 6, FIXTURE_CALLS, Array(10).fill(null));
    const pc = plainCourse(bobMinor, 6);
    expect(t.comesRound).toBe(true);
    expect(t.leads).toBe(pc.leads);
    expect(t.changes).toBe(pc.changes);
    t.rows.forEach((r, i) => expect(rowsEqual(r, pc.rows[i])).toBe(true));
  });

  it('marks where each call takes effect', () => {
    const t = composeTouch(bobMinor, 6, FIXTURE_CALLS, ['Bob', null]);
    expect(t.calls).toEqual([{ row: 12, name: 'Bob' }]);
  });

  it('changes only the lead end when a call replaces one change', () => {
    const plain = composeTouch(bobMinor, 6, FIXTURE_CALLS, [null]).rows;
    const bobbed = composeTouch(bobMinor, 6, FIXTURE_CALLS, ['Bob']).rows;
    for (let i = 0; i < 12; i++) expect(rowsEqual(plain[i], bobbed[i])).toBe(true);
    expect(rowsEqual(plain[12], bobbed[12])).toBe(false);
  });

  it('refuses an unknown call', () => {
    expect(() => composeTouch(bobMinor, 6, FIXTURE_CALLS, ['Extreme'])).toThrow(RangeError);
  });

  it('says when the calling runs out before rounds', () => {
    expect(composeTouch(bobMinor, 6, FIXTURE_CALLS, [null, null]).comesRound).toBe(false);
  });
});

describe('proveRows', () => {
  it('proves a plain course true', () => {
    const r = proveRows(plainCourse(bobMinor, 6).rows, 6);
    expect(r.true).toBe(true);
    expect(r.repeats).toEqual([]);
  });

  it('finds a row rung twice', () => {
    const rows = ['123', '213', '231', '213', '123'].map(rowFromString);
    const r = proveRows(rows, 3);
    expect(r.true).toBe(false);
    expect(r.repeats).toEqual([{ row: '213', first: 1, again: 3 }]);
  });

  it('is not true unless it comes round', () => {
    const r = proveRows(['123', '213'].map(rowFromString), 3);
    expect(r.comesRound).toBe(false);
    expect(r.true).toBe(false);
  });

  it('only checks touches within one extent', () => {
    const rows = Array.from({ length: 8 }, () => rounds(3));
    expect(proveRows(rows, 3).problems.some((p) => p.includes('extent'))).toBe(true);
  });
});

describe('findTrueTouches', () => {
  const found = findTrueTouches(bobMinor, 6, FIXTURE_CALLS, { maxLeads: 8, maxCalls: 4, limit: 40 });

  it('finds touches, and every one it finds proves true', () => {
    expect(found.length).toBeGreaterThan(0);
    for (const calling of found) {
      const r = proveTouch(bobMinor, 6, FIXTURE_CALLS, calling);
      expect(r.true).toBe(true);
      expect(r.touch.leads).toBe(calling.length);
    }
  });

  it('includes the plain course', () => {
    expect(found.some((c) => c.every((x) => x === null))).toBe(true);
  });

  it('never returns a touch with a repeated row', () => {
    for (const calling of found) {
      const rows = proveTouch(bobMinor, 6, FIXTURE_CALLS, calling).touch.rows.slice(0, -1);
      expect(new Set(rows.map((r) => r.join(''))).size).toBe(rows.length);
    }
  });
});

describe('offerableTouches', () => {
  const entry = (calling: (string | null)[], source = 'test fixture') => ({
    method: 'Plain Bob Minor',
    stage: 6,
    lead: bobMinor,
    calls: FIXTURE_CALLS,
    calling,
    source,
  });

  it('offers a sourced, true touch', () => {
    const { offered, refused } = offerableTouches([entry(Array(5).fill(null))]);
    expect(offered.length).toBe(1);
    expect(refused).toEqual([]);
  });

  it('refuses a touch with no source', () => {
    const { refused } = offerableTouches([entry(Array(5).fill(null), ' ')]);
    expect(refused[0].reasons).toContain('No source given');
  });

  it('refuses a touch that does not come round', () => {
    const { refused } = offerableTouches([entry([null, null])]);
    expect(refused[0].reasons).toContain('It does not come round');
  });

  it('refuses an unknown call instead of throwing', () => {
    const { refused } = offerableTouches([entry(['Extreme'])]);
    expect(refused[0].reasons[0]).toContain('No call named');
  });
});
