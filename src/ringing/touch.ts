/**
 * A piece of ringing from "Look to" to "Stand": rounds, the method's plain
 * course, rounds again. The calls are the ones in the method design (D-08).
 */

import { type Method, leadOf, methodRows, ringingBells } from './method';
import { type Row, plainCourse, rounds } from './placeNotation';

export interface Call {
  /** The row the call is made on (always a handstroke). */
  row: number;
  words: string;
}

export interface Touch {
  method: Method;
  /** Bells ringing, covering bells included. */
  bells: number;
  /** Said before the first blow, in order. */
  leadIn: readonly string[];
  rows: readonly Row[];
  calls: readonly Call[];
  /** First row of the method itself. */
  methodStartsAt: number;
  /** Row where rounds comes back after the method. */
  roundsAt: number;
}

export const LEAD_IN = ['Look to', "Treble's going", "She's gone"] as const;

/** Whole pulls of rounds before the method starts. */
export const ROUNDS_BEFORE = 3;
/** Whole pulls of rounds after the method comes round, before the bells stand. */
export const ROUNDS_AFTER = 2;

export function startCall(method: Method): string {
  return `${method.title} starts next round`;
}

/**
 * Build the touch. The start call is made at the handstroke of the third whole
 * pull of rounds, so the method starts at the next handstroke: exactly three
 * whole pulls of rounds come first.
 */
export function plainCourseTouch(method: Method, towerBells: number): Touch {
  const bells = ringingBells(method, towerBells);
  const roundsRow = rounds(bells);
  const rows: Row[] = [];
  for (let i = 0; i < ROUNDS_BEFORE * 2; i++) rows.push(roundsRow);

  const methodStartsAt = rows.length;
  const isRounds = method.title === 'Rounds';
  const changes = isRounds ? 0 : plainCourse(leadOf(method), method.stage).changes;
  for (const row of methodRows(method, towerBells, changes)) rows.push(row);
  const roundsAt = rows.length - 1;

  // Ring on in rounds to a backstroke, then two more whole pulls.
  if (rows.length % 2 === 1) rows.push(roundsRow);
  for (let i = 0; i < ROUNDS_AFTER * 2; i++) rows.push(roundsRow);

  const calls: Call[] = [];
  if (!isRounds) {
    calls.push({ row: methodStartsAt - 2, words: startCall(method) });
    calls.push({ row: nextHandstroke(roundsAt), words: "That's all" });
  }
  calls.push({ row: rows.length - 2, words: 'Stand' });

  return { method, bells, leadIn: LEAD_IN, rows, calls, methodStartsAt, roundsAt };
}

function nextHandstroke(row: number): number {
  return row % 2 === 0 ? row : row + 1;
}
