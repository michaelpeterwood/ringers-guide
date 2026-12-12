// Old notebook concept: Horton's page as a ringer's well-used notebook. Exploration only.
import '@fontsource/caveat/700.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { PLAIN_BOB_MINOR, nominalHz, plainCourse, ringBell, rounds, strikeTimes, type Strike } from './ringing';
import './notebook.css';

export const B = import.meta.env.BASE_URL + 'nb/';

// One rough-edge filter and one pencil hatch, shared by every sketched piece on the page.
export const Defs = () => (
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <filter id="nb-rough" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="5" />
      </filter>
      <filter id="nb-wobble"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="1" seed="3" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" /></filter>
      <filter id="nb-doodle" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="5" /></filter>
      <filter id="nb-fuzz" x="-30%" y="-10%" width="160%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="9" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="11" />
      </filter>
      <pattern id="nb-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <line x1="0" y1="0" x2="0" y2="5" stroke="#1d1916" stroke-width="3.9" />
      </pattern>
      <pattern id="nb-scribble" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        <rect width="7" height="7" fill="#262120" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="#151211" stroke-width="4" />
      </pattern>
      <clipPath id="nb-sally-clip"><rect x="13" y="24" width="54" height="142" rx="27" /></clipPath>
    </defs>
  </svg>
);

// Pencil doodle icons in the owner's hand. House = home tower. (A sally icon will mark other towers he rang at.)
const House = () => (
  <svg class="nb-mark-i" viewBox="0 0 96 84" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g stroke="#4a4541" filter="url(#nb-doodle)">
      {/* walls: one go round, corners overshoot, second pass doesn't quite match */}
      <path d="M17 40c-2 12 1 24-1 37 16 3 37-2 56 2 3-13-2-26 1-41" stroke-width="2.6" />
      <path d="M20 44c1 10-2 20 0 30M68 42c-2 12 2 22-1 33" stroke-width="1.3" />
      {/* roof: lopsided, lines run past the eaves */}
      <path d="M4 46C17 33 30 22 46 7c11 12 25 22 41 37" stroke-width="2.8" />
      <path d="M9 40c12-9 22-20 36-29M49 12c9 9 19 17 31 27" stroke-width="1.3" />
      <path d="M30 31l8-3-5 8 10-5-6 9 11-6-5 9 10-4" stroke-width="1.4" />
      {/* chimney, crooked, with a curl of smoke */}
      <path d="M61 21c1-6-1-11 1-17 3 0 6-1 9 1-1 8 1 15 0 23" stroke-width="2.2" />
      <path d="M66 1c-5-3 5-5 1-9" stroke-width="1.7" />
      {/* door scribbled in, window with a wonky cross */}
      <path d="M38 78c1-9-1-17 1-25 5-2 9-1 13 0 1 9-1 17 0 26" stroke-width="2.2" />
      <path d="M40 58l10 4-10 4 10 5-9 4" stroke-width="1.3" />
      <path d="M22 50c4-1 8-1 11 0 0 4 1 7 0 11-4 0-7 1-11 0 0-4-1-7 0-11zM27 49c0 4 1 8 0 12M21 56c4-1 8 0 13-1" stroke-width="1.7" />
      <path d="M57 51c3-1 6 0 9 0 0 3 1 7 0 10-3 0-6 1-9 0z" stroke-width="1.7" />
      {/* ground scribble */}
      <path d="M2 80c8-4 12 3 20-1s13 3 22 0 14 3 23-1 15 2 25-1" stroke-width="1.6" />
    </g>
  </svg>
);
export const Scribble = () => (
  <svg class="nb-ul" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5c30-4 58 3 92-1s70 2 104-1M10 8c40-3 90 1 170-3" fill="none" stroke="#1d1916" stroke-width="2" stroke-linecap="round" /></svg>
);

const Row = ({ img, w, label, to }: { img: string; w: number; label: string; to: string }) => (
  <button type="button" class="nb-row" data-tap="control" onClick={() => { location.hash = to; }}>
    <span class="nb-pic"><img src={B + img} alt="" style={`width:${w}%`} /></span>
    <span>{label}</span>
  </button>
);

