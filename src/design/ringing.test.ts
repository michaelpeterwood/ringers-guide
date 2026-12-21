import { describe, expect, it } from 'vitest';
import { PLAIN_BOB_MINOR, PLAIN_HUNT_MINOR, nextRow, nominalHz, plainCourse, strikeTimes } from './ringing';

describe('Plain Bob Minor', () => {
  const rows = plainCourse(PLAIN_BOB_MINOR);
  it('has a plain course of 60 changes that comes round', () => {
    expect(rows.length).toBe(61);
    expect(rows[60].join('')).toBe('123456');
  });
  it('never repeats a row within the course', () => {
    expect(new Set(rows.slice(0, 60).map((r) => r.join(''))).size).toBe(60);
  });
  it('has the known lead heads', () => {
    expect([12, 24, 36, 48, 60].map((i) => rows[i].join(''))).toEqual(['135264', '156342', '164523', '142635', '123456']);
  });
  it('starts by crossing every pair', () => {
    expect(nextRow([1, 2, 3, 4, 5, 6], 'x').join('')).toBe('214365');
    expect(nextRow([2, 1, 4, 3, 6, 5], '16').join('')).toBe('241635');
  });
  it('every row holds each bell once', () => {
    for (const r of rows) expect(r.slice().sort().join('')).toBe('123456');
  });
});

describe('strike times', () => {
  it('leaves one beat open before each later handstroke', () => {
    const s = strikeTimes([[1, 2], [1, 2], [1, 2]], 1);
    expect(s.map((x) => x.t)).toEqual([0, 1, 2, 3, 5, 6]);
    expect(s.map((x) => x.hand)).toEqual([true, true, false, false, true, true]);
  });
});

describe('tuning', () => {
  it('puts the tenor on its note and the treble a major sixth above on six', () => {
    expect(nominalHz(6, 6, 100)).toBeCloseTo(100);
    expect(nominalHz(1, 6, 100)).toBeCloseTo(100 * 2 ** (9 / 12));
  });
});

describe('Plain Hunt on six', () => {
  const rows = plainCourse(PLAIN_HUNT_MINOR);
  it('comes round after 12 changes with the treble hunting out and back', () => {
    expect(rows.length).toBe(13);
    expect(rows.map((r) => r.indexOf(1))).toEqual([0, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0, 0]);
    expect(rows[6].join('')).toBe('654321');
    expect(rows[12].join('')).toBe('123456');
  });
});

import { britishVoice } from './ringing';
describe('British voice', () => {
  const v = (name: string, lang: string) => ({ name, lang } as SpeechSynthesisVoice);
  it('picks a UK voice, never a US one', () => {
    expect(britishVoice([v('Samantha', 'en-US'), v('Daniel', 'en-GB')])?.name).toBe('Daniel');
    expect(britishVoice([v('Samantha', 'en-US'), v('Some voice', 'en_GB')])?.name).toBe('Some voice');
    expect(britishVoice([v('Samantha', 'en-US')])).toBeNull();
  });
});

import { MINOR, expandNotation } from './methods';
describe('Central Council six-bell methods', () => {
  it('expands notation the library way', () => {
    expect(expandNotation('-16-16-16,12')).toEqual(['-', '16', '-', '16', '-', '16', '-', '16', '-', '16', '-', '12']);
    expect(expandNotation('34-34.16-12-16-12-16,16').length).toBe(24);
  });
  for (const { method, leadLength, leadHead } of MINOR) {
    it(`${method.name}: lead length, lead head and a true plain course`, () => {
      expect(method.pn.length).toBe(leadLength);
      let row = [1, 2, 3, 4, 5, 6];
      for (const c of method.pn) row = nextRow(row, c);
      expect(row.join('')).toBe(leadHead);
      const rows = plainCourse(method);
      expect(rows[rows.length - 1].join('')).toBe('123456');
      const body = rows.slice(0, -1).map((r) => r.join(''));
      expect(new Set(body).size).toBe(body.length);
      for (let i = 1; i < rows.length; i++) for (let p = 0; p < 6; p++) expect(Math.abs(rows[i].indexOf(rows[i - 1][p]) - p)).toBeLessThanOrEqual(1);
    });
  }
  it('Plain Bob Minor matches the hand-written one', () => {
    expect(MINOR[0].method.pn).toEqual(PLAIN_BOB_MINOR.pn);
  });
});

