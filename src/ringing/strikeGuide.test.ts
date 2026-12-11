import { describe, expect, it } from 'vitest';
import type { TimedBlow } from '../audio/scheduler';
import { createChamber, liveRinger } from './chamber';
import { rounds } from './placeNotation';
import { blowInterval, blows } from './rhythm';
import { guideAt, guideCues, judge, scoreTouch } from './strikeGuide';

const interval = blowInterval(2.1, 6);
const timed: TimedBlow[] = [...blows(Array.from({ length: 6 }, () => rounds(6)), interval)].map((b) => ({
  ...b,
  at: 1 + b.time,
}));

describe('guideCues', () => {
  it('gives one cue per blow of his bell, at the blow', () => {
    const cues = guideCues(timed, 3, interval);
    expect(cues.length).toBe(6);
    expect(cues.every((c) => c.blow.bell === 3 && c.at === c.blow.at)).toBe(true);
  });

  it('shows each cue a row ahead, but not before his previous blow', () => {
    const cues = guideCues(timed, 3, interval);
    expect(cues[0].at - cues[0].showFrom).toBeCloseTo(6 * interval, 9);
    for (let i = 1; i < cues.length; i++) expect(cues[i].showFrom).toBeGreaterThan(cues[i - 1].at - 1e-9);
  });
});

describe('guideAt', () => {
  const cues = guideCues(timed, 3, interval);

  it('shows nothing before the first cue appears', () => {
    expect(guideAt(cues, cues[0].showFrom - 0.01)).toBe(null);
  });

  it('reaches the perfect moment at progress 1', () => {
    const s = guideAt(cues, cues[0].at);
    expect(s?.cue).toBe(cues[0]);
    expect(s?.progress).toBe(1);
  });

  it('is halfway half way through', () => {
    const c = cues[0];
    expect(guideAt(cues, (c.showFrom + c.at) / 2)?.progress).toBeCloseTo(0.5, 9);
  });

  it('moves to the next blow once the moment passes', () => {
    expect(guideAt(cues, cues[0].at + 0.01)?.cue).toBe(cues[1]);
  });
});

describe('judge', () => {
  it('allows a quarter of a blow either way by default', () => {
    expect(judge(0, interval)).toBe('on time');
    expect(judge(interval * 0.24, interval)).toBe('on time');
    expect(judge(-interval * 0.3, interval)).toBe('early');
    expect(judge(interval * 0.3, interval)).toBe('late');
    expect(judge(null, interval)).toBe('missed');
  });
});

describe('scoreTouch', () => {
  function ringWith(pulls: (blow: TimedBlow) => number | null) {
    const struck: number[] = [];
    const chamber = createChamber({ bells: 6, striker: { strike: (b) => struck.push(b) } });
    chamber.assign(3, liveRinger('touch'));
    for (const blow of timed) {
      chamber.blowDue(blow);
      if (blow.bell === 3) {
        const t = pulls(blow);
        if (t !== null) chamber.rope(3).pull(t);
      }
    }
    chamber.settle(100);
    return { chamber, struck };
  }

  it('is off by default and shows nothing', () => {
    const { chamber } = ringWith((b) => b.at);
    expect(scoreTouch(chamber.strikes, chamber.misses, interval)).toBe(null);
  });

  it('counts his blows only, when turned on', () => {
    let n = 0;
    const { chamber } = ringWith((b) => {
      n += 1;
      if (n === 2) return b.at + 0.2; // late, but inside the chamber's 0.25 s window
      if (n === 4) return null;
      return b.at;
    });
    const score = scoreTouch(chamber.strikes, chamber.misses, interval, { enabled: true });
    expect(score).toEqual({ blows: 6, onTime: 4, early: 0, late: 1, missed: 1 });
  });

  it('never stops the band when he misses every blow', () => {
    const { chamber, struck } = ringWith(() => null);
    expect(struck.filter((b) => b !== 3).length).toBe(30);
    expect(chamber.misses.length).toBe(6);
    expect(scoreTouch(chamber.strikes, chamber.misses, interval, { enabled: true })?.missed).toBe(6);
  });
});