export function Notebook() {
  document.documentElement.dataset.skin = 'notebook';
  const [pull, setPull] = useState(false);
  return (
    <div class="nb" style={`background-image:url(${B}paper.jpg)`}>
      <Defs />
      <section class="nb-left">
        <nav class="nb-nav">
          <button type="button" class="nb-link" data-tap="control"><span aria-hidden="true">←</span> <span class="nb-u">Staffordshire<Scribble /></span></button>
          <button type="button" class="nb-link" data-tap="control"><span class="nb-u">Contents<Scribble /></span></button>
        </nav>
        <h1 class="nb-title">
          <svg viewBox="0 0 430 134" role="img" aria-label="Horton">
            <text x="14" y="112" style="font-feature-settings:&quot;calt&quot; 0" fill="#1d1916">Horton</text>
          </svg>
        </h1>
        <p class="nb-ded">St Michael and All Angels</p>
        <dl class="nb-facts">
          <div><dt>Bells</dt><dd>6</dd></div>
          <div><dt>Tenor</dt><dd>8-0-23</dd></div>
          <div><dt>Note</dt><dd>G sharp</dd></div>
        </dl>
        <Row img="bell.png" w={74} label="Listen to the bells" to="#/notebook-listen" />
        <Row img="board.png" w={78} label="Read the record boards" to="#/notebook-boards" />
        <Row img="church.png" w={100} label="See the church" to="#/notebook-church" />
      </section>
      <section class="nb-right">
        <p class="nb-mark"><House /> Home tower</p>
        <figure class="nb-plate">
          <img src={B + 'room-6.jpg'} alt="The ringing chamber" />
          <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
        </figure>
        <button type="button" class={`nb-go${pull ? ' is-pull' : ''}`} onClick={() => { setPull(false); requestAnimationFrame(() => setPull(true)); setTimeout(() => { location.hash = '#/notebook-chamber'; }, 950); }} data-tap="control" aria-label="Look to. Enter the ringing chamber">
          <img class="nb-ink" src={B + 'shade.svg'} alt="" />
          <img class="nb-sally" src={B + 'sally.svg'} alt="" />
          <span class="nb-go-t">Look to</span>
        </button>
      </section>
    </div>
  );
}

// The ringing chamber in the notebook look: the painted room, six ropes to choose from, handwritten controls.
// Ropes hang in a ring seen from the door: 1 (treble) front right, going clockwise, 6 (tenor) front left.
const ROPES = [{n:1,x:20,top:4,s:1},{n:2,x:31.5,top:9,s:.74},{n:3,x:41,top:11,s:.66},{n:4,x:50.5,top:11,s:.66},{n:5,x:60,top:9,s:.74},{n:6,x:71,top:4,s:1}];
const q = (k: string, d: string) => new URLSearchParams(location.hash.split('?')[1] ?? '').get(k) ?? d;

