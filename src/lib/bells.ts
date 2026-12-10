/** Pounds in a hundredweight and in a quarter, as ringers weigh bells. */
const LB_PER_CWT = 112;
const LB_PER_QR = 28;

/**
 * Formats a bell's weight in pounds the way Dove and every ringer write it:
 * hundredweight, quarters and pounds, e.g. 919 lb is "8-0-23" (ACC-13).
 */
export function formatWeight(lb: number): string {
  if (!Number.isInteger(lb) || lb < 0) throw new RangeError(`Bad weight: ${lb}`);
  const cwt = Math.floor(lb / LB_PER_CWT);
  const rest = lb - cwt * LB_PER_CWT;
  const qr = Math.floor(rest / LB_PER_QR);
  return `${cwt}-${qr}-${rest - qr * LB_PER_QR}`;
}

/** Spells a note name in words, e.g. "G#" is "G sharp" and "Bb" is "B flat". */
export function formatNote(note: string): string {
  const m = /^([A-G])([#b]?)$/.exec(note.trim());
  if (!m) throw new RangeError(`Bad note: ${note}`);
  return m[1] + (m[2] === '#' ? ' sharp' : m[2] === 'b' ? ' flat' : '');
}
