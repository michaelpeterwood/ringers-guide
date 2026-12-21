// Horton's three side pages in the notebook look: listen, record boards, the church.
import { useEffect, useRef, useState } from 'preact/hooks';
import { RINGER, STAFFS, STAFFS_TO_COME, fullDedication, hisBell, isPeal, isRang, lengthName, loadRecords, loadTowers, longDate, onRecord, rangIds, toggleRang, towerById, type Rec, type TowerRow } from './towers';
import { B, Defs, HORTON, House, Scribble, isPhone, unlockedContext } from './notebook';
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
const wholePulls = (n: number, bells = 6) => Array.from({ length: n * 2 }, () => rounds(bells));

const SIX: { name: string; note: string; about: string; rows: () => number[][] }[] = [
  { name: 'Rounds', note: 'treble down to tenor', about: 'the bells in order, treble down to tenor.', rows: () => wholePulls(4) },
  { name: 'Plain Hunt', note: '12 changes', about: 'each bell hunts out to the back and home again.', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_HUNT_MINOR).slice(1), ...wholePulls(1)] },
  { name: 'Plain Bob Minor', note: '60 changes', about: 'plain hunting, with a dodge each time the treble leads.', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_BOB_MINOR).slice(1), ...wholePulls(1)] },
];

export function NotebookListen() {
  const [, redraw] = useState(0);
  // Another tower (?id=): the same page with a general ring of that many bells. Methods are played on six only for now.
  const tid = hashQuery('id');
  const towers = useTowers();
  const trow = tid && tid !== HORTON_ID ? towers?.find((t) => t[0] === tid) : undefined;
  const n = trow ? Math.min(12, trow[3]) : 6;
  const PIECES = n === 6 ? SIX : [{ name: 'Rounds', note: 'treble down to tenor', about: 'the bells in order, treble down to tenor.', rows: () => wholePulls(4, n) }];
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
  const nRef = useRef(n);
  nRef.current = n;
  useEffect(() => {
    const id = setInterval(() => {
      if (s.playing < 0 || !s.ctx) return;
      const t = performance.now() / 1000 - s.t0;
      let changed = false;
      while (s.sched < s.strikes.length && s.strikes[s.sched].t < t + 0.25) {
        const k = s.strikes[s.sched++];
        const when = s.at0 + k.t;
        if (when > s.ctx.currentTime - 0.05) ringBell(s.ctx, nominalHz(k.bell, nRef.current, TENOR_HZ), Math.max(when, s.ctx.currentTime), 0.4, HORTON.hum);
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
        {trow ? <TopNav to={`#/notebook-tower?id=${tid}`} label={trow[1].length > 12 ? 'The tower' : trow[1]} /> : <Back />}
        <h1 class="np-title">Listen</h1>
        <p class="np-sub">{trow ? `${trow[3]} bells.` : 'Six bells. Tenor 8-0-23 in G sharp.'}</p>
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
        <p class="np-pencil np-foot">{trow ? `A general ring of ${n}, made in code, not this tower's own bells.` : "Sound made in code for now, not Horton's own bells."}</p>
      </section>
    </Page>
  );
}

const hashQuery = (k: string) => new URLSearchParams(location.hash.split('?')[1] ?? '').get(k) ?? '';
/** The full list of churches, once it has arrived. null while loading. */
function useTowers(): TowerRow[] | null {
  const [rows, setRows] = useState<TowerRow[] | null>(null);
  useEffect(() => { let live = true; void loadTowers().then((t) => { if (live) setRows(t); }); return () => { live = false; }; }, []);
  return rows;
}
const TopNav = ({ to, label }: { to: string; label: string }) => (
  <nav class="nb-nav">
    <button type="button" class="nb-link" data-tap="control" onClick={go(to)}><span aria-hidden="true">←</span> <span class="nb-u">{label}<Scribble /></span></button>
    <button type="button" class="nb-link" data-tap="control" onClick={go('#/notebook-contents')}><span class="nb-u">Contents<Scribble /></span></button>
  </nav>
);

/** Every county in England, then the places beyond, each opening its churches. */
export function NotebookCounties() {
  const rows = useTowers();
  const counties = new Map<string, number>();
  const beyond = new Map<string, number>();
  for (const t of rows ?? []) { const m = t[6] ? beyond : counties; m.set(t[4], (m.get(t[4]) ?? 0) + 1); }
  const entry = ([c, n]: [string, number]) => (
    <button type="button" class="np-tower" data-tap="control" onClick={go(`#/notebook-churches?county=${encodeURIComponent(c)}`)}><span>{c}</span><small>{n}</small><span aria-hidden="true" class="np-arrow">→</span></button>
  );
  return (
    <Page>
      <section class="nb-left">
        <TopNav to="#/notebook" label="Horton" />
        <h1 class="np-title np-title-s">Counties</h1>
        <p class="np-sub">England and beyond</p>
        {rows && <p class="np-pencil np-count">{rows.length.toLocaleString('en-GB')} towers with bells: {counties.size} English counties and {beyond.size} places beyond.</p>}
      </section>
      <section class="nb-right">
        <div class="np-index" tabIndex={0} aria-label="Counties">
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {[...counties].map(entry)}
          {beyond.size > 0 && <p class="np-pencil np-head">Beyond England</p>}
          {[...beyond].sort((a, b) => a[0].localeCompare(b[0])).map(entry)}
        </div>
      </section>
    </Page>
  );
}

/** Every church he rang at: the ones on record and the ones he has marked himself. */
export function NotebookRang() {
  const rows = useTowers();
  const marks = rangIds();
  const mine = (rows ?? []).filter((t) => isRang(marks, t[0], onRecord(t[0], t)));
  return (
    <Page>
      <section class="nb-left">
        <TopNav to="#/notebook" label="Horton" />
        <h1 class="np-title np-title-s np-title-xs">Towers you rang at</h1>
        {rows && <p class="np-pencil np-count">{mine.length} {mine.length === 1 ? 'church' : 'churches'} so far.</p>}
        <p class="np-pencil np-note">To add one, open its page and tap "I rang here".</p>
      </section>
      <section class="nb-right">
        <div class="np-index" tabIndex={0} aria-label="Towers you rang at">
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {mine.map((t) => (
            <button type="button" class="np-tower" data-tap="control" onClick={go(`#/notebook-tower?id=${t[0]}`)}>
              <span><span class="nb-tick" aria-hidden="true">✓</span>{t[1]} <small>{t[4]}</small></span><small>{t[3]} bells</small><span aria-hidden="true" class="np-arrow">→</span>
            </button>
          ))}
        </div>
      </section>
    </Page>
  );
}

/** Find a church by name: tap a letter, or type. No typing is needed. */
export function NotebookFind() {
  const rows = useTowers();
  const [q, setQ] = useState(hashQuery('q'));
  const want = q.trim().toLowerCase();
  const marks = rangIds();
  const found = !rows || !want ? [] : rows.filter((t) => (want.length === 1 ? t[1].toLowerCase().startsWith(want) : t[1].toLowerCase().includes(want)))
    .sort((a, b) => Number(b[1].toLowerCase().startsWith(want)) - Number(a[1].toLowerCase().startsWith(want)) || a[1].localeCompare(b[1]) || a[4].localeCompare(b[4]));
  const shown = found.slice(0, want.length === 1 ? 1000 : 300);   // a whole letter is shown in full
  return (
    <Page>
      <section class="nb-left">
        <TopNav to="#/notebook" label="Horton" />
        <h1 class="np-title np-title-s np-title-xs">Find a church</h1>
        <label class="np-find"><span>Name</span><input type="text" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} autocomplete="off" autocapitalize="words" spellcheck={false} enterkeyhint="search" /></label>
        <div class="np-letters" role="group" aria-label="First letter">
          {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => <button type="button" class={`np-letter${want === l.toLowerCase() ? ' is-on' : ''}`} data-tap="control" aria-pressed={want === l.toLowerCase()} onClick={() => setQ(l)}>{l}</button>)}
        </div>
      </section>
      <section class="nb-right">
        <div class="np-index" tabIndex={0} aria-label="Churches found" aria-live="polite">
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {rows && !want && <p class="np-pencil">Tap a letter, or type a name.</p>}
          {rows && want && !found.length && <p class="np-pencil">No church by that name in the list yet.</p>}
          {found.length > 0 && <p class="np-pencil np-found">{found.length.toLocaleString('en-GB')} {found.length === 1 ? 'church' : 'churches'}{found.length > shown.length ? `, first ${shown.length} shown. Type more of the name.` : ''}</p>}
          {shown.map((t) => (
            <button type="button" class="np-tower" data-tap="control" onClick={go(`#/notebook-tower?id=${t[0]}`)}>
              <span>{isRang(marks, t[0], onRecord(t[0], t)) ? <span class="nb-tick" aria-hidden="true">✓</span> : null}{t[1]} <small>{fullDedication(t[2])}, {t[4]}</small></span><small>{t[3]} bells</small><span aria-hidden="true" class="np-arrow">→</span>
            </button>
          ))}
        </div>
      </section>
    </Page>
  );
}

/** The churches of one county. */
export function NotebookChurches() {
  const county = hashQuery('county');
  const rows = useTowers();
  const here = (rows ?? []).filter((t) => t[4] === county);
  const marks = rangIds();
  if (rows && !here.length) return <NotebookCounties />;
  return (
    <Page>
      <section class="nb-left">
        <TopNav to="#/notebook-counties" label="Counties" />
        <h1 class={`np-title np-title-s${county.length > 9 ? ' np-title-xs' : ''}${county.length > 14 ? ' np-title-xxs' : ''}`}>{county}</h1>
        {rows && <p class="np-pencil np-count">{here.length} churches with bells.</p>}
        {county === 'Staffordshire' && <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-county')}><span>Towers you rang at</span><span aria-hidden="true" class="np-arrow">→</span></button>}
      </section>
      <section class="nb-right">
        <div class="np-index" tabIndex={0} aria-label={`Churches in ${county}`}>
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {here.map((t) => (
            <button type="button" class="np-tower" data-tap="control" onClick={go(`#/notebook-tower?id=${t[0]}`)}>
              <span>{isRang(marks, t[0], onRecord(t[0], t)) ? <span class="nb-tick" aria-hidden="true">✓</span> : null}{t[1]} <small>{fullDedication(t[2])}</small></span><small>{t[3]} bells</small><span aria-hidden="true" class="np-arrow">→</span>
            </button>
          ))}
        </div>
      </section>
    </Page>
  );
}

/** One church: its real photograph where there is one, the facts on record, and the "I rang here" tick. */
function ChurchOf() {
  const id = hashQuery('id');
  const rows = useTowers();
  const mine = towerById(id);
  const [, redraw] = useState(0);
  const row = rows?.find((x) => x[0] === id);
  if (!mine && rows && !row) return <NotebookCounties />;
  const t = mine ? { place: mine.place, dedication: mine.dedication, bells: mine.bells, county: 'Staffordshire' }
    : row ? { place: row[1], dedication: fullDedication(row[2]), bells: row[3], county: row[4] } : null;
  const record = onRecord(id, row);
  const marked = isRang(rangIds(), id, record);
  if (!t) return <Page><section class="nb-left"><TopNav to="#/notebook-counties" label="Counties" /><p class="np-pencil">Opening…</p></section></Page>;
  const back = { to: `#/notebook-tower?id=${id}`, label: t.place.length > 12 ? 'The tower' : t.place };
  return (
    <ChurchBook id={id} place={t.place} back={back} right={<ChurchPlate id={id} alt={`${t.dedication}, ${t.place}`} />} left={<>
        <TopNav to={back.to} label={back.label} />
        <h1 class={`np-title np-title-s${t.place.length > 9 ? ' np-title-xs' : ''}${t.place.length > 14 ? ' np-title-xxs' : ''}`}>{t.place}</h1>
        {t.dedication && <p class="np-sub np-wrap">{t.dedication}</p>}
        <p class="np-sub np-wrap">{t.place}, {t.county}</p>
        <dl class="nb-facts">
          <div><dt>Bells</dt><dd>{t.bells}</dd></div>
        </dl>
        <button type="button" class={`np-rang${marked ? ' is-on' : ''}`} data-tap="control" aria-pressed={marked} onClick={() => { toggleRang(id, record); redraw((n) => n + 1); }}>
          {marked ? <><span class="nb-tick" aria-hidden="true">✓</span> You rang here{id === '11221' && '. Your first peal'} <small>tap to take it off</small></> : 'I rang here'}
        </button>
      </>} />
  );
}

/** His performances, once they have arrived. null while loading. */
function useRecords(): Rec[] | null {
  const [rows, setRows] = useState<Rec[] | null>(null);
  useEffect(() => { let live = true; void loadRecords().then((r) => { if (live) setRows(r); }); return () => { live = false; }; }, []);
  return rows;
}
const placeOf = (rows: TowerRow[] | null, id: string) => (id === HORTON_ID ? 'Horton' : rows?.find((t) => t[0] === id)?.[1] ?? '');

/** His ringing as BellBoard records it: at one church (?id=), or everywhere. Newest first. Peals open their board. */
export function NotebookRecords() {
  const id = hashQuery('id');
  const towers = useTowers();
  const recs = useRecords();
  const mine = (recs ?? []).filter((r) => !id || r.tower === id).reverse();
  const place = id ? placeOf(towers, id) : '';
  return (
    <Page>
      <section class="nb-left">
        {id ? <TopNav to={id === HORTON_ID ? '#/notebook' : `#/notebook-tower?id=${id}`} label={place.length > 12 ? 'The church' : place || 'Back'} /> : <TopNav to="#/notebook" label="Horton" />}
        <h1 class="np-title np-title-s np-title-xs">Your ringing</h1>
        {place && <p class="np-sub np-wrap">{place}</p>}
        {recs && <p class="np-pencil np-count">{mine.length} {mine.length === 1 ? 'performance' : 'performances'} on record{mine.length ? `, ${mine.filter(isPeal).length} of them peals` : ''}.</p>}
        <p class="np-pencil np-note">Copied from BellBoard, the Ringing World's record of performances.</p>
      </section>
      <section class="nb-right">
        <div class="np-index" tabIndex={0} aria-label="Your ringing">
          {!recs && <p class="np-pencil">Opening the records…</p>}
          {mine.map((r) => {
            const bell = hisBell(r);
            const body = (
              <span class="np-rec-b">
                <small>{longDate(r.date)}{!id && `, ${placeOf(towers, r.tower)}`}</small>
                <span>{lengthName(r)} {r.changes > 0 && r.changes.toLocaleString('en-GB')} {r.method}</span>
                {bell && <small>You rang {bell}.</small>}
              </span>
            );
            return isPeal(r)
              ? <button type="button" class="np-tower np-rec" data-tap="control" onClick={go(`#/notebook-boards?p=${r.id}`)}>{body}<span aria-hidden="true" class="np-arrow">→</span></button>
              : <div class="np-tower np-rec">{body}</div>;
          })}
        </div>
      </section>
    </Page>
  );
}

/** One of his peals lettered as a record board: every word is from the BellBoard record. ?p= picks the peal; Horton's latest otherwise. */
export function NotebookBoards() {
  const towers = useTowers();
  const recs = useRecords();
  const peals = (recs ?? []).filter(isPeal);
  const want = hashQuery('p');
  const i = Math.max(0, want ? peals.findIndex((r) => r.id === want) : peals.map((r) => r.tower).lastIndexOf(HORTON_ID));
  const r = peals[i];
  const t = r && towers?.find((x) => x[0] === r.tower);
  const top = r ? Math.max(...r.band.map((x) => Number(x[0]) || 0)) : 0;
  const conductor = r?.band.find((x) => x[2])?.[1];
  const h = r ? Math.floor(r.mins / 60) : 0, m = r ? r.mins % 60 : 0;
  return (
    <Page>
      <section class="nb-left">
        {r ? <TopNav to={`#/notebook-records?id=${r.tower}`} label="Your ringing" /> : <Back />}
        <h1 class="np-title np-title-s">Record board</h1>
        <p class="np-sub np-wrap">Lettered from the BellBoard record.</p>
        {r && (
          <div class="np-step">
            {i > 0 && <button type="button" class="np-entry" data-tap="control" onClick={go(`#/notebook-boards?p=${peals[i - 1].id}`)}><span aria-hidden="true">←</span><span>Earlier peal <small>{peals[i - 1].date.slice(0, 4)}</small></span></button>}
            {i < peals.length - 1 && <button type="button" class="np-entry" data-tap="control" onClick={go(`#/notebook-boards?p=${peals[i + 1].id}`)}><span>Later peal <small>{peals[i + 1].date.slice(0, 4)}</small></span><span aria-hidden="true" class="np-arrow">→</span></button>}
          </div>
        )}
        {r?.note && <p class="np-pencil np-note np-wrap">{r.note}</p>}
      </section>
      <section class="nb-right">
        {!r ? <p class="np-pencil">{recs ? 'No peal is on record yet.' : 'Opening the records…'}</p> : (
          <div class={`np-board is-v${(i % 4) + 1}${r.band.length > 6 ? ' is-tall' : ''}`}>
            {r.assoc && <p class="b-s">{r.assoc}</p>}
            <p class="b-s">{t ? `${fullDedication(t[2])}, ${t[1]}` : ''}</p>
            <p class="b-s">On {longDate(r.date)}</p>
            {r.mins > 0 && <p class="b-s">in {h} {h === 1 ? 'hour' : 'hours'}{m > 0 && ` and ${m} minutes`}</p>}
            <p class="b-i">a peal of</p>
            <p class="b-l">{r.method}</p>
            <p class="b-s">{r.changes.toLocaleString('en-GB')} changes</p>
            <dl>
              {r.band.map(([bell, name]) => <div class={name === RINGER ? 'is-me' : undefined}><dt>{bell === '1' ? 'Treble' : Number(bell) === top ? 'Tenor' : bell}</dt><dd>{name}</dd></div>)}
            </dl>
            {conductor && <p class="b-s">Conducted by {conductor}</p>}
          </div>
        )}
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

// History of each church and its place, from English Wikipedia. public/history.json (built by tools/match-history.py)
// names, for each Dove tower, the article on its church and the article on its place, only where both the name and the
// location agree. The opening paragraph is fetched from Wikipedia when the page opens, so it is Wikipedia's own words,
// shown with its title, a link and the licence. Nothing is written by us.
let historyList: Promise<Record<string, [string, string]>> | null = null;
type HistoryMap = Record<string, [string, string]>;
const loadHistory = (): Promise<HistoryMap> => (historyList ??= fetch(import.meta.env.BASE_URL + 'history.json').then((r) => (r.ok ? (r.json() as Promise<HistoryMap>) : {})).catch(() => { historyList = null; return {}; }));
type Story = { title: string; paras: string[]; url: string };
const stories = new Map<string, Promise<Story | null>>();
/** An article's opening section, as Wikipedia's own plain text. No referrer or cookies are sent. */
function story(title: string): Promise<Story | null> {
  let p = stories.get(title);
  if (!p) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1', prop: 'extracts|info', inprop: 'url', exintro: '1', explaintext: '1', titles: title });
    p = fetch('https://en.wikipedia.org/w/api.php?' + q, { referrerPolicy: 'no-referrer', credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { query?: { pages?: { title: string; extract?: string; fullurl?: string; missing?: boolean }[] } } | null) => {
        const pg = j?.query?.pages?.[0];
        const paras = (pg?.extract ?? '').split('\n').map((x) => x.trim()).filter((x) => x.length > 30);
        return pg && !pg.missing && paras.length ? { title: pg.title, paras, url: pg.fullurl ?? 'https://en.wikipedia.org/wiki/' + encodeURIComponent(pg.title.replace(/ /g, '_')) } : null;
      })
      .catch(() => { stories.delete(title); return null; });
    stories.set(title, p);
  }
  return p;
}
function useHistory(id: string): [string, string] | null | undefined {
  const [h, setH] = useState<[string, string] | null | undefined>(undefined);
  useEffect(() => { let live = true; void loadHistory().then((all) => { if (live) setH(all[id] ?? null); }); return () => { live = false; }; }, [id]);
  return h;
}
type Block = { k: 'h' | 'p'; t: string } | { k: 'c'; t: string; url: string };
/** The history as blocks: the church's paragraphs, then the place's under its name, each ending in its credit. */
function useBlocks(id: string, place: string): Block[] | null {
  const h = useHistory(id);
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  useEffect(() => {
    let live = true;
    if (!h) { setBlocks(null); return; }
    void Promise.all([h[0] ? story(h[0]) : null, h[1] ? story(h[1]) : null]).then(([c, t]) => {
      if (!live) return;
      const out: Block[] = [];
      const add = (st: Story, head: string) => {
        if (head) out.push({ k: 'h', t: head });
        for (const x of st.paras) out.push({ k: 'p', t: x });
        out.push({ k: 'c', t: `From Wikipedia, "${st.title}"`, url: st.url });
      };
      if (c) add(c, '');
      if (t) add(t, place);
      setBlocks(out.length ? out : null);
    });
    return () => { live = false; };
  }, [h, place]);
  return blocks;
}

const Blocks = ({ list }: { list: Block[] }) => (
  <>
    {list.map((b, i) => (b.k === 'h' ? <h2 key={i} class="np-th">{b.t}</h2>
      : b.k === 'p' ? <p key={i}>{b.t}</p>
      : <a key={i} class="np-tc" data-tap="control" href={(b as { url: string }).url} target="_blank" rel="noopener noreferrer">{b.t}. CC BY-SA 4.0</a>))}
  </>
);

/** Fill pages of the given sizes with the blocks, a sentence at a time, measuring in a hidden page of the same style. */
function paginate(blocks: Block[], sizes: { w: number; h: number }[], probe: HTMLDivElement): Block[][] {
  const pages: Block[][] = [];
  let page: Block[] = [];
  // Page 0 is the space under the photograph; after it the pages go left, right, left, right.
  const size = () => (pages.length === 0 ? sizes[0] : sizes[pages.length % 2 === 1 ? 1 : 2]);
  const fits = (list: Block[]) => {
    const z = size();
    probe.style.width = `${z.w}px`;
    probe.style.height = `${z.h}px`;
    probe.replaceChildren();
    for (const b of list) {
      const el = document.createElement(b.k === 'h' ? 'h2' : b.k === 'p' ? 'p' : 'a');
      el.className = b.k === 'h' ? 'np-th' : b.k === 'c' ? 'np-tc' : '';
      el.textContent = b.k === 'c' ? b.t + '. CC BY-SA 4.0' : b.t;
      probe.appendChild(el);
    }
    return probe.scrollHeight <= z.h + 1;
  };
  const next = () => { pages.push(page); page = []; };
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.k !== 'p') {
      // A heading keeps at least the first line of its paragraph with it.
      const keep = b.k === 'h' && blocks[i + 1]?.k === 'p' ? [b, { k: 'p' as const, t: blocks[i + 1].t.split(/\s+/).slice(0, 12).join(' ') }] : [b];
      if (page.length && !fits([...page, ...keep])) next();
      page.push(b);
      continue;
    }
    // Fill a word at a time, so each page runs to its foot, the way a printed book does.
    const words = b.t.split(/\s+/);
    let from = 0;
    while (from < words.length) {
      let lo = 0, hi = words.length - from;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (fits([...page, { k: 'p', t: words.slice(from, from + mid).join(' ') }])) lo = mid; else hi = mid - 1;
      }
      if (lo === 0 && !page.length) lo = 1; // a page too small for one word still takes one, so nothing is lost
      if (lo > 0) page.push({ k: 'p', t: words.slice(from, from + lo).join(' ') });
      from += lo;
      if (from < words.length) next();
    }
  }
  if (page.length) pages.push(page);
  return pages;
}

/**
 * A church page whose history starts under the photograph and carries on over the page: "Turn the page" turns a
 * paper leaf over the spine onto the next two pages. On an upright phone the whole history simply follows the photo.
 */
function ChurchBook({ id, place, back, left, right }: { id: string; place: string; back: { to: string; label: string }; left: preact.ComponentChildren; right: preact.ComponentChildren }) {
  document.documentElement.dataset.skin = 'notebook';
  const blocks = useBlocks(id, place);
  const phone = isPhone();
  const startRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<Block[][] | null>(null);
  const [spread, setSpread] = useState(0);
  const [leaf, setLeaf] = useState<{ dir: 1 | -1; list: Block[]; first: boolean; n: number } | null>(null);
  const [, bump] = useState(0);
  useEffect(() => {
    if (phone || !blocks) { setPages(null); return; }
    let live = true;
    // Measure only once the handwriting itself has loaded, or the pages are cut for the wrong letters.
    const run = () => void Promise.all([document.fonts.load('700 31px Caveat'), document.fonts.load('700 44px Caveat')]).then(() => document.fonts.ready).then(() => {
      const s0 = startRef.current, l = leftRef.current, r = rightRef.current, pr = probeRef.current;
      if (!live || !s0 || !l || !r || !pr) return;
      const pg = paginate(blocks, [{ w: s0.clientWidth, h: s0.clientHeight }, { w: l.clientWidth, h: l.clientHeight }, { w: r.clientWidth, h: r.clientHeight }], pr); setPages(pg);
    });
    run();
    const ro = new ResizeObserver(run);
    if (startRef.current) ro.observe(startRef.current);
    return () => { live = false; ro.disconnect(); };
  }, [blocks, phone]);
  useEffect(() => { const f = () => bump((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const spreads = pages ? 1 + Math.ceil((pages.length - 1) / 2) : 1;
  const pageAt = (s: number, side: 0 | 1) => (pages ? pages[s * 2 - 1 + side] ?? [] : []);
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const turn = (dir: 1 | -1) => {
    const from = spread;
    const list = dir === 1 ? (from === 0 ? pages?.[0] ?? [] : pageAt(from, 1)) : pageAt(from, 0);
    setSpread(from + dir);
    if (!still) setLeaf({ dir, list, first: from === 0, n: Date.now() });
  };
  const turnBtn = (dir: 1 | -1) => (
    <button type="button" class={`np-turn ${dir === 1 ? 'is-next' : 'is-prev'}`} data-tap="control" onClick={() => turn(dir)}>
      {dir === 1 ? <>Turn the page <span aria-hidden="true">→</span></> : <><span aria-hidden="true">←</span> Back a page</>}
    </button>
  );
  return (
    <div class="nb np" style={`background-image:url(${B}paper.jpg)`}>
      <Defs />
      <section class="nb-left">{left}</section>
      <section class="nb-right np-flow">
        {right}
        {blocks && (phone
          ? <div class="np-text np-text-all"><Blocks list={blocks} /></div>
          : <div class="np-text np-text-start" ref={startRef}>{pages && <Blocks list={pages[0]} />}</div>)}
        {/* The button's room is always kept, so the space under the photo never changes size as pages come and go. */}
        {!phone && blocks && (pages && pages.length > 1 && spread === 0 ? turnBtn(1) : <span class="np-turn-gap" />)}
      </section>
      {/* The spread used to measure page sizes, and the hidden page used to measure text. */}
      <div class="np-spread is-ghost" aria-hidden="true">
        <section class="nb-left"><TopNav to={back.to} label={back.label} /><div class="np-text" ref={leftRef} /><span class="np-turn-gap" /></section>
        <section class="nb-right"><div class="np-text" ref={rightRef} /><span class="np-turn-gap" /></section>
        <div class="np-text np-probe" ref={probeRef} />
      </div>
      {spread > 0 && pages && (
        <div class="np-spread" style={`background-image:url(${B}paper.jpg)`} key={spread}>
          <section class="nb-left">
            <TopNav to={back.to} label={back.label} />
            <div class="np-text"><Blocks list={pageAt(spread, 0)} /></div>
            {turnBtn(-1)}
          </section>
          <section class="nb-right">
            <div class="np-text"><Blocks list={pageAt(spread, 1)} /></div>
            {spread < spreads - 1 ? turnBtn(1) : <span class="np-turn-gap" />}
          </section>
        </div>
      )}
      {leaf && (
        <div key={leaf.n} class={`np-leaf ${leaf.dir === 1 ? 'is-fwd' : 'is-back'}`} style={`background-image:url(${B}paper.jpg)`} onAnimationEnd={() => setLeaf(null)} aria-hidden="true">
          <div class={`np-text${leaf.first ? ' np-leaf-first' : ''}`}><Blocks list={leaf.list} /></div>
        </div>
      )}
    </div>
  );
}

export function NotebookChurch() {
  const other = hashQuery('id');
  if (other && other !== HORTON_ID) return <ChurchOf key={other} />;
  return (
    <ChurchBook id={HORTON_ID} place="Horton" back={{ to: '#/notebook', label: 'Horton' }} right={<ChurchPlate id={HORTON_ID} alt="St Michael and All Angels, Horton" />} left={<>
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
      </>} />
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
          {[...STAFFS.filter((t) => !rangIds().has('-' + t.id)).map((t) => ({ name: t.place, id: t.id })), ...STAFFS_TO_COME.map((name) => ({ name, id: '' }))].sort((a, b) => a.name.localeCompare(b.name)).map((t) => (t.id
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
          <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-rang')}><span>Towers you rang at</span><span aria-hidden="true" class="np-arrow">→</span></button>
          <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-records')}><span>Your ringing records</span><span aria-hidden="true" class="np-arrow">→</span></button>
          <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-find')}><span>Find a church</span><span aria-hidden="true" class="np-arrow">→</span></button>
          <button type="button" class="np-entry" data-tap="control" onClick={go('#/notebook-counties')}><span>Every county</span><span aria-hidden="true" class="np-arrow">→</span></button>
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
