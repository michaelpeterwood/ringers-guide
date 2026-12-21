// Ringing engine for the notebook build: rows from place notation, strike times, and a synthesised bell.

export interface Method { name: string; bells: number; pn: string[]; /** true when the last bell only covers */ cover?: boolean; }

// Plain Bob Minor: x16x16x16x16x16, with 12 at the lead end.
export const PLAIN_BOB_MINOR: Method = {
  name: 'Plain Bob Minor',
  bells: 6,
  pn: ['x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '12'],
};

// Plain Hunt on six: x16 over and over, round again after 12 changes.
export const PLAIN_HUNT_MINOR: Method = { name: 'Plain Hunt', bells: 6, pn: ['x', '16'] };

/** How ringers write the bells and places in a row: 1 to 9, then 0 for ten, E for eleven, T for twelve. */
export const PLACES = '1234567890ET';
export const bellMark = (bell: number) => PLACES[bell - 1] ?? String(bell);
/** Plain hunt on any number of bells: every bell hunts out to the back and home again. */
export const plainHunt = (bells: number): Method => ({ name: 'Plain Hunt', bells, pn: bells % 2 === 0 ? ['x', `1${PLACES[bells - 1]}`] : [PLACES[bells - 1], '1'] });
/** An odd-bell method rung with the tenor covering: one more bell, which strikes last in every row. */
export const withCover = (m: Method): Method => ({ name: m.name, bells: m.bells + 1, pn: m.pn.map((t) => t + PLACES[m.bells]), cover: true });

export const rounds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Apply one change of place notation ("x" or the places made, e.g. "16") to a row. */
export function nextRow(prev: number[], notation: string): number[] {
  const next = prev.slice();
  const stay = notation === 'x' ? [] : notation.split('').map((c) => PLACES.indexOf(c.toUpperCase()));
  for (let i = 0; i < prev.length; i++) {
    if (stay.includes(i)) continue;
    if (i + 1 < prev.length && !stay.includes(i + 1)) { next[i] = prev[i + 1]; next[i + 1] = prev[i]; i++; }
  }
  return next;
}

/** The plain course: rows[0] is rounds, and the last row is rounds again. */
export function plainCourse(m: Method): number[][] {
  const rows = [rounds(m.bells)];
  const start = rows[0].join('');
  for (let guard = 0; guard < 10000; guard++) {
    rows.push(nextRow(rows[rows.length - 1], m.pn[(rows.length - 1) % m.pn.length]));
    if (rows[rows.length - 1].join('') === start && (rows.length - 1) % m.pn.length === 0) break;
  }
  return rows;
}

export interface Strike { t: number; bell: number; row: number; pos: number; hand: boolean; }

/** Strike times in seconds. Row 0 is a handstroke; every later handstroke row opens with one beat's gap. */
export function strikeTimes(rows: number[][], beat: number): Strike[] {
  const out: Strike[] = [];
  let t = 0;
  rows.forEach((row, r) => {
    const hand = r % 2 === 0;
    if (hand && r > 0) t += beat;
    row.forEach((bell, pos) => { out.push({ t, bell, row: r, pos, hand }); t += beat; });
  });
  return out;
}

/** Bells tuned to the top notes of a major scale above the tenor (an assumption until real tunings are known). */
export function nominalHz(bell: number, bells: number, tenorHz: number): number {
  const major = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
  return tenorHz * 2 ** (major[bells - bell] / 12);
}

/**
 * A tower's ring, worked out only from what is recorded of its tenor: its note and its weight.
 * Still a sound made in code, not the tower's own bells.
 */
export type Ring = { bells: number; tenorHz: number; hum: number };
const NOTES: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
/** The tenor's strike note as a pitch. Placed in the octave above the C over middle C, which suits light rings (an assumption). */
export function noteHz(note: string): number {
  const n = NOTES[note];
  if (n === undefined) throw new Error(`Unknown note ${note}`);
  return 440 * 2 ** ((n - 9) / 12 + 1);
}
/** A bell weight written the traditional way, "cwt-qr-lb", in hundredweight. */
export function hundredweight(weight: string): number {
  const [cwt, qr = 0, lb = 0] = weight.split('-').map(Number);
  return cwt + qr / 4 + lb / 112;
}
/** How long the ring hums on, set from the tenor's weight: 1 for an 8 cwt tenor, longer for heavier, within sensible limits. */
export function ringFor(bells: number, tenorNote: string, tenorWeight: string): Ring {
  const hum = Math.min(1.6, Math.max(0.7, (hundredweight(tenorWeight) / 8) ** (1 / 3)));
  return { bells, tenorHz: noteHz(tenorNote), hum: Math.round(hum * 100) / 100 };
}

const PARTIALS: [number, number, number][] = [
  [0.25, 0.22, 3.2], // hum
  [0.5, 0.42, 2.2],  // prime
  [0.6, 0.3, 1.5],   // tierce
  [0.75, 0.14, 1.0], // quint
  [1, 0.5, 1.3],     // nominal
  [1.5, 0.14, 0.6],  // superquint
  [2, 0.1, 0.4],     // octave nominal
];
// Each bell is rendered once into a sound buffer, then every strike is one cheap buffer play (light on an old iPad).
const rendered = new WeakMap<BaseAudioContext, Map<string, AudioBuffer | 'pending'>>();
// Every live sound goes through one limiter, so six bells sounding together never clip the output.
const buses = new WeakMap<BaseAudioContext, AudioNode>();
function bus(ctx: BaseAudioContext): AudioNode {
  if (typeof ctx.createDynamicsCompressor !== 'function' || (typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext)) return ctx.destination;
  let b = buses.get(ctx);
  if (!b) {
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = -8; c.knee.value = 6; c.ratio.value = 16; c.attack.value = 0.002; c.release.value = 0.12;
    c.connect(ctx.destination);
    buses.set(ctx, b = c);
  }
  return b;
}

/** Rows of rounds rung before the method starts and after it ends. Five after, so the last row is a handstroke: the one the bell is set on. */
export const LEAD_IN = 6, LEAD_OUT = 5;
/** The whole piece as rung: rounds, the body, rounds again. Row 0 is a handstroke, so the last row is too. */
export function ringRows(bells: number, body: number[][]): number[][] {
  const r = () => Array.from({ length: bells }, (_, i) => i + 1);
  return [...Array.from({ length: LEAD_IN }, r), ...body, ...Array.from({ length: LEAD_OUT }, r)];
}
/** Rounds only, for the first lesson: seven whole pulls. */
export const LESSON_ROWS = 14;
/** The row the bells stand on when "Stand" is asked for: the next handstroke (even row) that has not begun, at least two rows on. */
export function standRow(row: number, ahead: number): number {
  let cut = Math.max(row + 2, ahead + 1);
  if (cut % 2) cut++;
  return cut;
}
/** Whether a missed pull breaks the stay. Never in practice; otherwise when setting the bell, or on a second miss within 12 rows. */
export function missBreaksStay(practice: boolean, setting: boolean, rowsSinceWarning: number): boolean {
  return !practice && (setting || rowsSinceWarning <= 12);
}

function renderBell(ctx: AudioContext, nominal: number, hum: number): void {
  if (typeof OfflineAudioContext === 'undefined') return;
  const map = rendered.get(ctx) ?? new Map();
  rendered.set(ctx, map);
  const key = `${nominal}/${hum}`;
  if (map.has(key)) return;
  map.set(key, 'pending');
  const off = new OfflineAudioContext(1, Math.ceil(ctx.sampleRate * (3.2 * hum + 0.1)), ctx.sampleRate);
  synthBell(off, nominal, 0, 1, hum);
  off.startRendering().then((buf) => map.set(key, buf), () => map.delete(key));
}
function synthBell(ctx: BaseAudioContext, nominal: number, when: number, volume: number, hum: number): void {
  const out = ctx.createGain();
  out.gain.value = volume;
  out.connect(bus(ctx));
  for (const [ratio, level, d] of PARTIALS) {
    const decay = d * hum;   // a heavier ring hums on for longer
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.value = nominal * ratio;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(level, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, when + decay);
    osc.connect(g); g.connect(out);
    osc.start(when); osc.stop(when + decay + 0.05);
  }
}

/** One synthesised bell strike from its main partials. A stand-in until real recordings exist. */
export function ringBell(ctx: AudioContext, nominal: number, when: number, volume = 0.5, hum = 1): void {
  const buf = rendered.get(ctx)?.get(`${nominal}/${hum}`);
  if (buf && buf !== 'pending') {
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buf; g.gain.value = volume;
    src.connect(g); g.connect(bus(ctx));
    src.start(when);
    return;
  }
  synthBell(ctx, nominal, when, volume, hum);   // first strike of each bell, while its buffer renders
  renderBell(ctx, nominal, hum);
}

/** The stay breaking: a sharp wooden crack and a heavy thud as the bell goes over the balance. Synthesised. */
export function stayCrack(ctx: AudioContext, when: number): void {
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.025));
  const noise = ctx.createBufferSource(); noise.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8;
  const ng = ctx.createGain(); ng.gain.value = 1.6;
  noise.connect(bp); bp.connect(ng); ng.connect(bus(ctx));
  noise.start(when);
  const thud = ctx.createOscillator(); const tg = ctx.createGain();
  thud.frequency.setValueAtTime(95, when + 0.03); thud.frequency.exponentialRampToValueAtTime(45, when + 0.5);
  tg.gain.setValueAtTime(0, when + 0.03); tg.gain.linearRampToValueAtTime(0.9, when + 0.04); tg.gain.exponentialRampToValueAtTime(0.001, when + 0.6);
  thud.connect(tg); tg.connect(bus(ctx)); thud.start(when + 0.03); thud.stop(when + 0.65);
}

