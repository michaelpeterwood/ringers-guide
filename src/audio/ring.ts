/**
 * Wires the pieces together for the browser: audio context, bell engine,
 * look-ahead scheduler and ringing chamber. Screens use this; it draws nothing.
 */

import { type Chamber, createChamber } from '../ringing/chamber';
import { type Speed, blowInterval, blows, rowSeconds } from '../ringing/rhythm';
import type { Touch } from '../ringing/touch';
import { type BellEngine, createBellEngine } from './engine';
import { type Scheduler, createScheduler } from './scheduler';
import type { Tuning } from './tuning';
import { type AudioState, audioState, unlockOnFirstTap, usePlaybackSession } from './unlock';

export interface RingOptions {
  bells: number;
  tenorLb: number;
  tenorHz: number;
  /** The tower's tuning (E-05); generic from `tenorHz` without it. */
  tuning?: Tuning;
  speed?: Speed;
  /** Seconds between pressing start and the first blow. */
  leadIn?: number;
}

export interface Ring {
  readonly ctx: AudioContext;
  readonly engine: BellEngine;
  readonly chamber: Chamber;
  readonly scheduler: Scheduler;
  audioState(): AudioState;
  /** Seconds between blows for this touch at this ring's speed. */
  intervalFor(touch: Touch): number;
  /** Ring a touch. Call from a tap. Returns the audio-clock time of the first blow. */
  ring(touch: Touch): number;
  /** Stand the bells within one row. */
  stand(): void;
  /** Stop listening for taps and close the audio context. */
  close(): Promise<void>;
}

export function createRing(options: RingOptions, page: EventTarget = document): Ring {
  usePlaybackSession();
  const ctx = new AudioContext({ latencyHint: 'interactive' });
  const engine = createBellEngine(ctx, { bells: options.bells, tenorHz: options.tenorHz, tuning: options.tuning });
  const chamber = createChamber({ bells: options.bells, striker: engine });
  const stopListening = unlockOnFirstTap(page, ctx);
  const scheduler = createScheduler({
    clock: { now: () => ctx.currentTime },
    repeat: (ms, fn) => {
      const id = setInterval(fn, ms);
      return () => clearInterval(id);
    },
    onDue: (blow) => {
      chamber.blowDue(blow);
      chamber.settle(ctx.currentTime);
    },
  });

  const intervalFor = (touch: Touch) =>
    blowInterval(rowSeconds(options.speed ?? 'tower', touch.bells, options.tenorLb), touch.bells);

  return {
    ctx,
    engine,
    chamber,
    scheduler,
    audioState: () => audioState(ctx),
    intervalFor,
    ring(touch) {
      if (touch.bells > options.bells) throw new RangeError('The touch needs more bells than this ring has');
      void ctx.resume();
      const interval = intervalFor(touch);
      const startAt = ctx.currentTime + (options.leadIn ?? 0.5);
      scheduler.start(blows(touch.rows, interval), startAt);
      return startAt;
    },
    stand: () => scheduler.stand(),
    async close() {
      scheduler.cancel();
      stopListening();
      await ctx.close();
    },
  };
}
