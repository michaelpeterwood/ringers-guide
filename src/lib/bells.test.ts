import { describe, expect, it } from 'vitest';
import { formatNote, formatWeight } from './bells';

describe('formatWeight', () => {
  it('writes Horton tenor as 8-0-23', () => expect(formatWeight(919)).toBe('8-0-23'));
  it('handles exact hundredweights', () => expect(formatWeight(112 * 12)).toBe('12-0-0'));
  it('carries quarters and pounds', () => expect(formatWeight(112 + 28 * 3 + 27)).toBe('1-3-27'));
  it('rejects nonsense', () => expect(() => formatWeight(-1)).toThrow());
});

describe('formatNote', () => {
  it('spells sharps and flats', () => {
    expect(formatNote('G#')).toBe('G sharp');
    expect(formatNote('Bb')).toBe('B flat');
    expect(formatNote('E')).toBe('E');
  });
  it('rejects nonsense', () => expect(() => formatNote('H')).toThrow());
});
