// The shared components from the build specification (D-12). Every screen is built from these.
import type { ComponentChildren } from 'preact';

type Tap = () => void;

const Arrow = () => (
  <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 11h13M12 5l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>
);
const Play = () => (
  <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9.5-5.5z" fill="currentColor" /></svg>
);
const Tick = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5l3.5 3.5L14 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>
);
const House = () => (
  <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M3 10.5L11 3l8 7.5M5.5 9v9.5h11V9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
);
export const Chevron = () => (
  <svg class="chev" viewBox="0 0 10 18" aria-hidden="true"><path d="M2 2l6 7-6 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
);

/** Top-left pill. `home` shows the house; any other pill names where it goes. */
export function Pill({ label, home, onTap }: { label: string; home?: boolean; onTap?: Tap }) {
  return (
    <button type="button" class="ctl pill" data-tap="control" onClick={onTap}>
      {home && <House />}
      {label}
    </button>
  );
}

/** The one main action on a screen. Red means ringing. `waiting` cannot act yet; `stop` is the ringing Stop. */
export function MainButton({ label, waiting, stop, onTap }: { label: string; waiting?: boolean; stop?: boolean; onTap?: Tap }) {
  return (
    <button type="button" class={`ctl main${stop ? ' stop' : ''}`} data-tap="main" data-job="ringing" aria-disabled={waiting ? 'true' : undefined} onClick={waiting ? undefined : onTap}>
      {stop && <span class="sq" />}
      <span>{label}</span>
      {!waiting && !stop && <span class="disc"><Arrow /></span>}
    </button>
  );
}

/** Blue means sound. Reads "Stop" with a square while playing. */
export function SoundButton({ label, playing, onTap }: { label: string; playing?: boolean; onTap?: Tap }) {
  return (
    <button type="button" class="ctl snd" data-tap="control" data-job="sound" aria-pressed={playing ? 'true' : 'false'} onClick={onTap}>
      <span class="disc">{playing ? <span class="sq" /> : <Play />}</span>
      <span>{playing ? 'Stop' : label}</span>
    </button>
  );
}

export function WhiteButton({ label, selected, onTap, children }: { label: string; selected?: boolean; onTap?: Tap; children?: ComponentChildren }) {
  return (
    <button type="button" class="ctl white" data-tap="control" aria-pressed={selected === undefined ? undefined : selected ? 'true' : 'false'} onClick={onTap}>
      {children}
      {label}
    </button>
  );
}

/** Gold means his: "Save to my book". */
export function SaveButton({ label, waiting, onTap }: { label: string; waiting?: boolean; onTap?: Tap }) {
  return (
    <button type="button" class="ctl save" data-tap="main" data-job="his" aria-disabled={waiting ? 'true' : undefined} onClick={waiting ? undefined : onTap}>
      {label}
    </button>
  );
}

/** Gold seal with a tick. Always used beside words. */
export function Seal() {
  return <span class="seal" aria-hidden="true"><Tick /></span>;
}

/** A list row. `his` adds the gold treatment and must come with `detail` words that say why. */
export function Row({ title, detail, his, current, onTap }: { title: string; detail?: string; his?: boolean; current?: boolean; onTap?: Tap }) {
  return (
    <button type="button" class={`row${his ? ' his' : ''}`} data-tap="row" data-job={his ? 'his' : undefined} aria-current={current ? 'true' : undefined} onClick={onTap}>
      {his && <Seal />}
      <span class="mn">
        <b>{title}</b>
        {detail && <small>{detail}</small>}
      </span>
      <Chevron />
    </button>
  );
}

export function Chip({ label, selected, round, onTap }: { label: string; selected?: boolean; round?: boolean; onTap?: Tap }) {
  return (
    <button type="button" class={`ctl chip${round ? ' round' : ''}`} data-tap="control" aria-pressed={selected ? 'true' : 'false'} onClick={onTap}>
      {label}
    </button>
  );
}

