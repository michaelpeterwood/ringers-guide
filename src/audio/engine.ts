/**
 * The bell engine (F-06): one synthesised buffer per bell, struck at exact
 * times on the audio clock. Every strike is logged.
 */

import type { Striker } from '../ringing/chamber';
import type { Tuning } from './tuning';
import { genericNominals, synthesiseBell } from './voice';

/** The parts of AudioContext the engine uses, so tests can pass a fake. */
export interface EngineContext {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly destination: AudioNode | unknown;
  createBuffer(channels: number, length: number, sampleRate: number): { copyToChannel(data: Float32Array, channel: number): void };
  createBufferSource(): {
    buffer: unknown;
    connect(node: unknown): unknown;
    start(when: number): void;
  };
  createGain(): { gain: { value: number }; connect(node: unknown): unknown };
}

export interface StrikeLogEntry {
  bell: number;
  /** Requested strike time on the audio clock. */
  at: number;
  /** currentTime when the strike was handed to the audio hardware. */
  handedOverAt: number;
}

export interface BellEngine extends Striker {
  readonly bells: number;
  /**
   * True when the bells are a generic major scale, which makes no claim to any
   * tower's real notes. False when tuned to the tower's recorded nominals. The
   * voices are synthesised either way, never a recording.
   */
  readonly generic: boolean;
  /** Nominal frequency of each bell, treble first. */
  readonly nominals: readonly number[];
  readonly log: readonly StrikeLogEntry[];
  now(): number;
}

export interface EngineOptions {
  bells: number;
  tenorHz: number;
  /** The tower's tuning (E-05). Without it the ring is generic, from `tenorHz`. */
  tuning?: Tuning;
  /** Overall level, 0 to 1. */
  volume?: number;
}

export function createBellEngine(ctx: EngineContext, options: EngineOptions): BellEngine {
  if (options.tuning && options.tuning.nominals.length !== options.bells) {
    throw new RangeError('The tuning has a different number of bells');
  }
  const nominals = options.tuning?.nominals ?? genericNominals(options.bells, options.tenorHz);
  const buffers = nominals.map((hz) => {
    const samples = synthesiseBell(hz, ctx.sampleRate);
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    return buffer;
  });
  const master = ctx.createGain();
  // Leave headroom for several bells sounding at once.
  master.gain.value = (options.volume ?? 0.8) / Math.sqrt(options.bells);
  master.connect(ctx.destination);

  const log: StrikeLogEntry[] = [];

  return {
    bells: options.bells,
    generic: options.tuning?.kind !== 'tower',
    nominals,
    log,
    now: () => ctx.currentTime,
    strike(bell, time) {
      const buffer = buffers[bell - 1];
      if (!buffer) throw new RangeError(`No bell ${bell}`);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(master);
      source.start(time);
      log.push({ bell, at: time, handedOverAt: ctx.currentTime });
    },
  };
}