/** Speak a call in a British voice. Prefers an English (UK) voice on the device; always sets en-GB so the accent never falls back to American. */
const GB_PREFERRED = ['Daniel', 'Serena', 'Kate', 'Arthur', 'Martha', 'Oliver', 'Google UK English Male', 'Google UK English Female'];
export function britishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const gb = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === 'en-gb');
  for (const name of GB_PREFERRED) { const v = gb.find((x) => x.name.includes(name)); if (v) return v; }
  return gb[0] ?? null;
}
// One English voice, chosen once and kept for every call so the accent never changes.
let chosen: SpeechSynthesisVoice | null = null;
const choose = () => { try { chosen ??= britishVoice(speechSynthesis.getVoices()); } catch { /* none */ } };
export function sayBritish(text: string): void {
  try {
    choose();
    if (!chosen) return;           // no English (UK) voice on this device: stay silent, the call is shown on screen
    const u = new SpeechSynthesisUtterance(text);
    u.voice = chosen;
    u.lang = chosen.lang;
    u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch { /* no speech on this device */ }
}
// Some browsers load their voice list late; ask early so it is ready by the first call.
try { choose(); speechSynthesis.addEventListener('voiceschanged', choose); } catch { /* none */ }

/** A dull slap of rope: the answer to a pull when no stroke of his is due, so a wrong tap is never silent. */
export function ropeSlap(ctx: AudioContext, when: number): void {
  const len = Math.floor(ctx.sampleRate * 0.12);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
  const src = ctx.createBufferSource(); src.buffer = buf;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
  const g = ctx.createGain(); g.gain.value = 0.9;
  src.connect(lp); lp.connect(g); g.connect(bus(ctx));
  src.start(when);
}

/**
 * How much work a bell does beyond plain hunting, counted from the rows themselves:
 * every blow where it does not move as a plain-hunting bell would (a dodge, or a place made inside the row).
 * A plain-hunting bell scores 0. Used to tell him how busy the chosen method is on the chosen bell.
 */
export function workCount(rows: number[][], bell: number): number {
  const n = rows[0].length;
  // A plain course comes round, so treat it as a loop: the last change leads into the first.
  const loop = rows.length > 1 && rows[0].join() === rows[rows.length - 1].join() ? rows.slice(0, -1) : rows;
  const L = loop.length;
  const x = loop.map((r) => r.indexOf(bell));
  const at = (t: number) => x[((t % L) + L) % L];
  let work = 0, inWork = false;
  for (let t = 0; t < L; t++) {
    const was = at(t - 1), now = at(t), next = at(t + 1);
    let off: boolean;
    if (now !== was) {
      const dir = Math.sign(now - was);
      const expect = now + dir < 0 || now + dir > n - 1 ? now : now + dir;   // lie at lead or behind before turning
      off = next !== expect;
    } else if (now === 0) off = next !== 1;
    else if (now === n - 1) off = next !== n - 2;
    else off = true;   // a place made inside the row
    // A run of blows off the plain-hunting path (a dodge, a place) counts as one piece of work.
    if (off && !inWork) work++;
    inWork = off;
  }
  return work;
}

export type Effort = { level: 0 | 1 | 2 | 3; words: string };
/**
 * How much the method asks of this bell, in the order ringers learn them. Counting blows or dodges
 * from the rows ranked methods wrongly (Double Oxford above Cambridge), so this uses the method's
 * Central Council class, which is in its name, and whether the bell is the treble.
 * In a plain course every working bell does the same work, so only the treble differs.
 */
export function effortFor(m: Method, bell: number): Effort {
  const name = m.name;
  const course = plainCourse(m);
  if (course.every((r) => r.indexOf(bell) === m.bells - 1)) return { level: 0, words: 'Covering: last in every row' };
  if (workCount(course, bell) === 0) return { level: 0, words: 'Plain hunting' };
  const trebleDodging = /Treble Bob|Surprise|Delight|Treble Place/.test(name);
  if (bell === 1 && trebleDodging) return { level: 1, words: 'Treble bobbing' };
  if (/Surprise/.test(name)) return { level: 3, words: 'Surprise work' };
  if (trebleDodging) return { level: 2, words: 'Treble Bob work' };
  return { level: 1, words: 'Plain method work' };
}
