import { describe, expect, it } from 'vitest';
import { TUNING_TOLERANCE_CENTS, centsBetween, checkTuning, towerTuning } from './tuning';
import { genericNominals } from './voice';

// Made-up figures for tests only. They are not any real tower's bells.
const FIXTURE_SIX = [1320, 1180, 1050, 990, 880, 785];

describe('centsBetween', () => {
  it('counts 1200 to an octave and 100 to a semitone', () => {
    expect(centsBetween(880, 440)).toBeCloseTo(1200, 9);
    expect(centsBetween(440 * Math.pow(2, 1 / 12), 440)).toBeCloseTo(100, 9);
    expect(centsBetween(440, 880)).toBeCloseTo(-1200, 9);
  });

  it('refuses a frequency of zero or less', () => {
    expect(() => centsBetween(0, 440)).toThrow(RangeError);
    expect(() => centsBetween(440, -1)).toThrow(RangeError);
  });
});

describe('towerTuning', () => {
  it('uses the recorded nominals when every bell has one', () => {
    const t = towerTuning(FIXTURE_SIX, 800);
    expect(t.kind).toBe('tower');
    expect(t.nominals).toEqual(FIXTURE_SIX);
  });

  it('falls back to the generic scale when no bell has a figure', () => {
    const t = towerTuning([null, null, null, null, null, null], 800);
    expect(t).toEqual({ kind: 'generic', nominals: genericNominals(6, 800), reason: 'no-figures' });
  });

  it('falls back to the generic scale from the recorded tenor when some figures are missing', () => {
    const t = towerTuning([null, 1180, null, 990, 880, 785], 800);
    expect(t.kind).toBe('generic');
    expect(t.nominals).toEqual(genericNominals(6, 785));
    expect(t.kind === 'generic' && t.reason).toBe('some-missing');
  });

  it('uses the fallback tenor when the tenor itself has no figure', () => {
    const t = towerTuning([1320, 1180, 1050, 990, 880, null], 800);
    expect(t.nominals[5]).toBeCloseTo(800, 9);
  });

  it('does not trust figures that are not highest at the treble and lowest at the tenor', () => {
    const t = towerTuning([1320, 1180, 1190, 990, 880, 785], 800);
    expect(t.kind === 'generic' && t.reason).toBe('figures-out-of-order');
  });

  it('ignores figures that are not usable numbers', () => {
    const t = towerTuning([1320, Number.NaN, 1050, 990, 880, 785], 800);
    expect(t.kind).toBe('generic');
  });

  it('refuses an empty ring', () => {
    expect(() => towerTuning([], 800)).toThrow(RangeError);
  });
});

describe('checkTuning (ACC-07)', () => {
  it('passes a ring tuned to its recorded figures', () => {
    const t = towerTuning(FIXTURE_SIX, 800);
    const c = checkTuning(t.nominals, FIXTURE_SIX);
    expect(c.ok).toBe(true);
    expect(c.worst).toBeCloseTo(0, 9);
  });

  it('passes a bell 4.9 cents out and fails one 5.1 cents out', () => {
    const near = FIXTURE_SIX.map((hz, i) => (i === 2 ? hz * Math.pow(2, 4.9 / 1200) : hz));
    const far = FIXTURE_SIX.map((hz, i) => (i === 2 ? hz * Math.pow(2, -5.1 / 1200) : hz));
    expect(checkTuning(near, FIXTURE_SIX).ok).toBe(true);
    const bad = checkTuning(far, FIXTURE_SIX);
    expect(bad.ok).toBe(false);
    expect(bad.worst).toBeCloseTo(5.1, 6);
    expect(bad.bells[2].cents).toBeCloseTo(-5.1, 6);
    expect(TUNING_TOLERANCE_CENTS).toBe(5);
  });

  it('refuses rings of different sizes', () => {
    expect(() => checkTuning([1, 2], [1])).toThrow(RangeError);
  });
});
