import { describe, expect, it } from 'vitest';
import { HORTON_TENOR_HZ, genericNominals, majorScaleStep, noteFrequency, synthesiseBell } from './voice';

describe('generic voices', () => {
  it('uses equal temperament from A 440', () => {
    expect(noteFrequency('A', 4)).toBeCloseTo(440, 6);
    expect(noteFrequency('G#', 5)).toBeCloseTo(830.609, 2);
  });

  it('tunes a six to a major scale down to the tenor', () => {
    const six = genericNominals(6, HORTON_TENOR_HZ);
    expect(six[5]).toBeCloseTo(HORTON_TENOR_HZ, 6);
    const semitones = six.map((hz) => Math.round(12 * Math.log2(hz / HORTON_TENOR_HZ)));
    expect(semitones).toEqual([9, 7, 5, 4, 2, 0]);
  });

  it('carries the scale past the octave on twelve', () => {
    expect([7, 8, 11].map(majorScaleStep)).toEqual([12, 14, 19]);
    const twelve = genericNominals(12, 300);
    for (let i = 1; i < 12; i++) expect(twelve[i - 1]).toBeGreaterThan(twelve[i]);
  });

  it('synthesises a strike that dies away, peaking at 0.9', () => {
    const rate = 8000;
    const s = synthesiseBell(HORTON_TENOR_HZ, rate, 2);
    expect(s).toHaveLength(16000);
    let peak = 0;
    for (const v of s) peak = Math.max(peak, Math.abs(v));
    expect(peak).toBeCloseTo(0.9, 6);
    const energy = (from: number, to: number) => {
      let e = 0;
      for (let n = from; n < to; n++) e += s[n] * s[n];
      return e;
    };
    expect(energy(0, 1600)).toBeGreaterThan(4 * energy(14400, 16000));
  });

  it('leaves out partials above what the sample rate can hold', () => {
    const s = synthesiseBell(3000, 8000, 0.1);
    expect(s.every((v) => Number.isFinite(v))).toBe(true);
  });
});
