// Horton's three side pages in the notebook look: listen, record boards, the church.
import { useEffect, useRef, useState } from 'preact/hooks';
import { STAFFS, STAFFS_TO_COME, towerById } from './towers';
import { B, Defs, HORTON, House, Scribble, unlockedContext } from './notebook';
import { staffs, staffsBox, staffsHorton } from './staffs';
import { bbox as ukBox, horton as ukHorton, regions } from './ukmap';
import { PLAIN_BOB_MINOR, PLAIN_HUNT_MINOR, nominalHz, plainCourse, ringBell, rounds, strikeTimes, type Strike } from './ringing';

const BEAT = 0.6;
const TENOR_HZ = HORTON.tenorHz;

const Back = () => (
  <nav class="nb-nav">
    <button type="button" class="nb-link" data-tap="control" onClick={() => { location.hash = '#/notebook'; }}><span aria-hidden="true">←</span> <span class="nb-u">Horton<Scribble /></span></button>
    <button type="button" class="nb-link" data-tap="control" onClick={() => { location.hash = '#/notebook-contents'; }}><span class="nb-u">Contents<Scribble /></span></button>
  </nav>
);
const Page = ({ children }: { children: preact.ComponentChildren }) => {
  document.documentElement.dataset.skin = 'notebook';
  return <div class="nb np" style={`background-image:url(${B}paper.jpg)`}><Defs />{children}</div>;
};
const wholePulls = (n: number) => Array.from({ length: n * 2 }, () => rounds(6));

const PIECES: { name: string; note: string; about: string; rows: () => number[][] }[] = [
  { name: 'Rounds', note: 'treble down to tenor', about: 'the bells in order, treble down to tenor.', rows: () => wholePulls(4) },
  { name: 'Plain Hunt', note: '12 changes', about: 'each bell hunts out to the back and home again.', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_HUNT_MINOR).slice(1), ...wholePulls(1)] },
  { name: 'Plain Bob Minor', note: '60 changes', about: 'plain hunting, with a dodge each time the treble leads.', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_BOB_MINOR).slice(1), ...wholePulls(1)] },
];

