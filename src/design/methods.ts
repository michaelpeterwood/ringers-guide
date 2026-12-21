// Six-bell methods for Horton, with place notation exactly as the Central Council method library gives it
// (taken from the library's data as packaged in cccbr_methods 1.1, November 2020). Rounds and Plain Hunt sit above these in every list.
import type { Method } from './ringing';

/** Expand Central Council place notation: "-" is a cross, "." separates changes, "a,b" means each part is a palindrome. */
export function expandNotation(pn: string): string[] {
  const tokens = (s: string) => s.replace(/x/gi, '-').match(/-|[0-9A-Z]+/gi) ?? [];
  const pal = (t: string[]) => [...t, ...t.slice(0, -1).reverse()];
  const parts = pn.split(',');
  return parts.length === 1 ? tokens(pn) : parts.flatMap((p) => pal(tokens(p))).map((t) => t);
}
const m = (name: string, pn: string): Method => ({ name, bells: 6, pn: expandNotation(pn).map((t) => (t === '-' ? 'x' : t)) });

// leadLength and leadHead are the library's own figures, kept so the tests can check our expansion against them.
export const MINOR: { method: Method; leadLength: number; leadHead: string }[] = [
  { method: m('Plain Bob Minor', '-16-16-16,12'), leadLength: 12, leadHead: '135264' },
  { method: m('Little Bob Minor', '-16-14,12'), leadLength: 8, leadHead: '164523' },
  { method: m("St Clement's College Bob Minor", '-16-36-36,12'), leadLength: 12, leadHead: '142635' },
  { method: m('Double Oxford Bob Minor', '-14-36-56,12'), leadLength: 12, leadHead: '142635' },
  { method: m('Kent Treble Bob Minor', '34-34.16-12-16-12-16,16'), leadLength: 24, leadHead: '142635' },
  { method: m('Oxford Treble Bob Minor', '-34-16-12-16-12-16,16'), leadLength: 24, leadHead: '142635' },
  { method: m('Cambridge Surprise Minor', '-36-14-12-36-14-56,12'), leadLength: 24, leadHead: '156342' },
  { method: m('Norwich Surprise Minor', '-34-14-12-36-34-16,16'), leadLength: 24, leadHead: '142635' },
];
