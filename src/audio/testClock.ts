/**
 * A pretend audio clock and timer for tests. Time only moves when a test moves
 * it, so timing can be checked with exact numbers.
 */

import type { Clock, Repeat } from './scheduler';

export interface FakeTime {
  clock: Clock;
  repeat: Repeat;
  /** Move time on to `until` seconds, firing timers on the way. `delay` returns extra lateness for each tick, in ms. */
  runUntil(until: number, delay?: (tick: number) => number): void;
}

export function fakeTime(): FakeTime {
  let now = 0;
  const timers: { every: number; fn: () => void; due: number; live: boolean }[] = [];
  return {
    clock: { now: () => now },
    repeat(everyMs, fn) {
      const t = { every: everyMs / 1000, fn, due: now + everyMs / 1000, live: true };
      timers.push(t);
      return () => {
        t.live = false;
      };
    },
    runUntil(until, delay = () => 0) {
      let tick = 0;
      for (;;) {
        const live = timers.filter((t) => t.live);
        if (!live.length) break;
        const t = live.reduce((a, b) => (a.due <= b.due ? a : b));
        const at = t.due + delay(tick++) / 1000;
        if (at > until) break;
        now = Math.max(now, at);
        t.due = now + t.every;
        t.fn();
      }
      now = Math.max(now, until);
    },
  };
}
