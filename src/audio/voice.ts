/**
 * Generic bell voices.
 *
 * Until a tower has its own recording, its bells are synthesised: a clearly
 * generic ring tuned to a major scale down to the tenor's note. This makes no
 * claim about how the real bells sound or what notes they are.
 *
 * A church bell's sound is a set of partials. Relative to the nominal (the note
 * a ringer names), the main ones sit at about: hum 1/4, prime 1/2, tierce 0.6
 * (a minor third above the prime), quint 3/4, nominal 1, superquint 3/2 and
 * octave nominal 2. Lower partials ring on longer.
 */

export interface Partial {
  name: string;
  /** Frequency as a multiple of the nominal. */
  ratio: number;
  amplitude: number;
  /** Seconds for the partial to fall to about a third (1/e) of its starting level. */
  decay: number;
}

export const PARTIALS: readonly Partial[] = [
  { name: 'hum', ratio: 0.25, amplitude: 0.5, decay: 3.5 },
  { name: 'prime', ratio: 0.5, amplitude: 0.45, decay: 2.4 },
  { name: 'tierce', ratio: 0.6, amplitude: 0.6, decay: 2.0 },
  { name: 'quint', ratio: 0.75, amplitude: 0.25, decay: 1.4 },
  { name: 'nominal', ratio: 1, amplitude: 1, decay: 1.2 },
  { name: 'superquint', ratio: 1.5, amplitude: 0.35, decay: 0.7 },
  { name: 'octave nominal', ratio: 2, amplitude: 0.2, decay: 0.5 },
];

/** Semitones above the key note for each step of a major scale, carried on past the octave. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export function majorScaleStep(step: number): number {
  return 12 * Math.floor(step / 7) + MAJOR[step % 7];
}

const NOTE_INDEX: Readonly<Record<string, number>> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

/** Frequency of a note in equal temperament, A4 = 440 Hz. */
export function noteFrequency(note: string, octave: number): number {
  const index = NOTE_INDEX[note];
  if (index === undefined) throw new RangeError(`Unknown note "${note}"`);
  const midi = 12 * (octave + 1) + index;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Nominal frequencies for a generic ring of `bells`, treble first, the tenor on
 * `tenorHz` and the rest going up a major scale from it.
 */
export function genericNominals(bells: number, tenorHz: number): number[] {
  return Array.from({ length: bells }, (_, i) => {
    const stepsAboveTenor = bells - 1 - i;
    return tenorHz * Math.pow(2, majorScaleStep(stepsAboveTenor) / 12);
  });
}

/**
 * Horton's tenor is in G sharp. The octave is our assumption for a bell of
 * about 8 cwt and has not been checked against the real bell.
 */
export const HORTON_TENOR_HZ = noteFrequency('G#', 5);

/** Synthesise one strike of a bell, as mono samples from -1 to 1. */
export function synthesiseBell(nominalHz: number, sampleRate: number, seconds = 3): Float32Array {
  const length = Math.round(seconds * sampleRate);
  const out = new Float32Array(length);
  // Smaller (higher) bells die away a little sooner.
  const decayScale = Math.min(1.4, Math.max(0.5, Math.sqrt(HORTON_TENOR_HZ / nominalHz)));
  const attack = 0.002 * sampleRate;
  for (const p of PARTIALS) {
    const f = nominalHz * p.ratio;
    if (f >= sampleRate / 2) continue;
    const w = (2 * Math.PI * f) / sampleRate;
    const k = 1 / (p.decay * decayScale * sampleRate);
    for (let n = 0; n < length; n++) {
      const env = Math.exp(-k * n) * (n < attack ? n / attack : 1);
      out[n] += p.amplitude * env * Math.sin(w * n);
    }
  }
  let peak = 0;
  for (let n = 0; n < length; n++) peak = Math.max(peak, Math.abs(out[n]));
  if (peak > 0) for (let n = 0; n < length; n++) out[n] *= 0.9 / peak;
  return out;
}
