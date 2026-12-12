/**
 * Tuning each tower's bells (E-05).
 *
 * Where the tower data gives every bell's nominal frequency, the bells are
 * tuned to those figures and can be checked to within 5 cents (ACC-07). Where
 * any bell's figure is missing, the whole ring falls back to the generic major
 * scale down from the tenor, and is marked generic so no screen claims these
 * are the real notes (ACC-08).
 *
 * This file does not read Dove's files. The data converter (F-11) hands it one
 * nominal per bell, treble first, or null where none is recorded.
 */

import { genericNominals } from './voice';

/** How far apart two frequencies are, in cents (100 to a semitone). */
export function centsBetween(hz: number, referenceHz: number): number {
  if (!(hz > 0) || !(referenceHz > 0)) throw new RangeError('Frequencies must be above zero');
  return 1200 * Math.log2(hz / referenceHz);
}

export type Tuning =
  /** Tuned to the tower's recorded nominals. */
  | { kind: 'tower'; nominals: number[] }
  /** A generic major scale from the tenor: makes no claim to real notes. */
  | { kind: 'generic'; nominals: number[]; reason: 'no-figures' | 'some-missing' | 'figures-out-of-order' };

const usable = (hz: number | null | undefined): hz is number =>
  typeof hz === 'number' && Number.isFinite(hz) && hz > 0;

/**
 * Tuning for a ring from its recorded nominals (treble first; null where
 * missing). `fallbackTenorHz` sets the generic scale when the tower's own
 * tenor figure is not known.
 */
export function towerTuning(recorded: readonly (number | null | undefined)[], fallbackTenorHz: number): Tuning {
  const bells = recorded.length;
  if (bells < 1) throw new RangeError('A ring needs at least one bell');
  const known = recorded.filter(usable);
  const tenor = recorded[bells - 1];
  const genericFrom = usable(tenor) ? tenor : fallbackTenorHz;
  if (known.length === 0) return { kind: 'generic', nominals: genericNominals(bells, fallbackTenorHz), reason: 'no-figures' };
  if (known.length < bells) return { kind: 'generic', nominals: genericNominals(bells, genericFrom), reason: 'some-missing' };
  // A ring is hung treble (highest) to tenor (lowest). Figures that are not in
  // that order are more likely a data slip than a real ring, so do not trust them.
  for (let i = 1; i < bells; i++) {
    if (!((recorded[i] as number) < (recorded[i - 1] as number))) {
      return { kind: 'generic', nominals: genericNominals(bells, genericFrom), reason: 'figures-out-of-order' };
    }
  }
  return { kind: 'tower', nominals: recorded.map((hz) => hz as number) };
}

export interface TuningCheck {
  /** True when every bell is within the tolerance. */
  ok: boolean;
  /** Largest error in cents, by size. */
  worst: number;
  bells: { bell: number; cents: number }[];
}

/** ACC-07: each bell within this many cents of the recorded pitch. */
export const TUNING_TOLERANCE_CENTS = 5;

/** Compare the frequencies the app will sound with the recorded ones. */
export function checkTuning(
  sounding: readonly number[],
  recorded: readonly number[],
  toleranceCents = TUNING_TOLERANCE_CENTS,
): TuningCheck {
  if (sounding.length !== recorded.length) throw new RangeError('Different numbers of bells');
  const bells = sounding.map((hz, i) => ({ bell: i + 1, cents: centsBetween(hz, recorded[i]) }));
  const worst = bells.reduce((w, b) => Math.max(w, Math.abs(b.cents)), 0);
  return { ok: worst <= toleranceCents, worst, bells };
}
