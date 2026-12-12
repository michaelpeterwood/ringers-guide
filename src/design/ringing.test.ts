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
