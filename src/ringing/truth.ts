/**
 * Touches with calls, and proving them true (C-13, engine part).
 *
 * A touch here is a method rung lead by lead, where at chosen lead ends a call
 * (a bob or a single) replaces the last changes of the lead. It is true when no
 * row is rung twice before it comes back to rounds.
 *
 * Which calls a method uses and which touches are standard are facts about
 * ringing practice, so they are never written here from memory. They come in
 * as data, with their source, and this module only builds the rows and proves
 * them. A touch is offered only once proveTouch says it is true.
 */

import { type Change, type Row, applyChange, isRounds, rounds, rowToString } from './placeNotation';

/** A call: these changes replace the last `changes.length` changes of the lead. */
export interface CallDef {
  /** As it is called in the tower, e.g. "Bob". */
  name: string;
  changes: readonly Change[];
}

/** For each lead in turn: null for a plain lead, or the name of the call made at its end. */
export type Calling = readonly (string | null)[];

export interface CalledTouch {
  rows: Row[];
  /** Number of changes rung (rows after the first). */
  changes: number;
  leads: number;
  /** Rows at which a call takes effect: the first row changed by the call. */
  calls: { row: number; name: string }[];
  comesRound: boolean;
}

/** Number of different rows on `stage` bells: the extent. */
export function extentLength(stage: number): number {
  let n = 1;
  for (let i = 2; i <= stage; i++) n *= i;
  return n;
}

function leadWithCall(lead: readonly Change[], call: CallDef | undefined): readonly Change[] {
  if (!call) return lead;
  if (call.changes.length === 0 || call.changes.length > lead.length) {
    throw new RangeError(`The call ${call.name} must replace between 1 and ${lead.length} changes`);
  }
  return [...lead.slice(0, lead.length - call.changes.length), ...call.changes];
}

/**
 * Ring a touch from rounds. Stops when it comes round at a lead end, or when
 * the calling runs out, whichever is first. A calling shorter than the touch
 * leaves the touch unfinished (comesRound false).
 */
export function composeTouch(
  lead: readonly Change[],
  stage: number,
  calls: readonly CallDef[],
  calling: Calling,
): CalledTouch {
  const byName = new Map(calls.map((c) => [c.name, c]));
  let row = rounds(stage);
  const rows: Row[] = [row];
  const called: { row: number; name: string }[] = [];
  let leads = 0;
  for (const name of calling) {
    const call = name === null ? undefined : byName.get(name);
    if (name !== null && !call) throw new RangeError(`No call named ${name}`);
    const changes = leadWithCall(lead, call);
    if (call) called.push({ row: rows.length + lead.length - call.changes.length, name: call.name });
    for (const c of changes) {
      row = applyChange(row, c);
      rows.push(row);
    }
    leads += 1;
    if (isRounds(row)) return { rows, changes: rows.length - 1, leads, calls: called, comesRound: true };
  }
  return { rows, changes: rows.length - 1, leads, calls: called, comesRound: false };
}

export interface Repeat {
  row: string;
  first: number;
  again: number;
}

export interface TruthReport {
  true: boolean;
  comesRound: boolean;
  changes: number;
  repeats: Repeat[];
  problems: string[];
}

/**
 * Prove a touch true: it comes round, is no longer than the extent, and no row
 * is rung twice before the final rounds.
 */
export function proveRows(rows: readonly Row[], stage: number): TruthReport {
  const problems: string[] = [];
  const comesRound = rows.length > 1 && isRounds(rows[rows.length - 1]);
  if (!comesRound) problems.push('It does not come round');
  const changes = rows.length - 1;
  if (changes > extentLength(stage)) problems.push(`It is longer than the extent of ${extentLength(stage)}; only single-extent touches are checked`);
  const seen = new Map<string, number>();
  const repeats: Repeat[] = [];
  const body = comesRound ? rows.slice(0, -1) : rows;
  body.forEach((r, i) => {
    const key = rowToString(r);
    const first = seen.get(key);
    if (first === undefined) seen.set(key, i);
    else repeats.push({ row: key, first, again: i });
  });
  if (repeats.length) problems.push(`${repeats.length} row${repeats.length > 1 ? 's are' : ' is'} rung twice`);
  return { true: problems.length === 0, comesRound, changes, repeats, problems };
}

/** Compose and prove in one step. */
export function proveTouch(
  lead: readonly Change[],
  stage: number,
  calls: readonly CallDef[],
  calling: Calling,
): TruthReport & { touch: CalledTouch } {
  const touch = composeTouch(lead, stage, calls, calling);
  return { ...proveRows(touch.rows, stage), touch };
}

/**
 * Find true touches by trying every calling up to `maxLeads` leads. Useful to
 * check that a method and its calls can make short true touches at all, and to
 * test this module. Returns callings in the order found (fewest leads first).
 */
export function findTrueTouches(
  lead: readonly Change[],
  stage: number,
  calls: readonly CallDef[],
  options: { maxLeads: number; maxCalls?: number; limit?: number },
): Calling[] {
  const choices: (string | null)[] = [null, ...calls.map((c) => c.name)];
  const found: Calling[] = [];
  const limit = options.limit ?? 100;
  const maxCalls = options.maxCalls ?? options.maxLeads;
  for (let n = 1; n <= options.maxLeads && found.length < limit; n++) {
    const walk = (prefix: (string | null)[], used: number) => {
      if (found.length >= limit) return;
      if (prefix.length === n) {
        const t = composeTouch(lead, stage, calls, prefix);
        if (t.comesRound && t.leads === n && proveRows(t.rows, stage).true) found.push([...prefix]);
        return;
      }
      for (const c of choices) {
        const u = used + (c === null ? 0 : 1);
        if (u <= maxCalls) walk([...prefix, c], u);
      }
    };
    walk([], 0);
  }
  return found;
}

/** A touch as it will come in as data, with where it came from. */
export interface TouchEntry {
  method: string;
  stage: number;
  /** The method's lead, from the library's place notation. */
  lead: readonly Change[];
  calls: readonly CallDef[];
  calling: Calling;
  /** Where the calls and the calling were taken from. Required: nothing from memory. */
  source: string;
}

/**
 * Only touches that are sourced and prove true are offered. Everything else
 * comes back in `refused` with the reason, so a build can fail on it.
 */
export function offerableTouches(entries: readonly TouchEntry[]): {
  offered: TouchEntry[];
  refused: { entry: TouchEntry; reasons: string[] }[];
} {
  const offered: TouchEntry[] = [];
  const refused: { entry: TouchEntry; reasons: string[] }[] = [];
  for (const entry of entries) {
    const reasons: string[] = [];
    if (!entry.source.trim()) reasons.push('No source given');
    try {
      const r = proveTouch(entry.lead, entry.stage, entry.calls, entry.calling);
      reasons.push(...r.problems);
    } catch (e) {
      reasons.push(e instanceof Error ? e.message : String(e));
    }
    if (reasons.length) refused.push({ entry, reasons });
    else offered.push(entry);
  }
  return { offered, refused };
}
