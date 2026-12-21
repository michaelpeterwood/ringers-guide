import {
  type Change,
  type Row,
  applyChange,
  parsePlaceNotation,
  plainHuntLead,
  rounds,
} from './placeNotation';

/** A method as the app holds it. Changes are always generated from `notation`. */
export interface Method {
  /** Full title, e.g. "Plain Bob Minor". Rounds and Plain Hunt are built in. */
  title: string;
  stage: number;
  /** Place notation as published, or null for Rounds and Plain Hunt, which are built from their rule. */
  notation: string | null;
  /** Where the entry came from. */
  source: 'built-in' | 'cccbr';
}

export function roundsMethod(stage: number): Method {
  return { title: 'Rounds', stage, notation: null, source: 'built-in' };
}

export function plainHuntMethod(stage: number): Method {
  return { title: `Plain Hunt on ${stage}`, stage, notation: null, source: 'built-in' };
}

/** Rounds and Plain Hunt sit at the top of every list. */
export function builtInMethods(stage: number): Method[] {
  return [roundsMethod(stage), plainHuntMethod(stage)];
}

export function leadOf(method: Method): Change[] {
  if (method.notation !== null) return parsePlaceNotation(method.notation, method.stage);
  if (method.title === 'Rounds') return [Array.from({ length: method.stage }, (_, i) => i + 1)];
  return plainHuntLead(method.stage);
}

/**
 * How many bells ring the method on a tower of `towerBells`.
 * Odd-bell methods take a covering bell behind when there is one (Doubles on six,
 * Triples on eight, and so on). Extra bells beyond that are not rung.
 */
export function ringingBells(method: Method, towerBells: number): number {
  if (towerBells < method.stage) {
    throw new RangeError(`${method.title} needs ${method.stage} bells; the tower has ${towerBells}`);
  }
  return method.stage % 2 === 1 && towerBells > method.stage ? method.stage + 1 : method.stage;
}

/** Which bell covers, if any: the tenor when the tower has exactly one spare bell. */
export function coveringBell(method: Method, towerBells: number): number | null {
  const bells = ringingBells(method, towerBells);
  return bells > method.stage ? bells : null;
}

/** Add covering bells to the back of a row: they ring in their own places every row. */
export function withCover(row: Row, bells: number): Row {
  if (bells < row.length) throw new RangeError('Cannot cover with fewer bells than the row');
  const out = [...row];
  for (let b = row.length + 1; b <= bells; b++) out.push(b);
  return out;
}

/** Endless rows of the method from rounds, with covering bells added. Stops after `maxRows`. */
export function* methodRows(method: Method, towerBells: number, maxRows = Infinity): Generator<Row> {
  const bells = ringingBells(method, towerBells);
  const lead = leadOf(method);
  let row: Row = rounds(method.stage);
  for (let n = 0; n < maxRows; n++) {
    const change = lead[n % lead.length];
    row = applyChange(row, change);
    yield withCover(row, bells);
  }
}