import { workCount, effortFor } from './ringing';
describe('how much work each bell does', () => {
  it('plain hunting is no work on any bell', () => {
    const c = plainCourse(PLAIN_HUNT_MINOR);
    for (let b = 1; b <= 6; b++) expect(workCount(c, b)).toBe(0);
  });
  it('in Plain Bob Minor the treble plain hunts and the others do work', () => {
    const c = plainCourse(PLAIN_BOB_MINOR);
    expect(effortFor(PLAIN_BOB_MINOR, 1).level).toBe(0);
    for (let b = 2; b <= 6; b++) expect(workCount(c, b)).toBeGreaterThan(0);
  });
  it('methods rank in the order ringers learn them, and the treble is easier', () => {
    const cam = MINOR.find((x) => x.method.name === 'Cambridge Surprise Minor')!.method;
    expect(effortFor(cam, 3).level).toBeGreaterThan(effortFor(PLAIN_BOB_MINOR, 3).level);
    const dox = MINOR.find((x) => x.method.name === 'Double Oxford Bob Minor')!.method;
    expect(effortFor(cam, 3).level).toBeGreaterThan(effortFor(dox, 3).level);
    const kent = MINOR.find((x) => x.method.name === 'Kent Treble Bob Minor')!.method;
    expect(effortFor(kent, 1).level).toBeLessThan(effortFor(kent, 3).level);
  });
});

import { LEAD_IN, LEAD_OUT, LESSON_ROWS, missBreaksStay, ringRows, rounds, standRow } from './ringing';
describe('standing the bells', () => {
  it('always stands on a handstroke that has not yet begun', () => {
    for (let row = 0; row < 80; row++) for (let ahead = row; ahead <= row + 2; ahead++) {
      const cut = standRow(row, ahead);
      expect(cut % 2).toBe(0);                 // even rows are handstrokes
      expect(cut).toBeGreaterThan(ahead);      // never a row whose strikes are already scheduled
      expect(cut).toBeGreaterThanOrEqual(row + 2);
      expect(cut).toBeLessThanOrEqual(row + 4);
    }
  });
  it('a full piece ends on a handstroke, in rounds', () => {
    for (const { method } of MINOR) {
      const rows = ringRows(6, plainCourse(method).slice(1));
      expect((rows.length - 1) % 2).toBe(0);
      expect(rows[rows.length - 1].join('')).toBe('123456');
      expect(rows.slice(0, LEAD_IN).every((r) => r.join('') === '123456')).toBe(true);
    }
  });
});
describe('first lesson', () => {
  const rows = ringRows(6, Array.from({ length: LESSON_ROWS }, () => rounds(6)));
  it('is 25 rows of rounds, ending on a handstroke', () => {
    expect(rows.length).toBe(LEAD_IN + LESSON_ROWS + LEAD_OUT);
    expect(rows.length).toBe(25);
    expect((rows.length - 1) % 2).toBe(0);
    expect(rows.every((r) => r.join('') === '123456')).toBe(true);
  });
});
describe('missed pulls', () => {
  it('never break the stay in practice', () => {
    for (const setting of [true, false]) for (const since of [0, 1, 12, 13, 99]) expect(missBreaksStay(true, setting, since)).toBe(false);
  });
  it('warn first, then break on a second miss within 12 rows, or at once when setting', () => {
    expect(missBreaksStay(false, false, 99)).toBe(false);   // first miss: warning only
    expect(missBreaksStay(false, false, 13)).toBe(false);   // the warning has lapsed
    expect(missBreaksStay(false, false, 12)).toBe(true);
    expect(missBreaksStay(false, false, 2)).toBe(true);
    expect(missBreaksStay(false, true, 99)).toBe(true);     // failing to set the bell
  });
});
describe('effort on every method and bell', () => {
  for (const { method } of MINOR) {
    it(`${method.name}: a level and words for each bell, working bells alike`, () => {
      const e = [1, 2, 3, 4, 5, 6].map((b) => effortFor(method, b));
      for (const x of e) { expect([0, 1, 2, 3]).toContain(x.level); expect(x.words.length).toBeGreaterThan(0); }
      expect(new Set(e.slice(1).map((x) => x.level)).size).toBe(1);
      expect(e[0].level).toBeLessThanOrEqual(e[1].level);
    });
  }
});

