import { describe, expect, it } from 'vitest';
import { blowInterval, blows } from '../ringing/rhythm';
import { rounds } from '../ringing/placeNotation';
import { TARGETS, expectedGapsOf, gapReport, headroomReport, percentile, tapReport } from './timingCheck';

const interval = blowInterval(2.1, 6);
const timed = [...blows([rounds(6), rounds(6), rounds(6), rounds(6)], interval)].map((b) => ({ ...b, at: b.time }));
const expected = expectedGapsOf(timed);

describe('gapReport', () => {
  it('passes perfect ringing with no jitter', () => {
    const r = gapReport(timed.map((b) => b.at), expected);
    expect(r.count).toBe(23);
    expect(r.jitterMs).toBeLessThan(1e-9);
    expect(r.worstMs).toBeLessThan(1e-9);
    expect(r.pass).toBe(true);
  });

  it('counts the handstroke gap as expected, not as an error', () => {
    // The gap before the second handstroke is twice a blow interval.
    expect(expected[11]).toBeCloseTo(2 * interval, 9);
    expect(gapReport(timed.map((b) => b.at), expected).pass).toBe(true);
  });

  it('fails when one blow is 12 ms late', () => {
    const times = timed.map((b) => b.at);
    times[7] += 0.012;
    const r = gapReport(times, expected);
    expect(r.worstMs).toBeCloseTo(12, 6);
    expect(r.pass).toBe(false);
  });

  it('passes a steady 8 ms wobble and reports it', () => {
    const times = timed.map((b, i) => b.at + (i % 2 ? 0.004 : -0.004));
    const r = gapReport(times, expected);
    expect(r.worstMs).toBeCloseTo(8, 6);
    expect(r.jitterMs).toBeGreaterThan(7.9);
    expect(r.pass).toBe(true);
  });

  it('needs matching inputs', () => {
    expect(() => gapReport([1], [])).toThrow(RangeError);
    expect(() => gapReport([1, 2, 3], [1])).toThrow(RangeError);
  });

  it('uses the band target by default', () => {
    expect(TARGETS.bandJitterMs).toBe(10);
  });
});

describe('headroomReport', () => {
  it('passes when every strike was handed over early', () => {
    const r = headroomReport([
      { bell: 1, at: 1.3, handedOverAt: 1.0 },
      { bell: 2, at: 1.6, handedOverAt: 1.35 },
    ]);
    expect(r.leastMs).toBeCloseTo(250, 6);
    expect(r.late).toBe(0);
    expect(r.pass).toBe(true);
  });

  it('fails when a strike was handed over after its moment', () => {
    const r = headroomReport([{ bell: 1, at: 1.0, handedOverAt: 1.02 }]);
    expect(r.late).toBe(1);
    expect(r.pass).toBe(false);
  });
});

describe('tapReport', () => {
  it('reports median, nine in ten and worst', () => {
    const samples = [5, 6, 7, 8, 9, 10, 11, 12, 13, 40].map((d, i) => ({ tappedAt: i, soundedAt: i + d / 1000 }));
    const r = tapReport(samples);
    expect(r.medianMs).toBeCloseTo(9, 6);
    expect(r.p90Ms).toBeCloseTo(13, 6);
    expect(r.worstMs).toBeCloseTo(40, 6);
    expect(r.pass).toBe(true);
  });

  it('fails when taps are slower than 15 ms', () => {
    const samples = Array.from({ length: 10 }, (_, i) => ({ tappedAt: i, soundedAt: i + 0.02 }));
    expect(tapReport(samples).pass).toBe(false);
  });

  it('refuses a sound before its tap', () => {
    expect(() => tapReport([{ tappedAt: 1, soundedAt: 0.9 }])).toThrow(RangeError);
  });
});

describe('percentile', () => {
  it('uses nearest rank', () => {
    expect(percentile([3, 1, 2], 0.5)).toBe(2);
    expect(percentile([1, 2, 3, 4], 1)).toBe(4);
    expect(percentile([1, 2, 3, 4], 0)).toBe(1);
  });
});
