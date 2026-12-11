import { describe, expect, it } from 'vitest';
import { type Method, builtInMethods } from './method';
import { isRounds, isValidChange } from './placeNotation';
import { strokeOf } from './rhythm';
import { LEAD_IN, plainCourseTouch } from './touch';

const bob: Method = { title: 'Plain Bob Minor', stage: 6, notation: 'x16x16x16,12', source: 'cccbr' };
const grandsire: Method = { title: 'Grandsire Doubles', stage: 5, notation: '3,1.5.1.5.1', source: 'cccbr' };

describe('the start and end of a touch', () => {
  const touch = plainCourseTouch(bob, 6);

  it('rings three whole pulls of rounds, then the method', () => {
    expect(touch.methodStartsAt).toBe(6);
    for (let r = 0; r < 6; r++) expect(isRounds(touch.rows[r])).toBe(true);
    expect(isRounds(touch.rows[6])).toBe(false);
    expect(strokeOf(touch.methodStartsAt)).toBe('hand');
  });

  it('calls "<method> starts next round" on the last handstroke of rounds', () => {
    expect(touch.calls[0]).toEqual({ row: 4, words: 'Plain Bob Minor starts next round' });
  });

  it('opens with Look to, Treble\'s going, She\'s gone', () => {
    expect(touch.leadIn).toEqual(LEAD_IN);
  });

  it('rings the 60-change plain course and comes into rounds', () => {
    expect(touch.roundsAt - touch.methodStartsAt + 1).toBe(60);
    expect(isRounds(touch.rows[touch.roundsAt])).toBe(true);
  });

  it('calls That\'s all, then Stand on a handstroke, ending on a backstroke', () => {
    const words = touch.calls.map((c) => c.words);
    expect(words).toEqual(['Plain Bob Minor starts next round', "That's all", 'Stand']);
    for (const call of touch.calls) expect(strokeOf(call.row)).toBe('hand');
    expect(strokeOf(touch.rows.length - 1)).toBe('back');
  });

  it('every row follows from the last by legal changes', () => {
    for (let i = 1; i < touch.rows.length; i++) expect(isValidChange(touch.rows[i - 1], touch.rows[i])).toBe(true);
  });
});

describe('touches on other methods', () => {
  it('rings Grandsire Doubles on six with the tenor covering', () => {
    const touch = plainCourseTouch(grandsire, 6);
    expect(touch.bells).toBe(6);
    expect(touch.rows.every((r) => r[5] === 6)).toBe(true);
    expect(touch.roundsAt - touch.methodStartsAt + 1).toBe(30);
  });

  it('rings Rounds with no start call', () => {
    const touch = plainCourseTouch(builtInMethods(6)[0], 6);
    expect(touch.calls.map((c) => c.words)).toEqual(['Stand']);
    expect(touch.rows.every(isRounds)).toBe(true);
  });
});
