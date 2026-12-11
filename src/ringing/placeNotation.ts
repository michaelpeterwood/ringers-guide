/**
 * Rows, changes and place notation.
 *
 * A row is the order the bells strike in, written as bell numbers (1 = treble).
 * A change is the set of places that stay put; every other pair of adjacent
 * bells swaps. Method changes are never written out by hand: they are generated
 * here from the method's place notation, as published by the Central Council.
 *
 * This file imports nothing so the build-time library converter can run it
 * directly with Node.
 */

export type Row = readonly number[];

/** A change: the places (1-based) that stay put. Empty means every pair swaps ("x"). */
export type Change = readonly number[];

export const MIN_STAGE = 3;
export const MAX_STAGE = 16;

/** Place characters used by the Central Council: 1–9, 0 = 10, E = 11, T = 12, then A–D. */
const PLACE_CHARS = '1234567890ETABCD';

export function placeChar(place: number): string {
  const ch = PLACE_CHARS[place - 1];
  if (!ch) throw new RangeError(`No place character for place ${place}`);
  return ch;
}

export function placeFromChar(ch: string): number {
  const i = PLACE_CHARS.indexOf(ch.toUpperCase());
  if (i < 0) throw new SyntaxError(`Not a place character: "${ch}"`);
  return i + 1;
}

function checkStage(stage: number): void {
  if (!Number.isInteger(stage) || stage < MIN_STAGE || stage > MAX_STAGE) {
    throw new RangeError(`Stage must be a whole number from ${MIN_STAGE} to ${MAX_STAGE}, not ${stage}`);
  }
}

export function rounds(stage: number): Row {
  checkStage(stage);
  return Array.from({ length: stage }, (_, i) => i + 1);
}

export function isRounds(row: Row): boolean {
  return row.every((bell, i) => bell === i + 1);
}

export function rowsEqual(a: Row, b: Row): boolean {
  return a.length === b.length && a.every((bell, i) => bell === b[i]);
}

/** Write a row the way ringers do, e.g. 135264. */
export function rowToString(row: Row): string {
  return row.map(placeChar).join('');
}

export function rowFromString(text: string): Row {
  return [...text].map(placeFromChar);
}

/** True when the row holds each bell 1..n exactly once. */
export function isPermutation(row: Row): boolean {
  const seen = new Set(row);
  return seen.size === row.length && row.every((bell) => Number.isInteger(bell) && bell >= 1 && bell <= row.length);
}

/** True when going from `a` to `b` moves every bell by at most one place. */
export function isValidChange(a: Row, b: Row): boolean {
  if (a.length !== b.length || !isPermutation(a) || !isPermutation(b)) return false;
  const placeIn = (row: Row, bell: number) => row.indexOf(bell);
  return a.every((bell, i) => Math.abs(placeIn(b, bell) - i) <= 1);
}

/**
 * Complete a change for a stage by adding the external places the notation
 * leaves implied (an odd gap below the lowest place means the lead is made,
 * an odd gap above the highest means the back bell lies).
 */
export function completeChange(places: Change, stage: number): Change {
  checkStage(stage);
  const sorted = [...new Set(places)].sort((a, b) => a - b);
  for (const p of sorted) {
    if (p < 1 || p > stage) throw new RangeError(`Place ${p} is outside a stage of ${stage}`);
  }
  const out = [...sorted];
  if (sorted.length === 0) {
    if (stage % 2 === 1) throw new SyntaxError(`"x" is not a change on an odd number of bells (${stage})`);
    return out;
  }
  if ((sorted[0] - 1) % 2 === 1) out.unshift(1);
  if ((stage - sorted[sorted.length - 1]) % 2 === 1) out.push(stage);
  // Between fixed places the bells must pair off exactly.
  for (let i = 1; i < out.length; i++) {
    if ((out[i] - out[i - 1] - 1) % 2 === 1) {
      throw new SyntaxError(`Places ${out[i - 1]} and ${out[i]} leave an odd number of bells between them`);
    }
  }
  return out;
}

/** Apply a complete change to a row. */
export function applyChange(row: Row, change: Change): Row {
  const fixed = new Set(change);
  const next = [...row];
  for (let i = 0; i < next.length; ) {
    if (fixed.has(i + 1)) {
      i += 1;
      continue;
    }
    if (i + 1 >= next.length || fixed.has(i + 2)) {
      throw new SyntaxError(`Change ${changeToString(change)} leaves place ${i + 1} without a partner`);
    }
    const t = next[i];
    next[i] = next[i + 1];
    next[i + 1] = t;
    i += 2;
  }
  return next;
}

