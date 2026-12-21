// Methods for every number of bells, with place notation exactly as the Central Council method library gives it
// (taken from the library's data as packaged in cccbr_methods 1.1, November 2020). Nothing here is written from memory.
// Rounds and Plain Hunt sit above these in every list.
import { withCover, type Method } from './ringing';

/** Expand Central Council place notation: "-" is a cross, "." separates changes, "a,b" means each part is a palindrome. */
export function expandNotation(pn: string): string[] {
  const tokens = (s: string) => s.replace(/x/gi, '-').match(/-|[0-9A-Z]+/gi) ?? [];
  const pal = (t: string[]) => [...t, ...t.slice(0, -1).reverse()];
  const parts = pn.split(',');
  return parts.length === 1 ? tokens(pn) : parts.flatMap((p) => pal(tokens(p))).map((t) => t);
}
export type Entry = { method: Method; leadLength: number; leadHead: string };
const e = (bells: number, name: string, pn: string, leadLength: number, leadHead: string): Entry =>
  ({ method: { name, bells, pn: expandNotation(pn).map((t) => (t === '-' ? 'x' : t)) }, leadLength, leadHead });

// leadLength and leadHead are the library's own figures, kept so the tests can check our expansion against them.
export const LIBRARY: Entry[] = [
  e(4, 'Plain Bob Minimus', '-14-14,12', 8, '1342'),
  e(5, 'Plain Bob Doubles', '5.1.5.1.5,125', 10, '13524'),
  e(5, 'Grandsire Doubles', '3,1.5.1.5.1', 10, '12534'),
  e(5, "St Simon's Bob Doubles", '5.1.5.3.5,125', 10, '14253'),
  e(5, 'Reverse Canterbury Pleasure Place Doubles', '345.1.5.1.5,125', 10, '14253'),
  e(6, 'Plain Bob Minor', '-16-16-16,12', 12, '135264'),
  e(6, 'Little Bob Minor', '-16-14,12', 8, '164523'),
  e(6, "St Clement's College Bob Minor", '-16-36-36,12', 12, '142635'),
  e(6, 'Double Oxford Bob Minor', '-14-36-56,12', 12, '142635'),
  e(6, 'Kent Treble Bob Minor', '34-34.16-12-16-12-16,16', 24, '142635'),
  e(6, 'Oxford Treble Bob Minor', '-34-16-12-16-12-16,16', 24, '142635'),
  e(6, 'Cambridge Surprise Minor', '-36-14-12-36-14-56,12', 24, '156342'),
  e(6, 'Norwich Surprise Minor', '-34-14-12-36-34-16,16', 24, '142635'),
  e(7, 'Plain Bob Triples', '7.1.7.1.7.1.7,127', 14, '1352746'),
  e(7, 'Grandsire Triples', '3,1.7.1.7.1.7.1', 14, '1253746'),
  e(8, 'Plain Bob Major', '-18-18-18-18,12', 16, '13527486'),
  e(8, 'Little Bob Major', '-18-14,12', 8, '16482735'),
  e(8, 'Double Norwich Court Bob Major', '-14-36-58-18,18', 16, '18674523'),
  e(8, 'Kent Treble Bob Major', '34-34.18-12-18-12-18-12-18,18', 32, '14263857'),
  e(8, 'Oxford Treble Bob Major', '-34-18-12-18-12-18-12-18,18', 32, '14263857'),
  e(8, 'Cambridge Surprise Major', '-38-14-1258-36-14-58-16-78,12', 32, '15738264'),
  e(8, 'Yorkshire Surprise Major', '-38-14-58-16-12-38-14-78,12', 32, '15738264'),
  e(8, 'Pudsey Surprise Major', '-58-16-12-38-14-58-16-78,12', 32, '15738264'),
  e(8, 'Superlative Surprise Major', '-36-14-58-36-14-58-36-78,12', 32, '15738264'),
  e(9, 'Plain Bob Caters', '9.1.9.1.9.1.9.1.9,129', 18, '135274968'),
  e(9, 'Grandsire Caters', '3,1.9.1.9.1.9.1.9.1', 18, '125374968'),
  e(10, 'Plain Bob Royal', '-10-10-10-10-10,12', 20, '1352749608'),
  e(10, 'Little Bob Royal', '-10-14,12', 8, '1648203957'),
  e(10, 'Kent Treble Bob Royal', '34-34.10-12-10-12-10-12-10-12-10,10', 40, '1426385079'),
  e(10, 'Cambridge Surprise Royal', '-30-14-1250-36-1470-58-16-70-18-90,12', 40, '1573920486'),
  e(10, 'Yorkshire Surprise Royal', '-30-14-50-16-1270-38-14-50-16-90,12', 40, '1573920486'),
  e(11, 'Plain Bob Cinques', 'E.1.E.1.E.1.E.1.E.1.E,12E', 22, '13527496E80'),
  e(11, 'Grandsire Cinques', '3,1.E.1.E.1.E.1.E.1.E.1', 22, '12537496E80'),
  e(12, 'Plain Bob Maximus', '-1T-1T-1T-1T-1T-1T,12', 24, '13527496E8T0'),
  e(12, 'Little Bob Maximus', '-1T-14,12', 8, '1648203T5E79'),
  e(12, 'Kent Treble Bob Maximus', '34-34.1T-12-1T-12-1T-12-1T-12-1T-12-1T,1T', 48, '142638507T9E'),
  e(12, 'Cambridge Surprise Maximus', '-3T-14-125T-36-147T-58-169T-70-18-9T-10-ET,12', 48, '157392E4T608'),
  e(12, 'Yorkshire Surprise Maximus', '-3T-14-5T-16-127T-38-149T-50-16-7T-18-ET,12', 48, '157392E4T608'),
];
export const MINOR = LIBRARY.filter((x) => x.method.bells === 6);

/** The methods a tower of this many bells can ring: those on all its bells first, then those on one fewer with the tenor covering. */
export function methodsFor(bells: number): Method[] {
  return [
    ...LIBRARY.filter((x) => x.method.bells === bells).map((x) => x.method),
    ...LIBRARY.filter((x) => x.method.bells === bells - 1).map((x) => withCover(x.method)),
  ];
}
