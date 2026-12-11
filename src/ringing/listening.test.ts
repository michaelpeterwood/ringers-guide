import { describe, expect, it } from 'vitest';
import { createListener, createTimeline } from './listening';
import { plainHuntMethod } from './method';
import { rounds } from './placeNotation';
import { blowInterval } from './rhythm';
import { plainCourseTouch } from './touch';

const interval = blowInterval(2.1, 6);
const rows = [rounds(6), rounds(6), rounds(6), rounds(6)];

describe('createTimeline', () => {
  const tl = createTimeline(rows, interval, 10);

  it('is before the first blow until the start time', () => {
    const p = tl.at(9.99);
    expect(p.last).toBe(null);
    expect(p.row).toBe(-1);
    expect(p.ropes.every((r) => r.next === 'hand' && r.phase === null)).toBe(true);
  });

  it('names the blow just struck, on the audio clock', () => {
    const p = tl.at(10 + 2 * interval + 0.001);
    expect(p.last?.bell).toBe(3);
    expect(p.row).toBe(0);
  });

  it('sets each rope for backstroke once its handstroke is struck', () => {
    const p = tl.at(10 + 2 * interval);
    expect(p.ropes.slice(0, 3).map((r) => r.next)).toEqual(['back', 'back', 'back']);
    expect(p.ropes.slice(3).map((r) => r.next)).toEqual(['hand', 'hand', 'hand']);
  });

  it('moves the rope phase evenly from one blow to the next', () => {
    const treble = tl.blows.filter((b) => b.bell === 1);
    const mid = 10 + (treble[0].time + treble[1].time) / 2;
    expect(tl.at(mid).ropes[0].phase).toBeCloseTo(0.5, 9);
  });

  it('finishes on the last blow', () => {
    const lastTime = tl.blows[tl.blows.length - 1].time;
    expect(tl.at(10 + lastTime - 0.001).finished).toBe(false);
    expect(tl.at(10 + lastTime).finished).toBe(true);
  });

  it('agrees with the rows at every blow', () => {
    for (const b of tl.blows) {
      const p = tl.at(10 + b.time);
      expect(p.last).toBe(b);
      expect(rows[b.row][b.place - 1]).toBe(b.bell);
    }
  });
});

describe('createListener', () => {
  function fakePlayer() {
    const calls: string[] = [];
    return {
      calls,
      intervalFor: () => interval,
      ring: () => {
        calls.push('ring');
        return 5;
      },
      stand: () => {
        calls.push('stand');
      },
    };
  }

  const touch = plainCourseTouch(plainHuntMethod(6), 6);

  it('plays on one tap and stops on the next', () => {
    const player = fakePlayer();
    const l = createListener(player, touch);
    expect(l.state).toBe('stopped');
    expect(l.toggle()).toBe('playing');
    expect(l.position(5)?.row).toBe(0);
    expect(l.toggle()).toBe('stopped');
    expect(l.position(6)).toBe(null);
    expect(player.calls).toEqual(['ring', 'stand']);
  });

  it('goes back to stopped by itself when the touch ends', () => {
    const l = createListener(fakePlayer(), touch);
    l.toggle();
    expect(l.position(5 + 10_000)?.finished).toBe(true);
    expect(l.state).toBe('stopped');
  });
});