import { hundredweight, noteHz, ringFor } from './ringing';
describe("a tower's ring from its tenor", () => {
  it('reads the note and the weight', () => {
    expect(noteHz('G#')).toBeCloseTo(830.61, 1);
    expect(noteHz('Ab')).toBeCloseTo(noteHz('G#'), 6);
    expect(noteHz('A')).toBeCloseTo(880, 6);
    expect(() => noteHz('H')).toThrow();
    expect(hundredweight('8-0-23')).toBeCloseTo(8.205, 3);
    expect(hundredweight('12')).toBe(12);
  });
  it('Horton: six bells, G sharp, and a hum close to the reference length', () => {
    const r = ringFor(6, 'G#', '8-0-23');
    expect(r.bells).toBe(6);
    expect(r.tenorHz).toBeCloseTo(830.61, 1);
    expect(r.hum).toBeCloseTo(1.01, 2);
  });
  it('heavier tenors hum longer, within limits', () => {
    expect(ringFor(8, 'E', '16-0-0').hum).toBeGreaterThan(ringFor(6, 'G#', '8-0-23').hum);
    expect(ringFor(12, 'C', '82-0-0').hum).toBe(1.6);
    expect(ringFor(4, 'C', '2-0-0').hum).toBe(0.7);
  });
});

import { fullDedication } from './towers';
describe('dedications', () => {
  it("writes Dove's short forms out in full and leaves the rest alone", () => {
    expect(fullDedication('St Michael & All Angels')).toBe('St Michael and All Angels');
    expect(fullDedication('St Edward Conf')).toBe('St Edward the Confessor');
    expect(fullDedication('St John Bapt')).toBe('St John the Baptist');
    expect(fullDedication('St Peter & S Paul')).toBe('St Peter and St Paul');
    expect(fullDedication('St Mary V')).toBe('St Mary the Virgin');
    expect(fullDedication('St Mary Magd')).toBe('St Mary Magdalene');
    expect(fullDedication('St Edmund K&M')).toBe('St Edmund King and Martyr');
    expect(fullDedication('All Saints')).toBe('All Saints');
  });
});

