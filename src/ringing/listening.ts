/**
 * Listening mode (E-10), without the screen: one tap plays, one tap stops,
 * and at any moment it can say where the ringing has got to, so the method
 * line and the ropes can follow the sound exactly.
 *
 * Positions come from the same blow times the audio is scheduled with, read
 * against the audio clock, so what is shown never drifts from what is heard.
 */

import type { Row } from './placeNotation';
import { type Blow, type Stroke, blows } from './rhythm';
import type { Touch } from './touch';

export interface RopeState {
  bell: number;
  /** The stroke this rope is set for next: at hand he holds the sally, at back the tail end. */
  next: Stroke;
  /** 0 just after this bell struck, 1 at its next blow. Null before its first blow or after its last. */
  phase: number | null;
}

export interface Position {
  /** The blow struck most recently, or null before the first. */
  last: Blow | null;
  /** The row being rung (the last blow's row), or -1 before the first. */
  row: number;
  ropes: RopeState[];
  finished: boolean;
}

export interface Timeline {
  readonly startAt: number;
  readonly blows: readonly Blow[];
  /** Where the ringing is at audio-clock time `now`. */
  at(now: number): Position;
}

/** Index of the last blow at or before `t` (seconds from the first blow), or -1. */
function lastIndexAtOrBefore(list: readonly Blow[], t: number): number {
  let lo = 0;
  let hi = list.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].time <= t + 1e-9) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

export function createTimeline(rows: readonly Row[], interval: number, startAt: number): Timeline {
  const all = [...blows(rows, interval)];
  const bells = rows.length ? rows[0].length : 0;
  const byBell = new Map<number, Blow[]>();
  for (const b of all) {
    const list = byBell.get(b.bell) ?? [];
    list.push(b);
    byBell.set(b.bell, list);
  }

  return {
    startAt,
    blows: all,
    at(now) {
      const t = now - startAt;
      const i = lastIndexAtOrBefore(all, t);
      const last = i >= 0 ? all[i] : null;
      const ropes: RopeState[] = [];
      for (let bell = 1; bell <= bells; bell++) {
        const mine = byBell.get(bell) ?? [];
        const j = lastIndexAtOrBefore(mine, t);
        const nextBlow = mine[j + 1];
        const prev = j >= 0 ? mine[j] : null;
        ropes.push({
          bell,
          next: nextBlow ? nextBlow.stroke : 'hand',
          phase: prev && nextBlow ? Math.min(1, (t - prev.time) / (nextBlow.time - prev.time)) : null,
        });
      }
      return { last, row: last ? last.row : -1, ropes, finished: i === all.length - 1 && all.length > 0 };
    },
  };
}

/** What listening needs from the ring. createRing (src/audio/ring.ts) fits. */
export interface Player {
  intervalFor(touch: Touch): number;
  ring(touch: Touch): number;
  stand(): void;
}

export type ListeningState = 'stopped' | 'playing';

export interface Listener {
  readonly state: ListeningState;
  /** The one control: plays when stopped, stops when playing. Call from a tap. */
  toggle(): ListeningState;
  /** Where the ringing is now, or null when stopped. */
  position(now: number): Position | null;
}

/** The timeline uses the player's own interval, so the picture keeps time with the sound. */
export function createListener(player: Player, touch: Touch): Listener {
  let state: ListeningState = 'stopped';
  let timeline: Timeline | null = null;
  return {
    get state() {
      return state;
    },
    toggle() {
      if (state === 'stopped') {
        const startAt = player.ring(touch);
        timeline = createTimeline(touch.rows, player.intervalFor(touch), startAt);
        state = 'playing';
      } else {
        player.stand();
        timeline = null;
        state = 'stopped';
      }
      return state;
    },
    position(now) {
      if (!timeline) return null;
      const p = timeline.at(now);
      if (p.finished) {
        state = 'stopped';
        timeline = null;
      }
      return p;
    },
  };
}
