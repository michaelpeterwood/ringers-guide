/**
 * Rhythm: when each bell strikes.
 *
 * Bells ring in whole pulls: a handstroke row then a backstroke row. After each
 * backstroke the band leaves a gap of one blow before the next handstroke (the
 * handstroke gap). So a whole pull on n bells takes 2n + 1 blows.
 *
 * Times here are in seconds from the first blow. The audio engine adds its own
 * clock's start time.
 */

import type { Row } from './placeNotation';

export type Stroke = 'hand' | 'back';
export type Speed = 'steady' | 'tower' | 'brisk';

export interface Blow {
  /** Row number from the start, 0 = first handstroke. */
  row: number;
  /** Place in the row, 1 = leading. */
  place: number;
  bell: number;
  stroke: Stroke;
  /** Seconds after the first blow. */
  time: number;
}

/** Horton: 6 bells, tenor 8-0-23, rung at about 2.1 seconds a row. */
export const CALIBRATION = { bells: 6, tenorLb: 919, rowSeconds: 2.1 } as const;

/** Blows in a whole pull, counting the handstroke gap. */
export function blowsPerWholePull(bells: number): number {
  return 2 * bells + 1;
}

/** Seconds between blows when a row takes `rowSeconds` on average (gap included). */
export function blowInterval(rowSeconds: number, bells: number): number {
  if (!(rowSeconds > 0)) throw new RangeError('A row must take some time');
  return (2 * rowSeconds) / blowsPerWholePull(bells);
}

const SPEED_FACTOR: Readonly<Record<Speed, number>> = { steady: 1.15, tower: 1, brisk: 0.88 };

/**
 * Seconds a row takes at tower pace for this tower.
 *
 * The gap between blows is set by how fast the heaviest bell swings, which grows
 * slowly with its weight. This is a starting guess, pinned to Horton at 2.1 s a
 * row and meant to be tuned by ear: the gap grows with the sixth root of the
 * tenor's weight, kept between 0.22 s and 0.45 s.
 */
export function towerPaceRowSeconds(bells: number, tenorLb: number): number {
  if (!(tenorLb > 0)) throw new RangeError('Tenor weight must be positive');
  const base = blowInterval(CALIBRATION.rowSeconds, CALIBRATION.bells);
  const gap = Math.min(0.45, Math.max(0.22, base * Math.pow(tenorLb / CALIBRATION.tenorLb, 1 / 6)));
  return (gap * blowsPerWholePull(bells)) / 2;
}

export function rowSeconds(speed: Speed, bells: number, tenorLb: number): number {
  return towerPaceRowSeconds(bells, tenorLb) * SPEED_FACTOR[speed];
}

/** Which stroke a row is: rows alternate, starting at handstroke. */
export function strokeOf(row: number): Stroke {
  return row % 2 === 0 ? 'hand' : 'back';
}

/** Time of the first blow of a row. */
export function rowStart(row: number, bells: number, interval: number): number {
  const pulls = Math.floor(row / 2);
  const inPull = row % 2 === 0 ? 0 : bells;
  return (pulls * blowsPerWholePull(bells) + inPull) * interval;
}

/** The blows of one row, in striking order. */
export function blowsOfRow(rowIndex: number, row: Row, interval: number): Blow[] {
  const start = rowStart(rowIndex, row.length, interval);
  const stroke = strokeOf(rowIndex);
  return row.map((bell, i) => ({ row: rowIndex, place: i + 1, bell, stroke, time: start + i * interval }));
}

/** Blows for a sequence of rows, lazily. */
export function* blows(rows: Iterable<Row>, interval: number): Generator<Blow> {
  let i = 0;
  for (const row of rows) {
    yield* blowsOfRow(i, row, interval);
    i += 1;
  }
}
