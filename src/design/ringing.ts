// Ringing engine for the notebook build: rows from place notation, strike times, and a synthesised bell.

export interface Method { name: string; bells: number; pn: string[]; }

// Plain Bob Minor: x16x16x16x16x16, with 12 at the lead end.
export const PLAIN_BOB_MINOR: Method = {
  name: 'Plain Bob Minor',
  bells: 6,
  pn: ['x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '12'],
};

// Plain Hunt on six: x16 over and over, round again after 12 changes.
export const PLAIN_HUNT_MINOR: Method = { name: 'Plain Hunt', bells: 6, pn: ['x', '16'] };

export const rounds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Apply one change of place notation ("x" or the places made, e.g. "16") to a row. */
export function nextRow(prev: number[], notation: string): number[] {
  const next = prev.slice();
  const stay = notation === 'x' ? [] : notation.split('').map((c) => parseInt(c, 36) - 1);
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

/** One synthesised bell strike from its main partials. A stand-in until real recordings exist. */
export function ringBell(ctx: AudioContext, nominal: number, when: number, volume = 0.5): void {
  const partials: [number, number, number][] = [
    [0.25, 0.22, 3.2], // hum
    [0.5, 0.42, 2.2],  // prime
    [0.6, 0.3, 1.5],   // tierce
    [0.75, 0.14, 1.0], // quint
    [1, 0.5, 1.3],     // nominal
    [1.5, 0.14, 0.6],  // superquint
    [2, 0.1, 0.4],     // octave nominal
  ];
  const out = ctx.createGain();
  out.gain.value = volume;
  out.connect(ctx.destination);
  for (const [ratio, level, decay] of partials) {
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

/** The stay breaking: a sharp wooden crack and a heavy thud as the bell goes over the balance. Synthesised. */
export function stayCrack(ctx: AudioContext, when: number): void {
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.025));
  const noise = ctx.createBufferSource(); noise.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8;
  const ng = ctx.createGain(); ng.gain.value = 1.6;
  noise.connect(bp); bp.connect(ng); ng.connect(ctx.destination);
  noise.start(when);
  const thud = ctx.createOscillator(); const tg = ctx.createGain();
  thud.frequency.setValueAtTime(95, when + 0.03); thud.frequency.exponentialRampToValueAtTime(45, when + 0.5);
  tg.gain.setValueAtTime(0, when + 0.03); tg.gain.linearRampToValueAtTime(0.9, when + 0.04); tg.gain.exponentialRampToValueAtTime(0.001, when + 0.6);
  thud.connect(tg); tg.connect(ctx.destination); thud.start(when + 0.03); thud.stop(when + 0.65);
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
  src.connect(lp); lp.connect(g); g.connect(ctx.destination);
  src.start(when);
}

/**
 * How much work a bell does beyond plain hunting, counted from the rows themselves:
 * every blow where it does not move as a plain-hunting bell would (a dodge, or a place made inside the row).
 * A plain-hunting bell scores 0. Used to tell him how busy the chosen method is on the chosen bell.
 */
export function workCount(rows: number[][], bell: number): number {
  const n = rows[0].length;
  const x = rows.map((r) => r.indexOf(bell));
  let work = 0;
  for (let t = 1; t < x.length - 1; t++) {
    const was = x[t - 1], at = x[t], next = x[t + 1];
    let expect: number;
    if (at !== was) {
      const dir = Math.sign(at - was);
      expect = at + dir < 0 || at + dir > n - 1 ? at : at + dir;   // lie at lead or behind before turning
    } else if (at === 0) expect = 1;
    else if (at === n - 1) expect = n - 2;
    else continue;   // straight after an inside place there is no single plain-hunting move to compare with
    if (next !== expect) work++;
  }
  return work;
}

export type Effort = { level: 0 | 1 | 2 | 3; words: string };
/** Plain words for workCount over one plain course, scaled per 24 rows so short and long methods compare fairly. */
export function effortFor(course: number[][], bell: number): Effort {
  const per24 = (workCount(course, bell) * 24) / Math.max(1, course.length - 1);
  if (per24 === 0) return { level: 0, words: 'Plain hunting' };
  if (per24 <= 5) return { level: 1, words: 'A little work' };
  if (per24 <= 12) return { level: 2, words: 'Steady work' };
  return { level: 3, words: 'Busy' };
}