export function NotebookListen() {
  const [, redraw] = useState(0);
  const st = useRef({ playing: -1, rows: [] as number[][], strikes: [] as Strike[], t0: 0, next: 0, sched: 0, row: 0, pos: -1, ctx: null as AudioContext | null, at0: 0 });
  const s = st.current;
  const stop = () => { s.playing = -1; void s.ctx?.close(); s.ctx = null; redraw((n) => n + 1); };
  const play = (i: number) => {
    if (s.playing === i) { stop(); return; }
    void s.ctx?.close();
    s.ctx = unlockedContext();
    s.rows = PIECES[i].rows();
    s.strikes = strikeTimes(s.rows, BEAT);
    s.t0 = performance.now() / 1000 + 0.5;
    s.at0 = s.ctx.currentTime + 0.5;   // strikes are timed on the audio clock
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
        const when = s.at0 + k.t;
        if (when > s.ctx.currentTime - 0.05) ringBell(s.ctx, nominalHz(k.bell, 6, TENOR_HZ), Math.max(when, s.ctx.currentTime), 0.4, HORTON.hum);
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
          ? (
            <div class="np-about">
              <p class="np-about-h">Tap a piece to hear the bells.</p>
              {PIECES.map((p) => <p><b>{p.name}:</b> {p.about}</p>)}
            </div>
          )
          : (
            <div class="np-rows" role="img" aria-label={`${PIECES[s.playing].name}, row by row`}>
              <p class="np-now">Now playing</p>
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

/** A church he rang at: its real photograph and the facts on record. No ringing room of its own yet. */
export function NotebookTower() {
  const t = towerById(new URLSearchParams(location.hash.split('?')[1] ?? '').get('id') ?? '');
  if (!t) return <NotebookCounty />;
  return (
    <Page>
      <section class="nb-left">
        <nav class="nb-nav">
          <button type="button" class="nb-link" data-tap="control" onClick={go('#/notebook-county')}><span aria-hidden="true">←</span> <span class="nb-u">Staffordshire<Scribble /></span></button>
          <button type="button" class="nb-link" data-tap="control" onClick={go('#/notebook-contents')}><span class="nb-u">Contents<Scribble /></span></button>
        </nav>
        <h1 class={`np-title np-title-s${t.place.length > 12 ? ' np-title-xs' : ''}`}>{t.place}</h1>
        <p class="np-sub">{t.dedication}</p>
        <p class="np-sub">{t.place}, Staffordshire</p>
        <dl class="nb-facts">
          <div><dt>Bells</dt><dd>{t.bells}</dd></div>
        </dl>
        <p class="nb-info nb-mine"><span class="nb-tick" aria-hidden="true">✓</span> You rang here{t.id === '11221' && '. Your first peal'}</p>
        <p class="np-pencil np-note">The ringing room for {t.place} is to come.</p>
      </section>
      <section class="nb-right">
        <ChurchPlate id={t.id} alt={`${t.dedication}, ${t.place}`} />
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

// Real photographs of churches, keyed by Dove tower id (public/photos.json, built by scripts/build-photos.mjs).
type Photo = { thumb: string; page: string; artist: string; licence: string; w: number; h: number };
const HORTON_ID = '13635';
let photoList: Promise<Record<string, Photo>> | null = null;
/** The photo list is large, so it is fetched once, after the page has drawn, and only by pages that show a photograph. */
const loadPhotos = (): Promise<Record<string, Photo>> => (photoList ??= fetch(import.meta.env.BASE_URL + 'photos.json').then((r) => (r.ok ? (r.json() as Promise<Record<string, Photo>>) : {})).catch(() => { photoList = null; return {}; }));
const photoSrc = (p: Photo) => (/^https:\/\//.test(p.thumb) ? p.thumb : import.meta.env.BASE_URL + p.thumb);

/**
 * The church's plate. With a photograph on the list it shows the photograph and its credit; with none, or if the
 * picture will not load, it shows the plain plate exactly as before. Never a broken picture or an empty box.
 */
export function ChurchPlate({ id, alt }: { id: string; alt: string }) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let live = true;
    void loadPhotos().then((all) => { if (live && all[id]) setPhoto(all[id]); });
    return () => { live = false; };
  }, [id]);
  if (!photo) {
    return (
      <figure class="nb-plate np-empty">
        <div><span>Photograph to come</span></div>
        <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
      </figure>
    );
  }
  // The space is kept from the photograph's own width and height, so nothing moves when it arrives.
  const ratio = Math.min(1.6, Math.max(1.15, photo.w / photo.h));
  return (
    <div class="np-photo">
      <figure class="nb-plate">
        <div class="np-photo-box" style={`aspect-ratio:${ratio}`}>
          <img src={photoSrc(photo)} alt={alt} width={photo.w} height={photo.h} loading="lazy" decoding="async" class={shown ? 'is-in' : ''} onLoad={() => setShown(true)} onError={() => setPhoto(null)} />
        </div>
        <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
      </figure>
      <a class="np-credit" data-tap="control" href={photo.page} target="_blank" rel="noopener noreferrer">Photo: {photo.artist}, {photo.licence}</a>
    </div>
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
        <ChurchPlate id={HORTON_ID} alt="St Michael and All Angels, Horton" />
      </section>
    </Page>
  );
}

const go = (to: string) => () => { location.hash = to; };


export function NotebookCounty() {
  const [x0, y0, x1, y1] = staffsBox;
  const pad = 4;
  return (
    <Page>
      <section class="nb-left">
        <nav class="nb-nav"><span /><button type="button" class="nb-link" data-tap="control" onClick={go('#/notebook-contents')}><span class="nb-u">Contents<Scribble /></span></button></nav>
        <h1 class="np-title np-title-s np-title-xs">Staffordshire</h1>
        <p class="np-sub">Towers you rang at</p>
        <button type="button" class="np-entry is-home" data-tap="control" onClick={go('#/notebook')}>
          <House /><span>Horton <small>your home tower</small></span><span aria-hidden="true" class="np-arrow">→</span>
        </button>
        <div class="np-towers">
          {[...STAFFS.map((t) => ({ name: t.place, id: t.id })), ...STAFFS_TO_COME.map((name) => ({ name, id: '' }))].sort((a, b) => a.name.localeCompare(b.name)).map((t) => (t.id
            ? <button type="button" class="np-tower" data-tap="control" onClick={go(`#/notebook-tower?id=${t.id}`)}><span>{t.name}{t.id === '11221' && <small> your first peal</small>}</span><span aria-hidden="true" class="np-arrow">→</span></button>
            : <p class="np-tower is-later"><span>{t.name}</span><small>to come</small></p>))}
        </div>
      </section>
      <section class="nb-right">
        <div class="np-mapbox" style={`aspect-ratio:${x1 - x0 + 2 * pad}/${y1 - y0 + 2 * pad}`}>
        <svg class="np-map" viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + 2 * pad} ${y1 - y0 + 2 * pad}`} role="img" aria-label="Map of Staffordshire with Horton marked">
          <path d={staffs} fill="rgba(90,83,77,.08)" stroke="#3b352d" stroke-width=".55" stroke-linejoin="round" />
          <path d={staffs} fill="none" stroke="#5a534d" stroke-width=".25" transform="translate(.35 .25)" />
          <circle cx={staffsHorton[0]} cy={staffsHorton[1]} r="1.1" fill="#1d1916" />
        </svg>
        <button type="button" class="np-pin" data-tap="control" onClick={go('#/notebook')} style={`left:${((staffsHorton[0] - x0 + pad) / (x1 - x0 + 2 * pad)) * 100}%;top:${((staffsHorton[1] - y0 + pad) / (y1 - y0 + 2 * pad)) * 100}%`}>
          <span class="nb-u">Horton<Scribble /></span>
        </button>
        </div>
        <p class="np-pencil np-foot">Outline drawn from Ordnance Survey data.</p>
      </section>
    </Page>
  );
}

export function NotebookContents() {
  const [x0, y0, x1, y1] = ukBox;
  return (
    <Page>
      <section class="nb-left">
        <h1 class="np-title np-title-s">Contents</h1>
        <div class="np-toc">
          <button type="button" class="np-entry is-home" data-tap="control" onClick={go('#/notebook')}><House /><span>Horton <small>your home tower</small></span><span aria-hidden="true" class="np-arrow">→</span></button>
          <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-chamber')}><span>Ring at Horton</span><span aria-hidden="true" class="np-arrow">→</span></button>
          <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-chamber?learn=1')}><span>First lesson <small>new to ringing</small></span><span aria-hidden="true" class="np-arrow">→</span></button>
          <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-county')}><span>Staffordshire</span><span aria-hidden="true" class="np-arrow">→</span></button>
          <p class="np-entry is-later"><span>Towers further afield <small>to come</small></span></p>
          <p class="np-entry is-later"><span>Your ringing book <small>to come</small></span></p>
        </div>
      </section>
      <section class="nb-right">
        <div class="np-mapbox" style={`aspect-ratio:${x1 - x0}/${y1 - y0}`}>
        <svg class="np-map np-uk" viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} role="img" aria-label="Map of Great Britain with Horton marked">
          {Object.entries(regions).map(([k, d]) => <path d={d} fill={k === 'West Midlands' ? 'rgba(90,83,77,.2)' : 'rgba(90,83,77,.05)'} stroke="#3b352d" stroke-width="1.6" stroke-linejoin="round" />)}
          <circle cx={ukHorton[0]} cy={ukHorton[1]} r="6" fill="#1d1916" />
        </svg>
        <p class="np-uk-l" style={`left:${((ukHorton[0] - x0) / (x1 - x0)) * 100}%;top:${((ukHorton[1] - y0) / (y1 - y0)) * 100}%`}>Horton</p>
        </div>
      </section>
    </Page>
  );
}
