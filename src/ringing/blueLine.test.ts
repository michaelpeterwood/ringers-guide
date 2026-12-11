import { describe, expect, it } from 'vitest';
import { bellPath, compareAllLines, compareDrawnLine, lineSegments, linePoints, placesMade } from './blueLine';
import { parsePlaceNotation, plainCourse } from './placeNotation';

const course = (notation: string, stage: number) => plainCourse(parsePlaceNotation(notation, stage), stage).rows;

const SPECIMENS: [string, string, number][] = [
  ['Plain Bob Doubles', '5.1.5.1.5,125', 5],
  ['Plain Bob Minor', 'x16x16x16,12', 6],
  ['Cambridge Surprise Minor', 'x3x4x2x3x4x5,2', 6],
];

const scale = { placeWidth: 44, rowHeight: 30, originX: 22, originY: 15 };

describe('bellPath', () => {
  it('starts every bell in its own place in rounds', () => {
    const rows = course('x16x16x16,12', 6);
    for (let bell = 1; bell <= 6; bell++) expect(bellPath(rows, bell)[0]).toEqual({ row: 0, place: bell });
  });

  it('treble plain hunts in Plain Bob Minor', () => {
    const rows = course('x16x16x16,12', 6);
    const places = bellPath(rows, 1).slice(0, 13).map((p) => p.place);
    expect(places).toEqual([1, 2, 3, 4, 5, 6, 6, 5, 4, 3, 2, 1, 1]);
  });

  it('refuses a bell that is not ringing', () => {
    expect(() => bellPath(course('x16x16x16,12', 6), 7)).toThrow(RangeError);
  });
});

describe('lineSegments', () => {
  for (const [title, notation, stage] of SPECIMENS) {
    it(`never moves more than one place in ${title}`, () => {
      const rows = course(notation, stage);
      for (let bell = 1; bell <= stage; bell++) {
        for (const s of lineSegments(bellPath(rows, bell))) expect(Math.abs(s.step)).toBeLessThan(2);
      }
    });
  }

  it('refuses a jump', () => {
    expect(() => lineSegments([{ row: 0, place: 1 }, { row: 1, place: 3 }])).toThrow(RangeError);
  });
});

describe('placesMade', () => {
  it('finds the treble lying at lead and at the back in Plain Bob Minor', () => {
    const rows = course('x16x16x16,12', 6);
    const made = placesMade(bellPath(rows, 1).slice(0, 13));
    expect(made).toEqual([{ row: 6, place: 6 }, { row: 12, place: 1 }]);
  });
});

describe('compareDrawnLine', () => {
  for (const [title, notation, stage] of SPECIMENS) {
    it(`matches the generated rows for every bell in ${title}`, () => {
      const rows = course(notation, stage);
      const problems = compareAllLines(rows, (bell) => linePoints(bellPath(rows, bell), scale), scale);
      expect(problems).toEqual([]);
    });
  }

  it('spots a point drawn in the wrong place', () => {
    const rows = course('x16x16x16,12', 6);
    const drawn = linePoints(bellPath(rows, 2), scale);
    drawn[5] = { ...drawn[5], x: drawn[5].x + scale.placeWidth };
    const problems = compareDrawnLine(rows, 2, drawn, scale);
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain('row 5');
  });

  it('spots a missing row', () => {
    const rows = course('x16x16x16,12', 6);
    const drawn = linePoints(bellPath(rows, 3), scale).slice(1);
    expect(compareDrawnLine(rows, 3, drawn, scale).length).toBeGreaterThan(0);
  });
});