/** Two or three choices in one track; the chosen one is black. */
export function Switch<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange?: (v: T) => void }) {
  return (
    <div class="switch" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" class="ctl half" data-tap="control" aria-pressed={o === value ? 'true' : 'false'} onClick={() => onChange?.(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function GlassPanel({ children }: { children: ComponentChildren }) {
  return <div class="glass">{children}</div>;
}

/** Stays until the next tap elsewhere. Nothing times out. */
export function UndoMessage({ text, action, onAction, onUndo }: { text: string; action?: string; onAction?: Tap; onUndo?: Tap }) {
  return (
    <div class="undo" role="status">
      <span>{text}</span>
      <span class="acts">
        {action && <button type="button" class="ctl" data-tap="small" onClick={onAction}>{action}</button>}
        <button type="button" class="ctl" data-tap="small" onClick={onUndo}>Undo</button>
      </span>
    </div>
  );
}

/** Screen shell. Home sits top left on every screen but Home; the second pill names where it goes. */
export function Screen({ back, onHome, onBack, home, children }: { back?: string; onHome?: Tap; onBack?: Tap; home?: boolean; children: ComponentChildren }) {
  return (
    <div class="screen" data-screen>
      {!home && (
        <nav class="topbar" aria-label="Where you are">
          <Pill label="Home" home onTap={onHome} />
          {back && <Pill label={back} onTap={onBack} />}
        </nav>
      )}
      {children}
    </div>
  );
}

const ROPE = '#f3e6c8';
const EDGE = '#2a1a0c';

/** Shared SVG definitions for the sally. Render once per page. */
export function RopeDefs() {
  return (
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <defs>
        <filter id="wool" x="-20%" y="-5%" width="140%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id="sal" width="10" height="24" patternUnits="userSpaceOnUse">
          <rect width="10" height="8" fill="#a3262e" />
          <rect y="8" width="10" height="4" fill="#efe7d6" />
          <rect y="12" width="10" height="8" fill="#2a4778" />
          <rect y="20" width="10" height="4" fill="#efe7d6" />
        </pattern>
      </defs>
    </svg>
  );
}

function Two({ d }: { d: string }) {
  return (
    <>
      <path d={d} stroke={EDGE} stroke-width="9.5" fill="none" />
      <path d={d} stroke={ROPE} stroke-width="6" fill="none" />
    </>
  );
}

/**
 * One rope: ceiling hole, rope, woolly sally, long closed doubled tail.
 * `pull` is 0 (sally at rest height) to 1 (sally pulled down to the waist); negative lifts it above head height.
 * The whole strip is the tap target. `back` draws the smaller set-back rope.
 */
export function Rope({ number, label, his, follow, back, pull = 0, height = 420, onTap }: { number: string; label: string; his?: boolean; follow?: boolean; back?: boolean; pull?: number; height?: number; onTap?: Tap }) {
  const sw = back ? 22 : 32;
  const sh = back ? 90 : 112;
  const w = 60;
  const x = w / 2;
  const rest = height * 0.3;
  const sy = Math.max(-sh, rest + pull * height * 0.22);
  const tail = sy + sh;
  const a = tail + 30;
  const b = Math.min(height - 4, tail + 78);
  const r = 6.5;
  const loop = `M${x - r} ${a + r}a${r} ${r} 0 0 1 ${2 * r} 0V${b - r}a${r} ${r} 0 0 1 ${-2 * r} 0Z`;
  return (
    <button type="button" class={`rope-strip${his ? ' his' : ''}${follow ? ' follow' : ''}`} data-tap="rope" data-job={his ? 'his' : undefined} aria-label={label} aria-pressed={his ? 'true' : 'false'} onClick={onTap}>
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden="true">
        <ellipse cx={x} cy="5" rx="9" ry="5" fill="#1a1109" />
        <Two d={`M${x} 4V${sy + 4}`} />
        <Two d={`M${x} ${tail - 4}V${a}`} />
        <Two d={loop} />
        <rect x={x - sw / 2} y={sy} width={sw} height={sh} rx={sw / 2} fill="url(#sal)" stroke={EDGE} stroke-width="2" filter="url(#wool)" />
      </svg>
      <span class="rope-num">{number}</span>
      {follow && <span class="rope-follow">Follow</span>}
    </button>
  );
}