// Three ways to dress the chamber's controls, chosen with ?ui=
//  a: oak boards hung in the room   b: the room as a plate on the notebook page, notes in the margins   c: bare writing on the painting
export function NotebookChamber() {
  document.documentElement.dataset.skin = 'notebook';
  const [mine, setMine] = useState(0);
  const ui = q('ui', 'h');
  const [ring, setRing] = useState<AudioContext | null>(null);
  if (ring) return <NotebookRinging rope={mine} ctx={ring} onStop={() => setRing(null)} />;
  return (
    <div class={`nb nc nc-ui-${ui} nc-num-${q('num', '2')} nc-col-${q('col', '3')}`} style={ui === 'b' ? `background-image:url(${B}paper.jpg)` : ''}>
      <Defs />
      <div class="nc-stage">
        <img class="nc-room" src={B + 'room-6.jpg'} alt="The ringing chamber at Horton" />
        {ROPES.map((r) => (
          <button type="button" class={`nc-rope${mine === r.n ? ' is-mine' : ''}`} style={`left:${r.x}%;top:${r.top}%;--s:${r.s}`} onClick={() => setMine(r.n)} data-tap="control" aria-pressed={mine === r.n} aria-label={`Rope ${r.n}${r.n === 1 ? ', the treble' : r.n === 6 ? ', the tenor' : ''}`}>
            <span class="nc-line" />
            <img class="nc-sally" src={B + 'sally-room.svg'} alt="" />
            <span class="nc-num">{r.n}</span>
          </button>
        ))}
        {ui === 'b' && <><i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" /></>}
      </div>
      <button type="button" class="nc-ctl nc-back" data-tap="control" onClick={() => { location.hash = '#/notebook'; }}><span aria-hidden="true">←</span> Horton</button>
      <p class="nc-ctl nc-prompt">{mine ? `You are on rope ${mine}` : 'Choose your rope'}</p>
      <button type="button" class="nc-ctl nc-method" data-tap="control"><small>Method</small> Plain Bob Minor</button>
      <button type="button" class={`nc-ctl nc-ring${mine ? '' : ' is-wait'}`} data-tap="control" aria-disabled={!mine} onClick={() => { if (mine) setRing(new AudioContext()); }}>Ring with the band <span aria-hidden="true">→</span></button>
    </div>
  );
}


const PLACE = ['Lead', '2nds place', '3rds place', '4ths place', '5ths place', '6ths place'];
const BEAT = 0.36;          // seconds between bells at normal speed
const SLOW_BEAT = 0.5;      // seconds between bells when he asks for slower ringing
const TENOR_HZ = 830.61;    // G sharp, Horton's tenor note
const LEAD_IN = 6, LEAD_OUT = 4;

interface Eng {
  rows: number[][]; course: number[][]; strikes: Strike[];
  started: boolean; t0: number; ctx: AudioContext | null;
  next: number; sched: number; row: number; cueRow: number;
  up: boolean[]; struck: number; call: string; fb: string; fbAt: number;
  auto: boolean; rung: Set<number>; done: boolean;
  beat: number; nowFor: number; // nowFor: the row he should pull for right now (the bell before him has just struck), else -1
}

export function NotebookRinging(props: { rope?: number; ctx?: AudioContext; onStop?: () => void }) {
  document.documentElement.dataset.skin = 'notebook';
  const m = PLAIN_BOB_MINOR;
  const mine = props.rope ?? +q('rope', '3');
  const [, redraw] = useState(0);
  const ref = useRef<Eng | null>(null);
  if (!ref.current) {
    const course = plainCourse(m);
    const rows = [...Array.from({ length: LEAD_IN - 1 }, () => rounds(m.bells)), ...course, ...Array.from({ length: LEAD_OUT }, () => rounds(m.bells))];
    ref.current = { rows, course, strikes: strikeTimes(rows, 1), started: false, t0: 0, ctx: props.ctx ?? null, next: 0, sched: 0, row: 0, cueRow: 0, up: Array(m.bells + 1).fill(false), struck: 0, call: '', fb: '', fbAt: 0, auto: q('auto', '0') === '1', rung: new Set(), done: false, beat: q('pace', '') === 'slow' ? SLOW_BEAT : BEAT, nowFor: -1 };
  }
  const e = ref.current;
  // Strike times are in beats; t0 is the clock time of beat 0, so a change of speed only moves t0.
  const clock = () => performance.now() / 1000;
  const now = () => (clock() - e.t0) / e.beat;           // in beats
  const setBeat = (beat: number) => { const b = e.started ? now() : 0; e.beat = beat; if (e.started) e.t0 = clock() - b * beat; redraw((n) => n + 1); };
  const say = (text: string) => { try { speechSynthesis.speak(new SpeechSynthesisUtterance(text)); } catch { /* no voice here */ } };
  const start = () => {
    if (e.started) return;
    e.ctx ??= new AudioContext();
    void e.ctx.resume();
    e.t0 = clock() + 2.2;
    e.started = true;
    redraw((n) => n + 1);
  };
  const firstMethodRow = LEAD_IN;                 // index of the first changed row
  const lastMethodRow = LEAD_IN - 1 + m.pn.length * ((e.course.length - 1) / m.pn.length);

  useEffect(() => {
    if (props.ctx) start();
    const id = setInterval(() => {
      if (!e.started || e.done) return;
      const t = now();
      let changed = false;
      // Look ahead 0.2 s and hand each strike to the audio clock, so drawing never moves the sound.
      while (e.sched < e.strikes.length && e.strikes[e.sched].t < t + 0.2 / e.beat) {
        const s = e.strikes[e.sched++];
        if ((s.bell !== mine || e.auto) && e.ctx) ringBell(e.ctx, nominalHz(s.bell, m.bells, TENOR_HZ), e.ctx.currentTime + Math.max(0, (s.t - t) * e.beat), 0.4);
      }
      while (e.next < e.strikes.length && e.strikes[e.next].t <= t) {
        const s = e.strikes[e.next++];
        e.up[s.bell] = s.hand; e.struck = s.bell; e.row = s.row;
        if (s.bell === mine) { e.cueRow = Math.min(s.row + 1, e.rows.length - 1); e.nowFor = -1; }
        const nx = e.strikes[e.next];
        if (nx && nx.bell === mine && s.bell !== mine) e.nowFor = nx.row;  // the bell before him has just struck
        if (s.pos === 0) {
          if (s.row === firstMethodRow - 1) { e.call = `${m.name} starts next round`; say(e.call); }
          else if (s.row === lastMethodRow + 1) { e.call = "That's all"; say(e.call); }
          else if (s.row === firstMethodRow || s.row === lastMethodRow + 3) e.call = '';
        }
        changed = true;
      }
      if (e.fb && t - e.fbAt > 2.5) { e.fb = ''; changed = true; }
      if (e.next >= e.strikes.length && t > e.strikes[e.strikes.length - 1].t + 3) { e.done = true; e.up.fill(false); changed = true; }
      if (changed) redraw((n) => n + 1);
    }, 20);
    return () => { clearInterval(id); void e.ctx?.close(); };
  }, []);

  const pull = () => {
    if (!e.started) { start(); return; }
    if (e.auto || e.done || !e.ctx) return;
    const t = now();
    let best: Strike | null = null;
    for (const s of e.strikes) {
      if (s.bell !== mine || e.rung.has(s.row)) continue;
      if (s.t > t + 1.5) break;
      if (Math.abs(s.t - t) <= 1.5 && (!best || Math.abs(s.t - t) < Math.abs(best.t - t))) best = s;
    }
    if (!best) return;
    e.rung.add(best.row);
    if (e.nowFor === best.row) e.nowFor = -1;
    ringBell(e.ctx, nominalHz(mine, m.bells, TENOR_HZ), e.ctx.currentTime, 0.5);
    const d = t - best.t;
    e.fb = d < -0.45 ? 'Early' : d > 0.45 ? 'Late' : 'Good';
    e.fbAt = t;
    redraw((n) => n + 1);
  };
  const stop = () => { if (props.onStop) props.onStop(); else location.hash = '#/notebook-chamber'; };

  // What to tell him: his place in the row he rings next, and the bell he rings after.
  const row = e.rows[e.cueRow];
  const pos = row.indexOf(mine);
  const follow = pos > 0 ? row[pos - 1] : e.cueRow > 0 ? e.rows[e.cueRow - 1][m.bells - 1] : 0;
  const inRounds = e.cueRow < firstMethodRow || e.cueRow > lastMethodRow;
  let cue = `${inRounds ? 'Rounds' : PLACE[pos]}. ${follow ? (pos === 0 ? `Lead after the ${follow}.` : `Follow the ${follow}.`) : 'You lead.'}`;
  if (!inRounds && pos === 0) cue = `Lead. After the ${follow}.`;
  if (!e.started) cue = 'Tap the gold band to begin.';
  else if (e.next === 0) cue = "Look to. Treble's going. She's gone.";
  if (e.done) cue = "That's all.";

  // The line board shows the lead being rung.
  const change = Math.max(0, Math.min(e.row - (firstMethodRow - 1), e.course.length - 1));
  // The line board shows the row he rings next, so the gold row always agrees with the words at the top.
  const next = Math.max(0, Math.min(e.cueRow - (firstMethodRow - 1), e.course.length - 1));
  const lead = Math.min(Math.floor(Math.max(0, next - 1) / m.pn.length), (e.course.length - 1) / m.pn.length - 1);
  const grid = e.course.slice(lead * m.pn.length, lead * m.pn.length + m.pn.length + 1);
  const at = next - lead * m.pn.length;
  const pullNow = e.started && !e.done && e.nowFor >= 0;
  const cw = 30, rh = 33;
  const path = (b: number) => grid.map((r, i) => `${r.indexOf(b) * cw + cw / 2},${i * rh + rh / 2}`).join(' ');

  return (
    <div class="nb nc nc-ui-h nc-col-3 nc-num-2 nr">
      <Defs />
      <div class="nc-stage">
        <img class="nc-room nr-soft" src={B + 'room-6.jpg'} alt="" />
        <div class="nr-wash" />
        {ROPES.map((r) => (
          <div class={`nc-rope${mine === r.n ? ' is-mine' : ''}${e.up[r.n] ? ' is-up' : ''}${e.struck === r.n && e.started && !e.done ? ' is-struck' : ''}`} style={`left:${r.x}%;top:${r.top}%;--s:${r.s}`}>
            {mine === r.n && <button type="button" class="nr-band" data-tap="control" aria-label="Pull your rope" onPointerDown={pull} />}
            <span class="nc-line" />
            <img class="nc-sally" src={B + 'sally-room.svg'} alt="" />
            <span class="nc-num">{r.n}</span>
            {follow === r.n && e.started && !e.done && <span class="nr-follow">Follow</span>}
            {mine === r.n && pullNow && !e.auto && <span class="nr-now" aria-hidden="true">Pull</span>}
            {mine === r.n && e.fb && !pullNow && <span class={`nr-fb is-${e.fb.toLowerCase()}`}>{e.fb}</span>}
          </div>
        ))}
      </div>
      <p class="nr-cue" aria-live="polite">{cue}</p>
      {e.call && <p class="nr-call">{e.call}</p>}
      <div class="nr-line" role="img" aria-label={`Your line in ${m.name}, rope ${mine}`}>
        <b>Your line</b>
        <div class="nr-grid" style={`width:${cw * 6}px;height:${rh * grid.length}px`}>
          <i style={`top:${at * rh}px;height:${rh}px`} />
          <svg viewBox={`0 0 ${cw * 6} ${rh * grid.length}`}>
            <polyline points={path(1)} fill="none" stroke="#a5382f" stroke-width="3" stroke-linejoin="round" />
            <polyline points={path(mine)} fill="none" stroke="#2a4778" stroke-width="5" stroke-linejoin="round" />
          </svg>
          {grid.map((r, i) => r.map((b, j) => <span class={b === mine ? 'me' : ''} style={`left:${j * cw}px;top:${i * rh}px;width:${cw}px;height:${rh}px`}>{b}</span>))}
        </div>
      </div>
      <p class="nc-ctl nr-status">{m.name} <small>{e.row >= firstMethodRow && e.row <= lastMethodRow ? `change ${change} of ${e.course.length - 1}` : 'rounds'}</small></p>
      <button type="button" class="nc-ctl nr-auto" data-tap="control" aria-pressed={e.auto} onClick={() => { e.auto = !e.auto; redraw((n) => n + 1); }}>{e.auto ? 'I will ring it myself' : 'Ring my bell for me'}</button>
      <button type="button" class="nc-ctl nr-pace" data-tap="control" aria-pressed={e.beat === SLOW_BEAT} onClick={() => setBeat(e.beat === SLOW_BEAT ? BEAT : SLOW_BEAT)}>{e.beat === SLOW_BEAT ? 'Normal speed' : 'Slower please'}</button>
      <button type="button" class="nc-ctl nc-ring nr-stop" data-tap="control" onClick={stop}>{e.done ? 'Back to the ropes' : 'Stop'}</button>
    </div>
  );
}
