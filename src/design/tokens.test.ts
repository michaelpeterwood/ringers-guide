import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { colour, contrast, device, rules, textPairs, textSettings } from './tokens';


const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

describe('design tokens', () => {
  it('every allowed text pair reaches 7:1', () => {
    for (const [text, bg] of textPairs) {
      const ratio = Math.round(contrast(colour[text], colour[bg]) * 100) / 100;
      expect(ratio, `${text} on ${bg}`).toBeGreaterThanOrEqual(rules.minContrast);
    }
  });

  it('secondary text on the waiting colour fails, which is why waiting buttons use ink', () => {
    expect(contrast(colour.ink2, colour.waiting)).toBeLessThan(rules.minContrast);
  });

  it('tokens.css carries the same colours as tokens.ts', () => {
    for (const [name, hex] of Object.entries(colour)) {
      expect(css, name).toContain(`--${kebab(name)}:${hex}`);
    }
  });

  it('tokens.css carries the same sizes as tokens.ts', () => {
    const [phone, pad] = css.split('@media');
    for (const [block, d] of [[phone, device.iphone], [pad, device.ipad]] as const) {
      expect(block).toContain(`--fs-title:${d.title}px`);
      expect(block).toContain(`--fs-title-large:${d.titleLarge}px`);
      expect(block).toContain(`--fs-body:${d.body}px`);
      expect(block).toContain(`--fs-second:${d.second}px`);
      expect(block).toContain(`--h-main:${d.main}px`);
      expect(block).toContain(`--h-control:${d.control}px`);
      expect(block).toContain(`--h-row:${d.row}px`);
      expect(block).toContain(`--pill-left:${d.pillLeft}px`);
      expect(block).toContain(`--pill-top:${d.pillTop}px`);
    }
    expect(css).toContain(`--ts:${textSettings.large}`);
    expect(css).toContain(`--ts:${textSettings.larger}`);
  });

  it('no text size is under 18 points at the standard setting', () => {
    for (const d of Object.values(device)) {
      expect(Math.min(d.title, d.body, d.second)).toBeGreaterThanOrEqual(rules.minText);
    }
  });
});
