// Horton's three side pages in the notebook look: listen, record boards, the church.
import { useEffect, useRef, useState } from 'preact/hooks';
import { B, Defs, Scribble } from './notebook';
import { PLAIN_BOB_MINOR, nominalHz, plainCourse, ringBell, rounds, strikeTimes, type Method, type Strike } from './ringing';

const BEAT = 0.34;
const TENOR_HZ = 830.61; // G sharp, Horton's tenor note
const PLAIN_HUNT_MINOR: Method = { name: 'Plain Hunt', bells: 6, pn: ['x', '16'] };

const Back = () => (
  <nav class="nb-nav">
    <button type="button" class="nb-link" data-tap="control" onClick={() => { location.hash = '#/notebook'; }}><span aria-hidden="true">←</span> <span class="nb-u">Horton<Scribble /></span></button>
  </nav>
);
const Page = ({ children }: { children: preact.ComponentChildren }) => {
  document.documentElement.dataset.skin = 'notebook';
  return <div class="nb np" style={`background-image:url(${B}paper.jpg)`}><Defs />{children}</div>;
};
const wholePulls = (n: number) => Array.from({ length: n * 2 }, () => rounds(6));

const PIECES: { name: string; note: string; rows: () => number[][] }[] = [
  { name: 'Rounds', note: 'treble down to tenor', rows: () => wholePulls(4) },
  { name: 'Plain Hunt', note: '12 changes', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_HUNT_MINOR).slice(1), ...wholePulls(1)] },
  { name: 'Plain Bob Minor', note: '60 changes', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_BOB_MINOR).slice(1), ...wholePulls(1)] },
];

export function NotebookListen() {
  const [, redraw] = useState(0);
  const st = useRef({ playing: -1, rows: [] as number[][], strikes: [] as Strike[], t0: 0, next: 0, sched: 0, row: 0, pos: -1, ctx: null as AudioContext | null });
  const s = st.current;
  const stop = () => { s.playing = -1; void s.ctx?.close(); s.ctx = null; redraw((n) => n + 1); };
  const play = (i: number) => {
    if (s.playing === i) { stop(); return; }
    void s.ctx?.close();
    s.ctx = new AudioContext();
    void s.ctx.resume();
    s.rows = PIECES[i].rows();
    s.strikes = strikeTimes(s.rows, BEAT);
    s.t0 = performance.now() / 1000 + 0.5;
    s.next = 0; s.sched = 0; s.row = 0; s.pos = -1; s.playing = i;
    redraw((n) => n + 1);
  };
  useEffect(() => {
    const id = setInterval(() => {
      if (s.playing < 0 || !s.ctx) return;
      const t = performance.now() / 1000 - s.t0;
      let changed = false;
      while (s.sched < s.strikes.length && s.strikes[s.sched].t < t + 0.25) {
        const k = s.strikes[s.sched++];
        ringBell(s.ctx, nominalHz(k.bell, 6, TENOR_HZ), s.ctx.currentTime + Math.max(0, k.t - t), 0.4);
      }
      while (s.next < s.strikes.length && s.strikes[s.next].t <= t) { const k = s.strikes[s.next++]; s.row = k.row; s.pos = k.pos; changed = true; }
      if (s.next >= s.strikes.length && t > s.strikes[s.strikes.length - 1].t + 1.5) { stop(); return; }
      if (changed) redraw((n) => n + 1);
    }, 20);
    return () => { clearInterval(id); void s.ctx?.close(); };
  }, []);

  const first = Math.max(0, Math.min(s.row - 4, s.rows.length - 10));
  const shown = s.playing < 0 ? [] : s.rows.slice(first, first + 10);
  return (
    <Page>
      <section class="nb-left">
        <Back />
        <h1 class="np-title">Listen</h1>
        <p class="np-sub">Six bells. Tenor 8-0-23 in G sharp.</p>
        <div class="np-list">
          {PIECES.map((p, i) => (
            <button type="button" class={`np-play${s.playing === i ? ' is-on' : ''}`} data-tap="control" aria-pressed={s.playing === i} onClick={() => play(i)}>
              <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="none" stroke="#2a4778" stroke-width="5" filter="url(#nb-rough)" />{s.playing === i ? <rect x="22" y="22" width="20" height="20" rx="2" fill="#2a4778" /> : <path d="M25 18 L47 32 L25 46 Z" fill="#2a4778" />}</svg>
              <span>{p.name}<small>{s.playing === i ? 'tap to stop' : p.note}</small></span>
            </button>
          ))}
        </div>
      </section>
      <section class="nb-right">
        {s.playing < 0
          ? <p class="np-wait">Tap a piece to hear the bells.</p>
          : (
            <div class="np-rows" role="img" aria-label={`${PIECES[s.playing].name}, row by row`}>
              <p class="np-rows-h">{PIECES[s.playing].name}</p>
              {shown.map((r, i) => (
                <p class={first + i === s.row ? 'is-now' : first + i < s.row ? 'is-done' : ''}>
                  {r.map((b, j) => <span class={first + i === s.row && j === s.pos ? 'is-struck' : b === 1 ? 'is-treble' : ''}>{b}</span>)}
                </p>
              ))}
            </div>
          )}
        <p class="np-pencil np-foot">Sound made in code for now, not Horton's own bells.</p>
      </section>
    </Page>
  );
}

const BLANK = '— — —';
export function NotebookBoards() {
  return (
    <Page>
      <section class="nb-left">
        <Back />
        <h1 class="np-title np-title-s">Record boards</h1>
        <p class="np-sub">As they hang on the tower wall.</p>
        <p class="np-pencil np-note">Specimen board. Nothing is lettered here until a real record is.</p>
      </section>
      <section class="nb-right">
        <div class="np-board" role="img" aria-label="A blank specimen record board">
          <p class="b-s">St Michael and All Angels, Horton</p>
          <p class="b-s">On {BLANK}</p>
          <p class="b-s">in {'\u2014'} hours and {'\u2014'} minutes</p>
          <p class="b-i">a peal of</p>
          <p class="b-l">{BLANK}</p>
          <p class="b-s">{'—'} changes</p>
          <dl>
            {['Treble', '2', '3', '4', '5', 'Tenor'].map((b) => <div><dt>{b}</dt><dd>{BLANK}</dd></div>)}
          </dl>
          <p class="b-s">Conducted by {BLANK}</p>
        </div>
      </section>
    </Page>
  );
}

export function NotebookChurch() {
  return (
    <Page>
      <section class="nb-left">
        <Back />
        <h1 class="np-title np-title-s">The church</h1>
        <p class="np-sub">St Michael and All Angels</p>
        <p class="np-sub">Horton, Staffordshire</p>
        <dl class="nb-facts">
          <div><dt>Bells</dt><dd>6</dd></div>
          <div><dt>Tenor</dt><dd>8-0-23</dd></div>
          <div><dt>Note</dt><dd>G sharp</dd></div>
        </dl>
        <p class="np-pencil np-note">Only real photographs and sourced history go on this page.</p>
      </section>
      <section class="nb-right">
        <figure class="nb-plate np-empty">
          <div><span>Photograph to come</span></div>
          <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
        </figure>
      </section>
    </Page>
  );
}
