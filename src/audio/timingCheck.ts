/**
 * Timing check (F-07): turn measured strike and tap times into numbers that
 * pass or fail the timing targets. The timing test page feeds it; it draws
 * nothing.
 *
 * Targets from the acceptance list: the band's gaps may wander by at most
 * 10 ms (ACC-04) and a tap must sound within 15 ms (ACC-05).
 */

import type { StrikeLogEntry } from './engine';

export const TARGETS = { bandJitterMs: 10, tapDelayMs: 15 } as const;

const ms = (s: number) => s * 1000;

function mean(xs: readonly number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** Value at fraction p (0..1) of the sorted list, nearest rank. */
export function percentile(xs: readonly number[], p: number): number {
  if (!xs.length) throw new RangeError('No values');
  const sorted = [...xs].sort((a, b) => a - b);
  const rank = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[rank];
}

export interface GapReport {
  /** Number of gaps measured. */
  count: number;
  expectedMs: number;
  meanMs: number;
  /** Standard deviation of each gap's error from the expected gap. */
  jitterMs: number;
  /** Largest error of any one gap, either way. */
  worstMs: number;
  pass: boolean;
}

/**
 * Gaps between strikes against the gap they should have been. Pass the times
 * the bells actually sounded and, for each gap, how long it should have been
 * (the handstroke gap is a longer one).
 */
export function gapReport(
  times: readonly number[],
  expectedGaps: readonly number[],
  targetMs: number = TARGETS.bandJitterMs,
): GapReport {
  if (times.length < 2) throw new RangeError('Need at least two strikes');
  if (expectedGaps.length !== times.length - 1) throw new RangeError('Need one expected gap for each gap');
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  const errors = gaps.map((g, i) => ms(g - expectedGaps[i]));
  const m = mean(errors);
  const jitterMs = Math.sqrt(mean(errors.map((e) => (e - m) ** 2)));
  const worstMs = Math.max(...errors.map(Math.abs));
  return {
    count: gaps.length,
    expectedMs: ms(mean(expectedGaps)),
    meanMs: ms(mean(gaps)),
    jitterMs,
    worstMs,
    pass: worstMs <= targetMs,
  };
}

export interface HeadroomReport {
  count: number;
  /** Smallest time between handing a strike to the audio clock and it sounding. */
  leastMs: number;
  /** Strikes handed over after the moment they should have sounded. */
  late: number;
  pass: boolean;
}

/**
 * How far ahead the engine scheduled each strike. A strike handed over late
 * sounds late, so any late one fails.
 */
export function headroomReport(log: readonly StrikeLogEntry[]): HeadroomReport {
  if (!log.length) throw new RangeError('No strikes logged');
  const headroom = log.map((e) => ms(e.at - e.handedOverAt));
  const late = headroom.filter((h) => h < 0).length;
  return { count: log.length, leastMs: Math.min(...headroom), late, pass: late === 0 };
}

export interface TapSample {
  /** When the finger touched, on the audio clock. */
  tappedAt: number;
  /** When the bell sounded, on the audio clock (including output latency). */
  soundedAt: number;
}

export interface TapReport {
  count: number;
  medianMs: number;
  /** Nine taps in ten are this quick or quicker. */
  p90Ms: number;
  worstMs: number;
  pass: boolean;
}

/** Tap to sound. Passes when nine taps in ten sound within the target. */
export function tapReport(samples: readonly TapSample[], targetMs: number = TARGETS.tapDelayMs): TapReport {
  if (!samples.length) throw new RangeError('No taps measured');
  const delays = samples.map((s) => ms(s.soundedAt - s.tappedAt));
  if (delays.some((d) => d < 0)) throw new RangeError('A bell cannot sound before its tap');
  const p90Ms = percentile(delays, 0.9);
  return {
    count: delays.length,
    medianMs: percentile(delays, 0.5),
    p90Ms,
    worstMs: Math.max(...delays),
    pass: p90Ms <= targetMs,
  };
}

/** Expected gaps for a run of blows: the time between each blow and the next. */
export function expectedGapsOf(blows: readonly { at: number }[]): number[] {
  return blows.slice(1).map((b, i) => b.at - blows[i].at);
}
