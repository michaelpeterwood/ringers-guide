/**
 * The strike guide and optional scoring (E-09), as data.
 *
 * The guide says when the perfect moment for his next blow is, and how close
 * it is, so a screen can show a marker arriving on time. Scoring is off unless
 * he turns it on. It counts blows only: no streaks, no running totals across
 * visits, nothing that nags. A missed blow never stops the band; the chamber
 * rings on and this only notes it.
 */

import type { TimedBlow } from '../audio/scheduler';
import type { MissRecord, StrikeRecord } from './chamber';

export interface Cue {
  blow: TimedBlow;
  /** The perfect moment, on the audio clock. */
  at: number;
  /** When the guide starts showing this blow coming. */
  showFrom: number;
}

/**
 * Cues for one bell's blows. Each shows from `ahead` seconds before its moment
 * (by default one row's worth of blows: bells × interval), but never before
 * the previous blow of the same bell.
 */
export function guideCues(blows: readonly TimedBlow[], bell: number, interval: number, ahead?: number): Cue[] {
  const mine = blows.filter((b) => b.bell === bell);
  const lead = ahead ?? (blows.length ? Math.max(...blows.map((b) => b.place)) : 0) * interval;
  return mine.map((blow, i) => ({
    blow,
    at: blow.at,
    showFrom: Math.max(blow.at - lead, i ? mine[i - 1].at : -Infinity),
  }));
}

export interface GuideState {
  cue: Cue;
  /** 0 when the cue appears, 1 at the perfect moment. */
  progress: number;
}

/** The cue to show now, if any: the next one whose moment has not passed. */
export function guideAt(cues: readonly Cue[], now: number): GuideState | null {
  const cue = cues.find((c) => c.at >= now && c.showFrom <= now);
  if (!cue) return null;
  const span = cue.at - cue.showFrom;
  const progress = span > 0 ? Math.min(1, Math.max(0, (now - cue.showFrom) / span)) : 1;
  return { cue, progress };
}

export type Judgement = 'on time' | 'early' | 'late' | 'missed';

/**
 * How a pull landed. Good striking is within `tolerance` of the blow
 * interval either way (a quarter by default: about 80 ms at Horton). This is a
 * starting point to tune with him, not a rule of ringing.
 */
export function judge(error: number | null, interval: number, tolerance = 0.25): Judgement {
  if (error === null) return 'missed';
  const limit = interval * tolerance;
  if (error < -limit) return 'early';
  if (error > limit) return 'late';
  return 'on time';
}

export interface ScoringOptions {
  /** Off unless he turns it on. */
  enabled?: boolean;
  tolerance?: number;
}

export interface Score {
  blows: number;
  onTime: number;
  early: number;
  late: number;
  missed: number;
}

/**
 * Score one piece of ringing for the bells he rang. Returns null when scoring
 * is off, so a screen has nothing to show.
 */
export function scoreTouch(
  strikes: readonly StrikeRecord[],
  misses: readonly MissRecord[],
  interval: number,
  options: ScoringOptions = {},
): Score | null {
  if (!options.enabled) return null;
  const score: Score = { blows: 0, onTime: 0, early: 0, late: 0, missed: 0 };
  for (const s of strikes) {
    if (s.ringer === 'band' || s.blow === null) continue;
    score.blows += 1;
    const j = judge(s.error, interval, options.tolerance);
    if (j === 'on time') score.onTime += 1;
    else if (j === 'early') score.early += 1;
    else if (j === 'late') score.late += 1;
  }
  for (const m of misses) {
    if (m.ringer === 'band') continue;
    score.blows += 1;
    score.missed += 1;
  }
  return score;
}