export function changeToString(change: Change): string {
  return change.length === 0 ? 'x' : change.map(placeChar).join('');
}

/** Split one segment of notation ("x16x16x16") into changes. */
function parseSegment(segment: string, stage: number): Change[] {
  const changes: Change[] = [];
  let places: number[] = [];
  let open = false;
  const flush = () => {
    if (open) changes.push(completeChange(places, stage));
    places = [];
    open = false;
  };
  for (const ch of segment.replace(/\s+/g, '')) {
    if (ch === 'x' || ch === 'X' || ch === '-') {
      flush();
      changes.push(completeChange([], stage));
    } else if (ch === '.') {
      flush();
    } else {
      places.push(placeFromChar(ch));
      open = true;
    }
  }
  flush();
  return changes;
}

/** A palindrome of a section: the changes then the same changes back, without repeating the last one. */
function palindrome(changes: Change[]): Change[] {
  return [...changes, ...changes.slice(0, -1).reverse()];
}

/**
 * Parse place notation into one lead of changes.
 *
 * Accepts the Central Council's forms:
 * - plain: "x16x16x16x16x16x12"
 * - comma: "x16x16x16,12" (each side is a palindrome)
 * - prefixed: "&x16x16x16,+12" (& = palindrome, + = as written)
 */
export function parsePlaceNotation(notation: string, stage: number): Change[] {
  checkStage(stage);
  const text = notation.trim();
  if (!text) throw new SyntaxError('Empty place notation');

  if (/[&+]/.test(text)) {
    const parts = text.split(/(?=[&+])/).map((p) => p.replace(/,$/, ''));
    return parts.flatMap((part) => {
      const kind = part[0];
      const body = part.slice(1).replace(/^,/, '');
      const segments = body.split(',').map((s) => parseSegment(s, stage));
      // "&a,b" means the same as "a,b": each side is a palindrome.
      if (kind === '&') return segments.flatMap(palindrome);
      return segments.flat();
    });
  }

  const sections = text.split(',');
  if (sections.length === 1) return parseSegment(text, stage);
  return sections.flatMap((s) => palindrome(parseSegment(s, stage)));
}

/** Write a lead of changes back out in plain form, e.g. "x16x16x16x16x16x12". */
export function notationToString(changes: readonly Change[]): string {
  let out = '';
  for (const c of changes) {
    const s = changeToString(c);
    if (s === 'x' || out === '' || out.endsWith('x')) out += s;
    else out += '.' + s;
  }
  return out;
}

/** Rows of one lead, starting from (and including) `start`. The last row is the lead head of the next lead. */
export function leadRows(start: Row, lead: readonly Change[]): Row[] {
  const rows: Row[] = [start];
  let row = start;
  for (const change of lead) {
    row = applyChange(row, change);
    rows.push(row);
  }
  return rows;
}

export interface PlainCourse {
  /** Every row from rounds back to rounds, both ends included. */
  rows: Row[];
  /** Number of changes rung, i.e. rows.length - 1. */
  changes: number;
  leads: number;
  leadHead: Row;
}

/**
 * Ring the plain course: repeat the lead from rounds until rounds comes back.
 * Throws if it does not come round within `maxRows`.
 */
export function plainCourse(lead: readonly Change[], stage: number, maxRows = 20000): PlainCourse {
  checkStage(stage);
  if (lead.length === 0) throw new SyntaxError('A lead needs at least one change');
  const start = rounds(stage);
  const rows: Row[] = [start];
  let row = start;
  let leadHead: Row | null = null;
  while (rows.length <= maxRows) {
    for (const change of lead) {
      row = applyChange(row, change);
      rows.push(row);
    }
    leadHead ??= row;
    if (isRounds(row)) {
      return { rows, changes: rows.length - 1, leads: (rows.length - 1) / lead.length, leadHead };
    }
  }
  throw new RangeError(`The plain course did not come round within ${maxRows} rows`);
}

/** Plain Hunt on any number of bells, built from the rule rather than a library entry. */
export function plainHuntLead(stage: number): Change[] {
  checkStage(stage);
  const even = stage % 2 === 0;
  const a: Change = even ? [] : [stage];
  const b: Change = even ? [1, stage] : [1];
  const lead: Change[] = [];
  for (let i = 0; i < stage; i++) lead.push(a, b);
  return lead;
}
