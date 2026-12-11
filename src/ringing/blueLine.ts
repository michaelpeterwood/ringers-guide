/**
 * The blue line (E-08): the path one bell takes through the rows, as data.
 *
 * Screens draw it however the design says; this module only says where each
 * point is. The line moves only as the rows dictate: one point per row, and
 * between rows it moves at most one place.
 *
 * Coordinates are in abstract units: x is the place (1 = lead, on the left),
 * y is the row number (0 = first row, at the top). A screen scales them.
 */

import type { Row } from './placeNotation';

export interface LinePoint {
  row: number;
  place: number;
}

/** The place of `bell` in every row. */
export function bellPath(rows: readonly Row[], bell: number): LinePoint[] {
  return rows.map((row, i) => {
    const at = row.indexOf(bell);
    if (at < 0) throw new RangeError(`Bell ${bell} is not in row ${i}`);
    return { row: i, place: at + 1 };
  });
}

export interface Segment {
  from: LinePoint;
  to: LinePoint;
  /** -1 moving towards lead, 0 making a place, +1 moving towards the back. */
  step: -1 | 0 | 1;
}

/** The line as straight segments between consecutive rows. */
export function lineSegments(path: readonly LinePoint[]): Segment[] {
  const segments: Segment[] = [];
  for (let i = 1; i < path.length; i++) {
    const d = path[i].place - path[i - 1].place;
    if (Math.abs(d) > 1) {
      throw new RangeError(`The line jumps ${Math.abs(d)} places between rows ${i - 1} and ${i}`);
    }
    segments.push({ from: path[i - 1], to: path[i], step: d as -1 | 0 | 1 });
  }
  return segments;
}

/**
 * Where the bell makes places (stays still for a row): the rows where it
 * stays, with the place. Screens may mark these; ringers learn them by name.
 */
export function placesMade(path: readonly LinePoint[]): LinePoint[] {
  const made: LinePoint[] = [];
  for (let i = 1; i < path.length; i++) {
    if (path[i].place === path[i - 1].place) made.push(path[i]);
  }
  return made;
}

/** A point on screen, after scaling. */
export interface ScreenPoint {
  x: number;
  y: number;
}

export interface LineScale {
  /** Distance between places, left to right. */
  placeWidth: number;
  /** Distance between rows, top to bottom. */
  rowHeight: number;
  /** Where place 1 of row 0 sits. */
  originX?: number;
  originY?: number;
}

/** Points ready to draw: the centre of each place in each row. */
export function linePoints(path: readonly LinePoint[], scale: LineScale): ScreenPoint[] {
  const ox = scale.originX ?? 0;
  const oy = scale.originY ?? 0;
  return path.map((p) => ({ x: ox + (p.place - 1) * scale.placeWidth, y: oy + p.row * scale.rowHeight }));
}

/**
 * Read drawn points back into places and compare with the rows. Returns every
 * difference it finds; an empty list means the drawing matches the method.
 * This is the automated comparison the plan asks for.
 */
export function compareDrawnLine(
  rows: readonly Row[],
  bell: number,
  drawn: readonly ScreenPoint[],
  scale: LineScale,
): string[] {
  const problems: string[] = [];
  const ox = scale.originX ?? 0;
  const oy = scale.originY ?? 0;
  if (drawn.length !== rows.length) {
    problems.push(`Bell ${bell}: ${drawn.length} points drawn for ${rows.length} rows`);
  }
  const n = Math.min(drawn.length, rows.length);
  for (let i = 0; i < n; i++) {
    const place = (drawn[i].x - ox) / scale.placeWidth + 1;
    const row = (drawn[i].y - oy) / scale.rowHeight;
    const want = rows[i].indexOf(bell) + 1;
    if (Math.abs(row - i) > 1e-6) problems.push(`Bell ${bell}: point ${i} is drawn at row ${row}`);
    if (Math.abs(place - want) > 1e-6) problems.push(`Bell ${bell}: row ${i} drawn in place ${place}, should be ${want}`);
  }
  return problems;
}

/** Compare the line for every bell at once. */
export function compareAllLines(
  rows: readonly Row[],
  draw: (bell: number) => readonly ScreenPoint[],
  scale: LineScale,
): string[] {
  if (!rows.length) return [];
  return rows[0].flatMap((bell) => compareDrawnLine(rows, bell, draw(bell), scale));
}
