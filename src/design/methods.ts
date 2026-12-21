// Methods for every number of bells, with place notation exactly as the Central Council method library gives it
// (taken from the library's data as packaged in cccbr_methods 1.1, November 2020). Nothing here is written from memory.
// Rounds and Plain Hunt sit above these in every list.
import { PLACES, nextRow, rounds, withCover, type Method } from './ringing';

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

// ---- Bobs and singles -------------------------------------------------------------------------------------------
// The call rules are the standard ones used by the Composition Library (complib.org), as set out in the published
// ringing-lib-ts package (data/standard-methods): a bob is "14" and a single "1234" in place of the lead-end change;
// Plain Bob Doubles rings its single as "123"; Grandsire's bob is "3.1" and its single "3.123" in place of the last
// two changes of the lead. A call that would leave every bell where it is (so a row would repeat) is not offered.
export type CallName = 'Bob' | 'Single';
export type Touch = { rows: number[][]; calls: { at: number; name: CallName }[]; leads: number };

/** Complete a short notation for the stage: bells above the last place made must pair off, or the top place is made too. */
function complete(pn: string, m: Method): string {
  const stage = m.bells - (m.cover ? 1 : 0), top = PLACES.indexOf(pn[pn.length - 1]) + 1;
  const full = (stage - top) % 2 === 1 ? pn + PLACES[stage - 1] : pn;
  return m.cover ? full + PLACES[stage] : full;
}
/** The changes that replace the end of a lead at a bob and at a single, where the method has them. */
export function callsFor(m: Method): Partial<Record<CallName, string[]>> {
  const stage = m.bells - (m.cover ? 1 : 0), name = m.name.toLowerCase();
  const raw: Record<CallName, string[]> = name.startsWith('grandsire') ? { Bob: ['3', '1'], Single: ['3', '123'] }
    : { Bob: ['14'], Single: [name.startsWith('plain bob') && stage === 5 ? '123' : '1234'] };
  const out: Partial<Record<CallName, string[]>> = {};
  const start = rounds(m.bells);
  for (const k of ['Bob', 'Single'] as CallName[]) {
    const pn = raw[k].map((t) => complete(t, m)), plain = m.pn.slice(-pn.length);
    const moves = pn.every((t) => nextRow(start, t).join() !== start.join());
    if (moves && pn.join('.') !== plain.join('.')) out[k] = pn;
  }
  return out;
}

const touchCache = new Map<string, Touch | null>();
/**
 * A short true touch that comes round at a lead end: the shortest there is with at least one bob (level 1), or with
 * at least one bob and one single (level 2). It is found by search and checked for truth, never written from memory.
 */
export function touchFor(m: Method, level: 1 | 2): Touch | null {
  const key = `${m.name}/${m.bells}/${level}`;
  if (touchCache.has(key)) return touchCache.get(key)!;
  const calls = callsFor(m), L = m.pn.length, home = rounds(m.bells).join('');
  const kinds: (CallName | '')[] = level === 1 ? ['', 'Bob'] : ['', 'Bob', 'Single'];
  let found: Touch | null = null, budget = 12000;
  if (calls.Bob && (level === 1 || calls.Single)) {
    const lead = (from: number[], kind: CallName | '') => {
      const sub = kind ? calls[kind]! : [], out: number[][] = [];
      let r = from;
      for (let i = 0; i < L; i++) { r = nextRow(r, i >= L - sub.length ? sub[i - (L - sub.length)] : m.pn[i]); out.push(r); }
      return out;
    };
    const seen = new Set<string>([home]), rows: number[][] = [rounds(m.bells)], called: Touch['calls'] = [];
    const go = (left: number): boolean => {
      if (budget-- < 0) return false;
      const head = rows[rows.length - 1], base = rows.length - 1;
      for (const kind of kinds) {
        const next = lead(head, kind), last = next[L - 1].join('');
        const body = next.slice(0, -1).map((r) => r.join(''));
        if (body.some((k) => seen.has(k)) || new Set(body).size < body.length) continue;
        const ends = last === home;
        if (!ends && (seen.has(last) || left === 1)) continue;
        if (kind) called.push({ at: base + L - calls[kind]!.length, name: kind });
        rows.push(...next);
        if (ends) {
          const ok = left === 1 && called.some((c) => c.name === 'Bob') && (level === 1 || called.some((c) => c.name === 'Single'));
          if (ok) return true;
        } else {
          body.forEach((k) => seen.add(k)); seen.add(last);
          if (go(left - 1)) return true;
          body.forEach((k) => seen.delete(k)); seen.delete(last);
        }
        rows.length = base + 1;
        if (kind) called.pop();
      }
      return false;
    };
    for (let n = 2; n <= 14 && !found && budget > 0; n++) if (go(n)) found = { rows: rows.slice(), calls: called.slice(), leads: n };
  }
  touchCache.set(key, found);
  return found;
}
