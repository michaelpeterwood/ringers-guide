import { describe, expect, it } from 'vitest';
import { rounds } from '../ringing/placeNotation';
import { blowInterval, blows, rowSeconds } from '../ringing/rhythm';
import { type TimedBlow, createScheduler } from './scheduler';
import { fakeTime } from './testClock';

const MS = 1e-3;

/** Horton's six in rounds at tower pace (F-06). */
function hortonRounds(rows: number) {
  const interval = blowInterval(rowSeconds('tower', 6, 919), 6);
  return { interval, blows: blows(Array.from({ length: rows }, () => rounds(6)), interval) };
}

function ringWith(rows: number, delay?: (tick: number) => number) {
  const time = fakeTime();
  const due: (TimedBlow & { handedOverAt: number })[] = [];
  const late: TimedBlow[] = [];
  let finished = false;
  const scheduler = createScheduler({
    clock: time.clock,
    repeat: time.repeat,
    onDue: (b) => due.push({ ...b, handedOverAt: time.clock.now() }),
    onLate: (b) => late.push(b),
    onFinished: () => {
      finished = true;
    },
  });
  const { interval, blows } = hortonRounds(rows);
  scheduler.start(blows, 1);
  const run = (until: number) => time.runUntil(until, delay);
  return { run, scheduler, due, late, interval, finished: () => finished };
}

describe('look-ahead scheduler (F-06)', () => {
  it('rings Horton in rounds at 2.1 s a row, logging every strike', () => {
    const { run, due, interval, finished } = ringWith(40);
    run(100);
    expect(due).toHaveLength(240);
    expect(finished()).toBe(true);
    // Every gap is one blow, except one extra blow before each handstroke.
    for (let i = 1; i < due.length; i++) {
      const expected = (i % 12 === 0 ? 2 : 1) * interval;
      expect(Math.abs(due[i].at - due[i - 1].at - expected)).toBeLessThan(MS);
    }
    // 40 rows = 20 whole pulls; the 41st row would start at 1 + 40 * 2.1 s.
    const nextRow = due[0].at + 20 * 13 * interval;
    expect(nextRow).toBeCloseTo(1 + 84, 6);
  });

  it('hands every blow over ahead of its time, within the look-ahead', () => {
    const { run, due } = ringWith(20);
    run(30);
    for (const b of due) {
      expect(b.at).toBeGreaterThanOrEqual(b.handedOverAt);
      expect(b.at - b.handedOverAt).toBeLessThanOrEqual(0.3 + MS);
    }
  });

  it('keeps exact time when the screen is busy and ticks come late', () => {
    // Ticks up to 200 ms late: still inside the 300 ms look-ahead.
    const steady = ringWith(30);
    steady.run(40);
    const busy = ringWith(30, (t) => (t % 3 === 0 ? 200 : t % 5 === 0 ? 120 : 0));
    busy.run(40);
    expect(busy.late).toHaveLength(0);
    expect(busy.due.map((b) => b.at)).toEqual(steady.due.map((b) => b.at));
  });

  it('drops a blow rather than strike it out of time when a tick is far too late', () => {
    const { run, due, late } = ringWith(10, (t) => (t === 10 ? 900 : 0));
    run(30);
    expect(late.length).toBeGreaterThan(0);
    expect(due.length + late.length).toBe(60);
    for (const b of late) expect(due.some((d) => d.at === b.at)).toBe(false);
  });

  it('stands within one row', () => {
    const { run, scheduler, due, finished } = ringWith(40);
    run(10);
    const rowWhenStood = due[due.length - 1].row;
    scheduler.stand();
    run(60);
    expect(finished()).toBe(true);
    const lastRow = due[due.length - 1].row;
    expect(lastRow).toBe(rowWhenStood);
    expect(due.filter((b) => b.row === lastRow)).toHaveLength(6);
  });

  it('refuses a look-ahead shorter than a tick', () => {
    const time = fakeTime();
    expect(() =>
      createScheduler({ clock: time.clock, repeat: time.repeat, onDue: () => {}, lookAhead: 0.01, tickMs: 50 }),
    ).toThrow(RangeError);
  });
});