import { LIBRARY, methodsFor } from './methods';
import { PLACES, plainHunt, withCover } from './ringing';
describe('Central Council methods on every number of bells', () => {
  const mark = (row: number[]) => row.map((b) => PLACES[b - 1]).join('');
  for (const { method, leadLength, leadHead } of LIBRARY) {
    it(`${method.name}: the library's lead length and lead head, and a true plain course`, () => {
      const n = method.bells;
      expect(method.pn.length).toBe(leadLength);
      let row = rounds(n);
      for (const c of method.pn) row = nextRow(row, c);
      expect(mark(row)).toBe(leadHead);
      const rows = plainCourse(method);
      expect(mark(rows[rows.length - 1])).toBe(PLACES.slice(0, n));
      const body = rows.slice(0, -1).map(mark);
      expect(new Set(body).size).toBe(body.length);
      for (let i = 1; i < rows.length; i++) for (let p = 0; p < n; p++) expect(Math.abs(rows[i].indexOf(rows[i - 1][p]) - p)).toBeLessThanOrEqual(1);
    });
  }
  it('plain hunt comes round on every number of bells, each bell moving one place at most', () => {
    for (let n = 3; n <= 12; n++) {
      const rows = plainCourse(plainHunt(n));
      expect(rows.length - 1).toBe(2 * n);
      expect(rows[rows.length - 1]).toEqual(rounds(n));
      for (let i = 1; i < rows.length; i++) for (let p = 0; p < n; p++) expect(Math.abs(rows[i].indexOf(rows[i - 1][p]) - p)).toBeLessThanOrEqual(1);
    }
  });
  it('a covering tenor strikes last in every row and the method below it is unchanged', () => {
    for (const { method } of LIBRARY.filter((x) => x.method.bells % 2 === 1)) {
      const plain = plainCourse(method), covered = plainCourse(withCover(method));
      expect(covered.length).toBe(plain.length);
      covered.forEach((r, i) => { expect(r[r.length - 1]).toBe(method.bells + 1); expect(r.slice(0, -1)).toEqual(plain[i]); });
      expect(effortFor(withCover(method), method.bells + 1).words).toMatch(/Covering/);
    }
  });
  it('every tower from four to twelve bells has methods, all on its own number of bells', () => {
    for (let n = 4; n <= 12; n++) { const ms = methodsFor(n); expect(ms.length).toBeGreaterThan(0); for (const m of ms) expect(m.bells).toBe(n); }
    expect(methodsFor(6)[0].name).toBe('Plain Bob Minor');
  });
});

import { callsFor, touchFor } from './methods';
describe('bobs and singles', () => {
  const all = [4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap((b) => methodsFor(b));
  it('offers a bob for every method, and never a call that leaves the row unchanged', () => {
    for (const m of all) {
      const c = callsFor(m);
      expect(c.Bob, m.name).toBeTruthy();
      for (const pn of Object.values(c)) for (const t of pn!) expect(nextRow(rounds(m.bells), t).join(''), m.name).not.toBe(rounds(m.bells).join(''));
    }
  });
  it('uses the standard calls', () => {
    const by = (n: string, bells: number) => all.find((m) => m.name === n && m.bells === bells)!;
    expect(callsFor(by('Plain Bob Minor', 6))).toEqual({ Bob: ['14'], Single: ['1234'] });
    expect(callsFor(by('Plain Bob Doubles', 5))).toEqual({ Bob: ['145'], Single: ['123'] });
    expect(callsFor(by('Plain Bob Doubles', 6))).toEqual({ Bob: ['1456'], Single: ['1236'] });
    expect(callsFor(by('Grandsire Triples', 7))).toEqual({ Bob: ['3', '1'], Single: ['3', '123'] });
    expect(callsFor(by('Plain Bob Triples', 7))).toEqual({ Bob: ['147'], Single: ['12347'] });
    expect(callsFor(by("St Simon's Bob Doubles", 5))).toEqual({ Bob: ['145'] });
  });
  for (const level of [1, 2] as const) {
    it(`finds a true touch that comes round (level ${level})`, () => {
      let n = 0;
      for (const m of all) {
        const t = touchFor(m, level);
        if (!t) continue;
        n++;
        const keys = t.rows.map((r) => r.join(''));
        expect(keys[0], m.name).toBe(rounds(m.bells).join(''));
        expect(keys[keys.length - 1], m.name).toBe(keys[0]);
        expect(new Set(keys.slice(1)).size, m.name).toBe(keys.length - 1);
        expect(t.rows.length - 1, m.name).toBe(t.leads * m.pn.length);
        for (let i = 1; i < t.rows.length; i++) for (let b = 1; b <= m.bells; b++) expect(Math.abs(t.rows[i].indexOf(b) - t.rows[i - 1].indexOf(b))).toBeLessThanOrEqual(1);
        expect(t.calls.some((c) => c.name === 'Bob'), m.name).toBe(true);
        if (level === 2) expect(t.calls.some((c) => c.name === 'Single'), m.name).toBe(true);
        if (m.cover) for (const r of t.rows) expect(r[m.bells - 1]).toBe(m.bells);
      }
      expect(n).toBeGreaterThan(level === 1 ? 55 : 35);
    }, 30000);
  }
});
