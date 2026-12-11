/**
 * Look-ahead scheduler (F-06).
 *
 * Strike timing is the product, so nothing here strikes "now". A light timer
 * wakes every `tickMs` and hands over every blow that falls within the next
 * `lookAhead` seconds, each with its exact time on the audio clock. The audio
 * hardware then strikes it on time however busy the screen is, as long as a
 * tick comes round within the look-ahead window.
 *
 * Clock and timer are passed in, so tests drive time with numbers.
 */

import type { Blow } from '../ringing/rhythm';

/** The audio clock, in seconds (AudioContext.currentTime in the app). */
export interface Clock {
  now(): number;
}

/** A repeating timer. Returns a function that cancels it. */
export type Repeat = (everyMs: number, fn: () => void) => () => void;

/** A blow placed on the audio clock. */
export interface TimedBlow extends Blow {
  /** Audio-clock time to strike. */
  at: number;
}

export interface SchedulerOptions {
  clock: Clock;
  repeat: Repeat;
  /** Called once for each blow, ahead of its time. */
  onDue: (blow: TimedBlow) => void;
  /** Called for a blow whose time had already passed when the scheduler reached it. It is not struck. */
  onLate?: (blow: TimedBlow) => void;
  /** Called once when the last blow has been handed over. */
  onFinished?: () => void;
  lookAhead?: number;
  tickMs?: number;
}

export interface Scheduler {
  /** Start ringing `blows`, the first at `startAt` on the audio clock. */
  start(blows: Iterable<Blow>, startAt: number): void;
  /** Stand: finish the row being rung and hand over nothing after it. */
  stand(): void;
  /** Stop at once. Blows already handed over still sound. */
  cancel(): void;
  readonly running: boolean;
}

export const DEFAULT_LOOK_AHEAD = 0.3;
export const DEFAULT_TICK_MS = 50;

export function createScheduler(options: SchedulerOptions): Scheduler {
  const lookAhead = options.lookAhead ?? DEFAULT_LOOK_AHEAD;
  const tickMs = options.tickMs ?? DEFAULT_TICK_MS;
  if (tickMs / 1000 >= lookAhead) throw new RangeError('The look-ahead must be longer than a tick');

  let source: Iterator<Blow> | null = null;
  let pending: TimedBlow | null = null;
  let origin = 0;
  let lastRow = -1;
  let standAfterRow: number | null = null;
  let cancelTimer: (() => void) | null = null;

  function next(): TimedBlow | null {
    if (!source) return null;
    const r = source.next();
    return r.done ? null : { ...r.value, at: origin + r.value.time };
  }

  function finish(): void {
    cancelTimer?.();
    cancelTimer = null;
    source = null;
    pending = null;
    options.onFinished?.();
  }

  function tick(): void {
    const now = options.clock.now();
    const horizon = now + lookAhead;
    while (source) {
      pending ??= next();
      if (!pending) return finish();
      if (standAfterRow !== null && pending.row > standAfterRow) return finish();
      if (pending.at > horizon) return;
      const blow = pending;
      pending = null;
      lastRow = blow.row;
      if (blow.at < now) options.onLate?.(blow);
      else options.onDue(blow);
    }
  }

  return {
    start(blows, startAt) {
      if (source) throw new Error('Already ringing');
      source = blows[Symbol.iterator]();
      origin = startAt;
      lastRow = -1;
      standAfterRow = null;
      cancelTimer = options.repeat(tickMs, tick);
      tick();
    },
    stand() {
      if (!source) return;
      standAfterRow = Math.max(lastRow, 0);
      tick();
    },
    cancel() {
      if (source) finish();
    },
    get running() {
      return source !== null;
    },
  };
}
