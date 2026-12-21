import { describe, expect, it } from 'vitest';
import { createScheduler } from '../audio/scheduler';
import { fakeTime } from '../audio/testClock';
import { type Ringer, type Rope, createChamber, liveRinger } from './chamber';
import { rounds } from './placeNotation';
import { blowInterval, blows } from './rhythm';

function setUp() {
  const time = fakeTime();
  const struck: { bell: number; time: number }[] = [];
  const chamber = createChamber({ bells: 6, striker: { strike: (bell, t) => struck.push({ bell, time: t }) } });
  const scheduler = createScheduler({
    clock: time.clock,
    repeat: time.repeat,
    onDue: (b) => {
      chamber.blowDue(b);
      chamber.settle(time.clock.now());
    },
  });
  const ring = (rows: number) =>
    scheduler.start(blows(Array.from({ length: rows }, () => rounds(6)), blowInterval(2.1, 6)), 1);
  return { time, chamber, struck, ring };
}

describe('ringing chamber (F-12)', () => {
  it('the band rings every rope on time', () => {
    const { time, chamber, struck, ring } = setUp();
    ring(10);
    time.runUntil(30);
    expect(struck).toHaveLength(60);
    expect(chamber.strikes.every((s) => s.ringer === 'band' && s.error === 0)).toBe(true);
  });

  it('takes a fake remote ringer with no change to the chamber', () => {
    // Someone ringing the 3 from elsewhere, 20 ms late every blow. Their pulls
    // arrive later, as they would over a network.
    const { time, chamber, ring } = setUp();
    const arrivals: { rope: Rope; at: number }[] = [];
    const remote: Ringer = {
      kind: 'remote',
      blowDue: (blow, rope) => arrivals.push({ rope, at: blow.at + 0.02 }),
    };
    chamber.assign(3, remote);
    ring(10);
    for (let t = 0; t < 30; t += 0.05) {
      time.runUntil(t);
      while (arrivals.length && arrivals[0].at <= t) {
        const a = arrivals.shift()!;
        a.rope.pull(a.at);
      }
    }
    const threes = chamber.strikes.filter((s) => s.bell === 3);
    expect(threes).toHaveLength(10);
    for (const s of threes) {
      expect(s.ringer).toBe('remote');
      expect(s.error).toBeCloseTo(0.02, 6);
    }
    expect(chamber.strikes.filter((s) => s.bell !== 3).every((s) => s.ringer === 'band')).toBe(true);
  });

  it('a missed blow never stops the band', () => {
    const { time, chamber, ring } = setUp();
    chamber.assign(2, liveRinger('touch')); // the person holds the 2 but never pulls
    ring(10);
    time.runUntil(30);
    chamber.settle(30);
    expect(chamber.strikes.filter((s) => s.bell !== 2)).toHaveLength(50);
    expect(chamber.misses).toHaveLength(10);
    expect(chamber.misses.every((m) => m.blow.bell === 2 && m.ringer === 'touch')).toBe(true);
  });

  it('matches a tap to the nearest blow and records how far off it was', () => {
    const { time, chamber, ring } = setUp();
    chamber.assign(6, liveRinger('touch'));
    ring(4);
    time.runUntil(2.5);
    const due = 1 + 5 * blowInterval(2.1, 6); // the 6 is last in the first row
    chamber.rope(6).pull(due - 0.04);
    const strike = chamber.strikes.find((s) => s.bell === 6)!;
    expect(strike.blow?.row).toBe(0);
    expect(strike.error).toBeCloseTo(-0.04, 6);
  });

  it('refuses bells that are not in the ring', () => {
    const { chamber } = setUp();
    expect(() => chamber.assign(7, liveRinger('touch'))).toThrow(RangeError);
  });
});
