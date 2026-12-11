/**
 * The ringing chamber (F-12).
 *
 * Every rope is driven by a ringer. The band rings its ropes exactly on time;
 * a touch ringer is the person tapping; a remote ringer is someone ringing from
 * elsewhere. The chamber does not care which: it tells each ringer when its
 * bell's blow is due, and strikes the bell whenever that rope is pulled.
 *
 * A missed blow never stops the band: the chamber notes it and rings on.
 */

import type { TimedBlow } from '../audio/scheduler';

export type RingerKind = 'band' | 'touch' | 'remote';

/** What a ringer holds. Pulling it strikes the bell at `time` on the audio clock. */
export interface Rope {
  readonly bell: number;
  pull(time: number): void;
}

export interface Ringer {
  readonly kind: RingerKind;
  /** A blow on this ringer's rope is coming up. Band ringers pull for it now, ahead of time. */
  blowDue(blow: TimedBlow, rope: Rope): void;
}

/** Strikes a bell. In the app this is the audio engine. */
export interface Striker {
  strike(bell: number, time: number): void;
}

export interface StrikeRecord {
  bell: number;
  ringer: RingerKind;
  /** When the bell was struck, on the audio clock. */
  time: number;
  /** The blow it answered, if it was near enough to one. */
  blow: TimedBlow | null;
  /** time - blow.at, in seconds; null when the strike matched no blow. */
  error: number | null;
}

export interface MissRecord {
  blow: TimedBlow;
  ringer: RingerKind;
}

/** The band: rings every blow exactly on time. */
export const bandRinger: Ringer = {
  kind: 'band',
  blowDue: (blow, rope) => rope.pull(blow.at),
};

/** A ringer whose pulls come from outside (a tap, or the network). */
export function liveRinger(kind: 'touch' | 'remote'): Ringer {
  return { kind, blowDue: () => {} };
}

export interface ChamberOptions {
  bells: number;
  striker: Striker;
  /** How far either side of a blow a pull still counts as that blow, in seconds. */
  window?: number;
}

export interface Chamber {
  /** Put a ringer on a rope. Bells without one are rung by the band. */
  assign(bell: number, ringer: Ringer): void;
  ringerFor(bell: number): Ringer;
  rope(bell: number): Rope;
  /** Feed this from the scheduler's onDue. */
  blowDue(blow: TimedBlow): void;
  /** Note blows nobody pulled for. Call with the audio clock's time now and then. */
  settle(now: number): void;
  readonly strikes: readonly StrikeRecord[];
  readonly misses: readonly MissRecord[];
}

export function createChamber(options: ChamberOptions): Chamber {
  const window = options.window ?? 0.25;
  const ringers = new Map<number, Ringer>();
  const awaiting = new Map<number, TimedBlow[]>();
  const strikes: StrikeRecord[] = [];
  const misses: MissRecord[] = [];

  const checkBell = (bell: number) => {
    if (!Number.isInteger(bell) || bell < 1 || bell > options.bells) {
      throw new RangeError(`No bell ${bell} in a ring of ${options.bells}`);
    }
  };

  const ringerFor = (bell: number) => ringers.get(bell) ?? bandRinger;

  function take(bell: number, time: number): TimedBlow | null {
    const queue = awaiting.get(bell) ?? [];
    let best = -1;
    for (let i = 0; i < queue.length; i++) {
      const d = Math.abs(queue[i].at - time);
      if (d <= window && (best < 0 || d < Math.abs(queue[best].at - time))) best = i;
    }
    if (best < 0) return null;
    const [blow] = queue.splice(best, 1);
    return blow;
  }

  const ropes = new Map<number, Rope>();
  function rope(bell: number): Rope {
    checkBell(bell);
    let r = ropes.get(bell);
    if (!r) {
      r = {
        bell,
        pull(time) {
          const blow = take(bell, time);
          options.striker.strike(bell, time);
          strikes.push({ bell, ringer: ringerFor(bell).kind, time, blow, error: blow ? time - blow.at : null });
        },
      };
      ropes.set(bell, r);
    }
    return r;
  }

  return {
    assign(bell, ringer) {
      checkBell(bell);
      ringers.set(bell, ringer);
    },
    ringerFor,
    rope,
    blowDue(blow) {
      const queue = awaiting.get(blow.bell) ?? [];
      queue.push(blow);
      awaiting.set(blow.bell, queue);
      ringerFor(blow.bell).blowDue(blow, rope(blow.bell));
    },
    settle(now) {
      for (const [bell, queue] of awaiting) {
        while (queue.length && queue[0].at + window < now) {
          misses.push({ blow: queue.shift()!, ringer: ringerFor(bell).kind });
        }
      }
    },
    strikes,
    misses,
  };
}
