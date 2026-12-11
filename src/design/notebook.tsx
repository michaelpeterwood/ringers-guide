// Old notebook concept: Horton's page as a ringer's well-used notebook. Exploration only.
import '@fontsource/caveat/700.css';
import { useState } from 'preact/hooks';
import './notebook.css';

const B = import.meta.env.BASE_URL + 'nb/';

// One rough-edge filter and one pencil hatch, shared by every sketched piece on the page.
const Defs = () => (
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
const Scribble = () => (
  <svg class="nb-ul" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5c30-4 58 3 92-1s70 2 104-1M10 8c40-3 90 1 170-3" fill="none" stroke="#1d1916" stroke-width="2" stroke-linecap="round" /></svg>
);

const Row = ({ img, w, label }: { img: string; w: number; label: string }) => (
  <button type="button" class="nb-row" data-tap="control">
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
        <Row img="bell.png" w={74} label="Listen to the bells" />
        <Row img="board.png" w={78} label="Read the record boards" />
        <Row img="church.png" w={100} label="See the church" />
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
      <button type="button" class={`nc-ctl nc-ring${mine ? '' : ' is-wait'}`} data-tap="control" aria-disabled={!mine} onClick={() => { if (mine) location.hash = `#/notebook-ringing?rope=${mine}`; }}>Ring with the band <span aria-hidden="true">→</span></button>
    </div>
  );
}

// Plain Bob Minor, first lead, worked out from its place notation (x16x16x16x16x16 then 12 at the lead end).
function plainBobMinorLead(): number[][] {
  const rows = [[1, 2, 3, 4, 5, 6]];
  const pn = ['x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '16', 'x', '12'];
  for (const n of pn) {
    const prev = rows[rows.length - 1];
    const next = prev.slice();
    const stay = n === 'x' ? [] : n.split('').map((c) => +c - 1);
    for (let i = 0; i < 6; i++) {
      if (stay.includes(i)) continue;
      if (i + 1 < 6 && !stay.includes(i + 1)) { next[i] = prev[i + 1]; next[i + 1] = prev[i]; i++; }
    }
    rows.push(next);
  }
  return rows;
}
const PLACE = ['Lead', '2nds place', '3rds place', '4ths place', '5ths place', '6ths place'];

export function NotebookRinging() {
  document.documentElement.dataset.skin = 'notebook';
  const mine = +q('rope', '3');
  const at = +q('row', '3');
  const rows = plainBobMinorLead();
  const row = rows[at];
  const pos = row.indexOf(mine);
  const follow = pos === 0 ? 0 : row[pos - 1];
  const cw = 30, rh = 33;
  const path = (b: number) => rows.map((r, i) => `${r.indexOf(b) * cw + cw / 2},${i * rh + rh / 2}`).join(' ');
  return (
    <div class="nb nc nc-ui-h nc-col-3 nc-num-2 nr">
      <Defs />
      <div class="nc-stage">
        <img class="nc-room nr-soft" src={B + 'room-6.jpg'} alt="" />
        <div class="nr-wash" />
        {ROPES.map((r) => (
          <div class={`nc-rope${mine === r.n ? ' is-mine' : ''}${follow === r.n ? ' is-follow' : ''}`} style={`left:${r.x}%;top:${r.top}%;--s:${r.s}`}>
            {mine === r.n && <button type="button" class="nr-band" data-tap="control" aria-label="Pull your rope" />}
            <span class="nc-line" />
            <img class="nc-sally" src={B + 'sally-room.svg'} alt="" />
            <span class="nc-num">{r.n}</span>
            {follow === r.n && <span class="nr-follow">Follow</span>}
          </div>
        ))}
      </div>
      <p class="nr-cue">{PLACE[pos]}.{follow ? ` Follow the ${follow}.` : ''}</p>
      <div class="nr-line" role="img" aria-label={`Your line in Plain Bob Minor, rope ${mine}`}>
        <b>Your line</b>
        <div class="nr-grid" style={`width:${cw * 6}px;height:${rh * rows.length}px`}>
          <i style={`top:${at * rh}px;height:${rh}px`} />
          <svg viewBox={`0 0 ${cw * 6} ${rh * rows.length}`}>
            <polyline points={path(1)} fill="none" stroke="#a5382f" stroke-width="3" stroke-linejoin="round" />
            <polyline points={path(mine)} fill="none" stroke="#2a4778" stroke-width="5" stroke-linejoin="round" />
          </svg>
          {rows.map((r, i) => r.map((b, j) => <span class={b === mine ? 'me' : ''} style={`left:${j * cw}px;top:${i * rh}px;width:${cw}px;height:${rh}px`}>{b}</span>))}
        </div>
      </div>
      <p class="nc-ctl nr-status">Plain Bob Minor <small>change {at}</small></p>
      <p class="nr-hint">Tap the gold band to pull your rope</p>
      <button type="button" class="nc-ctl nc-ring nr-stop" data-tap="control" onClick={() => { location.hash = '#/notebook-chamber'; }}>Stop</button>
    </div>
  );
}
