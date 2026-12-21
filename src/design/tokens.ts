// Design tokens from the build specification (D-12). tokens.css mirrors these; tokens.test.ts keeps them in step.
export const colour = {
  paper: '#f7f5f1',
  card: '#ffffff',
  ink: '#1b1a17',
  ink2: '#4d4a43',
  line: '#e3ded4',
  controlLine: '#cfc6b5',
  go: '#9e1f2b',
  sound: '#2a4778',
  gold: '#c99a2e',
  goldWash: '#fbf1d6',
  goldLeaf: '#e2c37a',
  goldText: '#6b4c0f',
  selectedWash: '#eef2f8',
  sea: '#eaf0f1',
  board: '#151411',
  glass: '#fbfaf7',
  rope: '#f3e6c8',
  ropeEdge: '#2a1a0c',
  waiting: '#e7e2d8',
  track: '#e9e4da',
} as const;

export type ColourName = keyof typeof colour;

/** Every text-on-background pair the app may use. Each must reach 7:1. */
export const textPairs: Array<[text: ColourName, background: ColourName]> = [
  ['ink', 'paper'], ['ink', 'card'], ['ink2', 'paper'], ['ink2', 'card'],
  ['ink', 'goldWash'], ['ink2', 'goldWash'], ['goldText', 'goldWash'],
  ['ink', 'goldLeaf'], ['goldLeaf', 'board'],
  ['card', 'go'], ['card', 'sound'], ['card', 'ink'],
  ['ink', 'selectedWash'], ['ink2', 'selectedWash'],
  ['ink', 'sea'], ['ink2', 'sea'],
  ['ink', 'waiting'], ['ink', 'track'], ['ink', 'glass'], ['ink2', 'glass'],
];

/** Sizes in points (CSS px). */
export const device = {
  ipad: { width: 1180, height: 820, title: 36, titleLarge: 60, body: 22, second: 20, main: 72, control: 60, row: 64, margin: 32, pillLeft: 32, pillTop: 28 },
  iphone: { width: 393, height: 852, title: 28, titleLarge: 44, body: 21, second: 19, main: 66, control: 56, row: 56, margin: 16, pillLeft: 16, pillTop: 54 },
} as const;

export type DeviceName = keyof typeof device;

export const textSettings = { standard: 1, large: 1.15, larger: 1.3 } as const;
export type TextSetting = keyof typeof textSettings;

export const rules = { minText: 18, minTap: 44, clearAround: 12, minContrast: 7, maxSizesPerScreen: 3, maxFamilies: 2, ipadFrom: 700 } as const;

export const motion = { tapStartMs: 100, tapEndMs: 300, focusMs: 500 } as const;

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
