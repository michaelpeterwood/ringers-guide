// Horton's three side pages in the notebook look: listen, record boards, the church.
import { createContext } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { HORTON_ID, countyHash, fullDedication, isRang, loadHistory, loadPhotos, loadRecords, loadTowers, loadWhere, milesWords, nearest, onRecord, photoSrc, rangIds, somewhereNew, towerById, towerHash, type Kept, type Photo, type TowerRow } from './towers';
import { B, Defs, HORTON, House, handOver, isPhone, ringOf, unlockedContext } from './notebook';
import { TopNav, go, namePage, redirect, turnTo, useKept, usePlace, type Parent } from './nav';
import { Leaves, Letters, TurnButton } from './turn';
import { staffs, staffsBox } from './staffs';
import { bbox as ukBox, horton as ukHorton, regions } from './ukmap';
import { PLAIN_BOB_MINOR, PLAIN_HUNT_MINOR, bellMark, nominalHz, plainCourse, plainHunt, ringBell, rounds, strikeTimes, type Method, type Strike } from './ringing';
import { LIBRARY } from './methods';

const BEAT = 0.6;

export const HOME: Parent = { to: '#/notebook', label: 'Horton' };
const COUNTIES: Parent = { to: '#/notebook-counties', label: 'Every county' };
type Way = { parent: Parent; contents?: boolean };
const PageWay = createContext<Way>({ parent: HOME });
/** The links at the top of the left-hand page. On a phone or an upright iPad they stay put while the pages turn beneath them, so the page draws them itself. */
export const PageNav = () => { const way = useContext(PageWay); return isPhone() ? null : <TopNav {...way} />; };
/** A page of the book. Its name is what the next page shows on its Back link; `parent` is the page above it. On a phone or an
 *  upright iPad there is room for one page at a time, so what does not fit follows over the leaf. */
export const Page = ({ name, parent, contents, start, fresh, children }: Way & { name: string; start?: string; fresh?: string; children: preact.ComponentChildren }) => {
  namePage(name);
  document.documentElement.dataset.skin = 'notebook';
  const phone = isPhone();
  return (
    <PageWay.Provider value={{ parent, contents }}>
      <div class="nb np" style={`background-image:url(${B}paper.jpg)`}>
        <Defs />
        {phone && <TopNav parent={parent} contents={contents} />}
        <Leaves on={phone} class="is-page" start={start} fresh={fresh}>{children}</Leaves>
      </div>
    </PageWay.Provider>
  );
};
/** A list on the right-hand page, carrying on over the leaf. On a phone it runs on with the rest of the page. */
export const List = ({ label, class: cls = '', live, fresh, children }: { label: string; class?: string; live?: boolean; fresh?: string; children: preact.ComponentChildren }) => (
  <Leaves on={!isPhone()} class="is-list" sheetClass={`np-index ${cls}`} label={label} live={live} fresh={fresh}>{children}</Leaves>
);
const wholePulls = (n: number, bells = 6) => Array.from({ length: n * 2 }, () => rounds(bells));

const SIX: { name: string; note: string; about: string; rows: () => number[][] }[] = [
  { name: 'Rounds', note: 'treble down to tenor', about: 'the bells in order, treble down to tenor.', rows: () => wholePulls(4) },
  { name: 'Plain Hunt', note: '12 changes', about: 'each bell hunts out to the back and home again.', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_HUNT_MINOR).slice(1), ...wholePulls(1)] },
  { name: 'Plain Bob Minor', note: '60 changes', about: 'plain hunting, with a dodge each time the treble leads.', rows: () => [...wholePulls(1), ...plainCourse(PLAIN_BOB_MINOR).slice(1), ...wholePulls(1)] },
];

type Heard = typeof SIX[number];
/** What a tower of this many bells plays: Rounds, Plain Hunt, then each method on all its bells. A course longer than
 *  120 changes plays its first lead only, and says so. */
const LONGEST = 120;
const heardCache = new Map<number, Heard[]>();
function heardFor(n: number): Heard[] {
  if (n === 6) return SIX;
  let h = heardCache.get(n);
  if (h) return h;
  const piece = (m: Method, about: string): Heard => {
    const course = plainCourse(m).slice(1);
    const whole = course.length <= LONGEST;
    const body = whole ? course : course.slice(0, m.pn.length);
    return { name: m.name, note: whole ? `${body.length} changes` : `the first lead, ${body.length} changes`, about, rows: () => [...wholePulls(1, n), ...body, ...(whole ? wholePulls(1, n) : [])] };
  };
  heardCache.set(n, h = [
    { name: 'Rounds', note: 'treble down to tenor', about: 'the bells in order, treble down to tenor.', rows: () => wholePulls(4, n) },
    piece(plainHunt(n), 'each bell hunts out to the back and home again.'),
    ...LIBRARY.filter((x) => x.method.bells === n).map((x) => piece(x.method, '')),
  ]);
  return h;
}
/** Seconds between bells: a little quicker as the bells grow in number, so a row does not drag. */
const beatFor = (n: number) => (n <= 6 ? BEAT : n <= 8 ? 0.5 : 0.42);

export function NotebookListen() {
  const [, redraw] = useState(0);
  // Another tower (?id=): the same page with a general ring of that many bells.
  const tid = hashQuery('id');
  const towers = useTowers();
  const trow = tid && tid !== HORTON_ID ? towers?.find((t) => t[0] === tid) : undefined;
  const n = trow ? Math.max(3, Math.min(12, trow[3])) : 6;
  const PIECES = heardFor(n);
  const ring = trow ? ringOf(n, false) : HORTON;
  const ringRef = useRef(ring);
  ringRef.current = ring;
  const st = useRef({ playing: -1, rows: [] as number[][], strikes: [] as Strike[], t0: 0, next: 0, sched: 0, row: 0, pos: -1, ctx: null as AudioContext | null, at0: 0 });
  const s = st.current;
  const stop = () => { s.playing = -1; void s.ctx?.close(); s.ctx = null; redraw((n) => n + 1); };
  const play = (i: number) => {
    if (s.playing === i) { stop(); return; }
    void s.ctx?.close();
    s.ctx = unlockedContext();
    s.rows = PIECES[i].rows();
    s.strikes = strikeTimes(s.rows, beatFor(n));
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
        if (when > s.ctx.currentTime - 0.05) ringBell(s.ctx, nominalHz(k.bell, nRef.current, ringRef.current.tenorHz), Math.max(when, s.ctx.currentTime), 0.4, ringRef.current.hum);
      }
      while (s.next < s.strikes.length && s.strikes[s.next].t <= t) { const k = s.strikes[s.next++]; s.row = k.row; s.pos = k.pos; changed = true; }
      if (s.next >= s.strikes.length && t > s.strikes[s.strikes.length - 1].t + 1.5) { stop(); return; }
      if (changed) redraw((n) => n + 1);
    }, 20);
    return () => { clearInterval(id); void s.ctx?.close(); };
  }, []);

  // On a phone, while a piece plays it is the only one listed, so its rows are on the same page as "tap to stop".
  const phone = isPhone(), many = PIECES.length > 4;
  const alone = s.playing >= 0 && phone;
  const first = Math.max(0, Math.min(s.row - 4, s.rows.length - 10));
  const shown = s.playing < 0 ? [] : s.rows.slice(first, first + 10);
  const notes = (
    <div class="nl-notes">
      {s.playing < 0
        ? (
          <div class="np-about">
            <p class="np-about-h">Tap a piece to hear the bells.</p>
            {PIECES.filter((p) => p.about).map((p) => <p><b>{p.name}:</b> {p.about}</p>)}
          </div>
        )
        : (
          <div class={`np-rows${n > 8 ? ' is-wide' : n > 6 ? ' is-mid' : ''}`} role="img" aria-label={`${PIECES[s.playing].name}, row by row`}>
            <p class="np-now">Now playing</p>
            <p class="np-rows-h">{PIECES[s.playing].name}</p>
            {shown.map((r, i) => (
              <p class={first + i === s.row ? 'is-now' : first + i < s.row ? 'is-done' : ''}>
                {r.map((b, j) => <span class={first + i === s.row && j === s.pos ? 'is-struck' : b === 1 ? 'is-treble' : ''}>{bellMark(b)}</span>)}
              </p>
            ))}
          </div>
        )}
    </div>
  );
  return (
    <Page name="Listen" parent={trow ? { to: towerHash(tid), label: trow[1] } : HOME} fresh={alone ? 'playing' : ''}>
      <section class="nb-left nl-left"><PageNav />{!phone && notes}</section>
      <section class="nb-right nl-right">
        <h1 class="np-title" tabIndex={-1}>Listen</h1>
        <p class="np-sub">{trow ? `${trow[3]} bells.` : 'Six bells. Tenor 8-0-23 in G sharp.'}</p>
        <Leaves on={!phone && many} class="is-pieces" sheetClass={`np-list${many ? ' is-many' : ''}`} label="Pieces to hear">
          {PIECES.map((p, i) => (alone && s.playing !== i ? null :
            <button type="button" class={`np-play${s.playing === i ? ' is-on' : ''}`} data-tap="control" aria-pressed={s.playing === i} onClick={() => play(i)}>
              <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="none" stroke="#2a4778" stroke-width="5" filter="url(#nb-rough)" />{s.playing === i ? <rect x="22" y="22" width="20" height="20" rx="2" fill="#2a4778" /> : <path d="M25 18 L47 32 L25 46 Z" fill="#2a4778" />}</svg>
              <span>{p.name}<small>{s.playing === i ? 'tap to stop' : p.note}</small></span>
            </button>
          ))}
        </Leaves>
        {phone && notes}
        <p class="np-pencil np-foot">{trow ? `A general ring of ${n}, made in code, not this tower's own bells.` : "Sound made in code for now, not Horton's own bells."}</p>
      </section>
    </Page>
  );
}

export const hashQuery = (k: string) => new URLSearchParams(location.hash.split('?')[1] ?? '').get(k) ?? '';
/** Something fetched once and kept. null while loading; there at once on every later page. */
function useOnce<T>(load: Kept<T>): T | null {
  const [v, set] = useState<T | null>(load.now);
  useEffect(() => { if (v) return; let live = true; void load().then((x) => { if (live) set(x); }); return () => { live = false; }; }, []);
  return v;
}
export const useTowers = () => useOnce(loadTowers);
export const useRecords = () => useOnce(loadRecords);

/** One church in a list. */
const TowerLine = ({ t, tick, note, home }: { t: TowerRow; tick: boolean; note: string; home?: boolean }) => (
  <button type="button" class="np-tower" data-tap="control" data-row={t[0]} onClick={go(towerHash(t[0]))}>
    <span>{tick && <span class="nb-tick" aria-label="You rang here.">✓</span>}{t[1]} <small>{home ? 'your home tower' : note}</small></span><small>{t[3]} bells</small><span aria-hidden="true" class="np-arrow">→</span>
  </button>
);

/** Every county in England, then the places beyond, each opening its churches. */
export function NotebookCounties() {
  const rows = useTowers();
  const counties = new Map<string, number>();
  const beyond = new Map<string, number>();
  for (const t of rows ?? []) { const m = t[6] ? beyond : counties; m.set(t[4], (m.get(t[4]) ?? 0) + 1); }
  usePlace(!!rows);
  const entry = ([c, n]: [string, number]) => (
    <button type="button" class="np-tower" data-tap="control" data-row={c} onClick={go(countyHash(c))}><span>{c}</span><small>{n}</small><span aria-hidden="true" class="np-arrow">→</span></button>
  );
  return (
    <Page name="Every county" parent={HOME}>
      <section class="nb-left">
        <PageNav />
        <h1 class="np-title np-title-s" tabIndex={-1}>Counties</h1>
        <p class="np-sub">England and beyond</p>
        {rows && <p class="np-pencil np-count">{rows.length.toLocaleString('en-GB')} towers with bells: {counties.size} English counties and {beyond.size} places beyond.</p>}
      </section>
      <section class="nb-right">
        <List label="Counties">
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {[...counties].map(entry)}
          {beyond.size > 0 && <p class="np-pencil np-head">Beyond England</p>}
          {[...beyond].sort((a, b) => a[0].localeCompare(b[0])).map(entry)}
        </List>
      </section>
    </Page>
  );
}

/** Every church he rang at, by county: the ones on record and the ones he has ticked himself. With a map of them. */
export function NotebookRang() {
  const rows = useTowers();
  const marks = rangIds();
  const mine = (rows ?? []).filter((t) => t[0] === HORTON_ID || isRang(marks, t[0], onRecord(t[0], t)));
  const counties = new Map<string, TowerRow[]>();
  for (const t of mine) counties.set(t[4], [...(counties.get(t[4]) ?? []), t]);
  const order = [...counties].sort((a, b) => Number(b[0] === 'Staffordshire') - Number(a[0] === 'Staffordshire') || a[0].localeCompare(b[0]));
  for (const [, list] of order) list.sort((a, b) => Number(b[0] === HORTON_ID) - Number(a[0] === HORTON_ID));
  usePlace(!!rows);
  return (
    <Page name="Towers you rang at" parent={HOME}>
      <section class="nb-left">
        <PageNav />
        <h1 class="np-title np-title-s np-title-xs np-title-rang" tabIndex={-1}>Towers you rang at</h1>
        {rows && <p class="np-pencil np-count">{mine.length} {mine.length === 1 ? 'church' : 'churches'} so far. To add one, open its page and tap "I rang here".</p>}
        <TowerMap ids={mine.map((t) => t[0])} />
      </section>
      <section class="nb-right">
        <List label="Towers you rang at">
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {order.map(([county, list]) => <>
            <h2 class="np-head">{county}</h2>
            {list.map((t) => <TowerLine t={t} tick home={t[0] === HORTON_ID} note={t[0] === FIRST_PEAL_TOWER ? 'your first peal' : ''} />)}
          </>)}
        </List>
      </section>
    </Page>
  );
}
/** The way to the towers near one church. Shown only where the church is on the maps. */
function NearEntry({ id }: { id: string }) {
  const where = useOnce(loadWhere);
  return where?.[id] ? <Entry to={`#/notebook-near?id=${id}`}>Towers near here</Entry> : null;
}
/** The dozen towers nearest one church, nearest first. */
export function NotebookNear() {
  const id = hashQuery('id') || HORTON_ID;
  const rows = useTowers();
  const where = useOnce(loadWhere);
  const marks = rangIds();
  const place = placeOf(rows, id);
  const byId = new Map((rows ?? []).map((t) => [t[0], t]));
  const near = where && rows ? nearest(where, id, 40).filter((x) => byId.has(x.id)).slice(0, 12) : [];
  usePlace(!!rows && !!where);
  return (
    <Page name="Towers near here" parent={{ to: `#/notebook-church?id=${id}`, label: place || 'The church' }}>
      <section class="nb-left">
        <PageNav />
        <h1 class="np-title np-title-s np-title-xs np-title-rang" tabIndex={-1}>Towers near {place || 'here'}</h1>
        {rows && where && <p class="np-pencil np-count">{near.length ? 'The nearest towers with bells, nearest first. Miles are as the crow flies.' : 'This tower is not on the map yet, so its neighbours cannot be listed.'}</p>}
        <TowerMap ids={[id, ...near.map((x) => x.id)]} label={`Map with ${place || 'this church'} and the towers near it marked`} tight />
      </section>
      <section class="nb-right">
        <List label={`Towers near ${place || 'here'}`}>
          {(!rows || !where) && <p class="np-pencil">Opening the list…</p>}
          {near.map((x) => { const t = byId.get(x.id)!; return <TowerLine t={t} tick={t[0] === HORTON_ID || isRang(marks, t[0], onRecord(t[0], t))} home={t[0] === HORTON_ID} note={milesWords(x.miles)} />; })}
        </List>
      </section>
    </Page>
  );
}
const FIRST_PEAL_TOWER = '11221';   // Norton in the Moors: records.json, 25 April 1959, "First peal"

/** An outline map with a dot at each tower, drawn just wide enough to hold them all. */
function TowerMap({ ids, label, tight }: { ids: string[]; label?: string; tight?: boolean }) {
  const where = useOnce(loadWhere);
  const dots = ids.map((id) => ({ id, at: where?.[id] })).filter((d) => d.at) as { id: string; at: [number, number] }[];
  const pad = 5;
  // Tight: just the dots, with a margin. Otherwise Staffordshire is always in the picture.
  const box = tight && dots.length ? [Infinity, Infinity, -Infinity, -Infinity] : staffsBox;
  let x0 = Math.min(box[0], ...dots.map((d) => d.at[0])) - pad, y0 = Math.min(box[1], ...dots.map((d) => d.at[1])) - pad;
  let x1 = Math.max(box[2], ...dots.map((d) => d.at[0])) + pad, y1 = Math.max(box[3], ...dots.map((d) => d.at[1])) + pad;
  if (tight) { const side = Math.max(x1 - x0, y1 - y0, 24), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x0 = cx - side / 2; x1 = cx + side / 2; y0 = cy - side / 2; y1 = cy + side / 2; }
  const size = Math.max(x1 - x0, y1 - y0);
  const home = where?.[HORTON_ID];
  return (
    <div class="np-dots">
      <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} role="img" aria-label={label ?? `Map with the ${ids.length} churches you rang at marked`}>
        {Object.values(regions).map((d) => <path d={d} fill="rgba(90,83,77,.04)" stroke="#8a8079" stroke-width={size / 320} stroke-linejoin="round" />)}
        <path d={staffs} fill="rgba(90,83,77,.1)" stroke="#3b352d" stroke-width={size / 170} stroke-linejoin="round" />
        {dots.map((d) => <circle cx={d.at[0]} cy={d.at[1]} r={size / (d.id === (tight ? ids[0] : HORTON_ID) ? 48 : 72)} fill={d.id === (tight ? ids[0] : HORTON_ID) ? '#1d1916' : tight ? '#5a534d' : '#8a6a1a'} stroke="#f3ead7" stroke-width={size / 400} />)}
        {home && <text x={home[0] - size / 34} y={home[1] + size / 70} text-anchor="end" font-size={size / 13} fill="#1d1916" stroke="#f2e4d9" stroke-width={size / 60} stroke-linejoin="round" paint-order="stroke">Horton</text>}
      </svg>
    </div>
  );
}

/** Find a church by name: tap a letter, or type. No typing is needed. */
export function NotebookFind() {
  const rows = useTowers();
  const [q, setQ] = useKept('q', hashQuery('q'));
  const want = q.trim().toLowerCase();
  const marks = rangIds();
  const found = !rows || !want ? [] : rows.filter((t) => (want.length <= 2 ? t[1].toLowerCase().startsWith(want) : t[1].toLowerCase().includes(want)))
    .sort((a, b) => Number(b[1].toLowerCase().startsWith(want)) - Number(a[1].toLowerCase().startsWith(want)) || a[1].localeCompare(b[1]) || a[4].localeCompare(b[4]));
  const shown = found.slice(0, want.length <= 2 ? 1000 : 300);   // a whole letter is shown in full
  // Some letters begin hundreds of names, so the second letter can be tapped too.
  const letter = want.length <= 2 ? want[0] ?? '' : '';
  const second = letter ? [...new Set((rows ?? []).filter((t) => t[1].toLowerCase().startsWith(letter)).map((t) => t[1][1]?.toLowerCase() ?? ''))].filter((c) => /[a-z]/.test(c)).sort() : [];
  const phone = isPhone();
  // On a phone the names start on the page after the letters: turn to it once they are drawn.
  const [asked, setAsked] = useState(0);
  const pick = (v: string) => { setQ(v); setAsked(asked + 1); };
  useEffect(() => { if (asked && phone) turnTo('found'); }, [asked]);
  const narrow = second.length > 1 && (
    <div class="np-second" role="group" aria-label="Second letter">
      {second.map((c) => <button type="button" class={`np-letter${want === letter + c ? ' is-on' : ''}`} data-tap="control" aria-pressed={want === letter + c} onClick={() => pick(letter.toUpperCase() + c)}>{letter.toUpperCase() + c}</button>)}
    </div>
  );
  usePlace(!!rows);
  return (
    <Page name={want ? 'Your search' : 'Find a church'} parent={HOME} start="Letters" fresh={want}>
      <section class="nb-left">
        <PageNav />
        <h1 class="np-title np-title-s np-title-xs" tabIndex={-1}>Find a church</h1>
        <label class="np-find"><span>Name</span><input type="text" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} autocomplete="off" autocapitalize="words" spellcheck={false} enterkeyhint="search" onKeyDown={(e) => { if (e.key === 'Enter') { (e.target as HTMLInputElement).blur(); setAsked(asked + 1); } }} /></label>
        <div class="np-letters" role="group" aria-label="First letter">
          {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => <button type="button" class={`np-letter${letter === l.toLowerCase() ? ' is-on' : ''}`} data-tap="control" aria-pressed={letter === l.toLowerCase()} onClick={() => pick(l)}>{l}</button>)}
        </div>
        {!phone && narrow}
      </section>
      <section class="nb-right">
        <List label="Churches found" live fresh={want}>
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {phone && want && <div class="np-over" data-row="found">{narrow}</div>}
          {rows && !want && <p class="np-pencil">Tap a letter, or type a name.</p>}
          {rows && want && !found.length && <p class="np-pencil">No church by that name in the list yet.</p>}
          {found.length > 0 && <p class="np-pencil np-found">{found.length.toLocaleString('en-GB')} {found.length === 1 ? 'church' : 'churches'}{found.length > shown.length ? `, first ${shown.length} shown. Type more of the name.` : ''}</p>}
          {shown.map((t) => <TowerLine t={t} tick={t[0] === HORTON_ID || isRang(marks, t[0], onRecord(t[0], t))} home={t[0] === HORTON_ID} note={`${fullDedication(t[2])}, ${t[4]}`} />)}
        </List>
      </section>
    </Page>
  );
}

/** The churches of one county, the ones he rang at first. */
export function NotebookChurches({ county }: { county: string }) {
  const rows = useTowers();
  const marks = rangIds();
  const here = (rows ?? []).filter((t) => t[4] === county);
  const his = here.filter((t) => t[0] === HORTON_ID || isRang(marks, t[0], onRecord(t[0], t))).sort((a, b) => Number(b[0] === HORTON_ID) - Number(a[0] === HORTON_ID));
  const rest = here.filter((t) => !his.includes(t));
  const long = here.length > 40;   // more than a few turns of the page: letters to turn straight to
  usePlace(!!rows);
  if (rows?.length && !here.length) { redirect('#/notebook-counties'); return null; }
  return (
    <Page name={county} parent={COUNTIES} start={long ? 'Letters' : undefined}>
      <section class="nb-left">
        <PageNav />
        <h1 class={`np-title np-title-s${county.length > 9 ? ' np-title-xs' : ''}${county.length > 14 ? ' np-title-xxs' : ''}`} tabIndex={-1}>{county}</h1>
        {rows && <p class="np-pencil np-count">{here.length} {here.length === 1 ? 'church' : 'churches'} with bells.{his.length > 0 && ` You rang at ${his.length}.`}</p>}
        <div class="np-links">
          {his.length > 0 && <Entry to="#/notebook-rang">Towers you rang at</Entry>}
          <Entry to="#/notebook-counties">Every county</Entry>
        </div>
        {long && <><h2 class="np-head">Turn to a letter</h2><Letters names={rest.map((t) => [t[1], t[0]])} turnTo={turnTo} /></>}
      </section>
      <section class="nb-right">
        <List label={`Churches in ${county}`}>
          {!rows && <p class="np-pencil">Opening the list…</p>}
          {his.length > 0 && <h2 class="np-head">Where you rang</h2>}
          {his.map((t) => <TowerLine t={t} tick home={t[0] === HORTON_ID} note={fullDedication(t[2])} />)}
          {his.length > 0 && rest.length > 0 && <h2 class="np-head">The other churches</h2>}
          {rest.map((t) => <TowerLine t={t} tick={false} note={fullDedication(t[2])} />)}
        </List>
      </section>
    </Page>
  );
}

/** A line in Contents, or a way on from a page. */
export const Entry = ({ to, tap, home, children }: { to?: string; tap?: () => void; home?: boolean; children: preact.ComponentChildren }) => (
  <button type="button" class={`np-entry${home ? ' is-home' : ''}`} data-tap="control" onClick={tap ?? go(to!)}>{home && <House />}<span>{children}</span><span aria-hidden="true" class="np-arrow">→</span></button>
);

/** One church: its real photograph where there is one, the facts on record, and its history. */
function ChurchOf() {
  const id = hashQuery('id');
  const rows = useTowers();
  const mine = towerById(id);
  const row = rows?.find((x) => x[0] === id);
  if (!mine && rows?.length && !row) { redirect('#/notebook-counties'); return null; }
  const t = mine ? { place: mine.place, dedication: mine.dedication, bells: mine.bells, county: 'Staffordshire' }
    : row ? { place: row[1], dedication: fullDedication(row[2]), bells: row[3], county: row[4] } : null;
  if (!t) return <Page name="" parent={COUNTIES}><section class="nb-left"><PageNav /><p class="np-pencil">Opening…</p></section></Page>;
  return (
    <ChurchBook id={id} place={t.place} parent={{ to: towerHash(id), label: t.place }} plate={<ChurchPlate id={id} alt={`${t.dedication}, ${t.place}`} />}>
        <h1 class={`np-title np-title-s${t.place.length > 9 ? ' np-title-xs' : ''}${t.place.length > 14 ? ' np-title-xxs' : ''}`} tabIndex={-1}>{t.place}</h1>
        <dl class="nb-facts">
          <div><dt>Bells</dt><dd>{t.bells}</dd></div>
        </dl>
    </ChurchBook>
  );
}

export const placeOf = (rows: TowerRow[] | null, id: string) => (id === HORTON_ID ? 'Horton' : rows?.find((t) => t[0] === id)?.[1] ?? '');

// Real photographs of churches, keyed by Dove tower id (public/photos.json, built by scripts/build-photos.mjs).

/**
 * The church's plate. With a photograph on the list it shows the photograph and its credit; with none, or if the
 * picture will not load, it shows the plain plate exactly as before. Never a broken picture or an empty box.
 */
export function ChurchPlate({ id, alt }: { id: string; alt: string }) {
  const all = useOnce(loadPhotos);
  const [bad, setBad] = useState(false);
  const [shown, setShown] = useState(false);
  const photo: Photo | null = (!bad && all?.[id]) || null;
  if (!all) return <figure class="nb-plate np-empty"><div /></figure>;   // the list of photographs is still on its way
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
          <img src={photoSrc(photo)} alt={alt} width={photo.w} height={photo.h} loading="lazy" decoding="async" class={shown ? 'is-in' : ''} onLoad={() => setShown(true)} onError={() => setBad(true)} />
        </div>
        <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
      </figure>
      <a class="np-credit" data-tap="control" href={photo.page} target="_blank" rel="noopener noreferrer">Photo: {photo.artist}, {photo.licence}</a>
    </div>
  );
}

// History of each church and its place, from English Wikipedia. public/history.json (built by tools/match-history.py)
// names, for each Dove tower, the article on its church and the article on its place, only where both the name and the
// location agree. The opening section is Wikipedia's own words, shown with its title, a link and the licence. Nothing is
// written by us. The words are held in the app (public/stories, from tools/fetch-history.py), so a page does not depend
// on Wikipedia answering; an article not collected yet is asked for when the page opens.
type Story = { title: string; paras: string[]; url: string };
type Held = [title: string, url: string, text: string] | 0;
const told = new Map<string, Story>();   // the ones that have arrived
/** Wikipedia's plain text drops the pronunciations but leaves their brackets: "Truro ( ; Cornish: Truru)". */
export const tidy = (s: string) => s.replace(/\(\s*[;,]\s*/g, '(').replace(/\s*\(\s*\)/g, '');
const asStory = (title: string, url: string, text: string): Story | null => {
  const paras = tidy(text).split('\n').map((x) => x.trim()).filter((x) => x.length > 30);
  return paras.length ? { title, paras, url: url || 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')) } : null;
};
/** Asks Wikipedia. No referrer or cookies are sent. Throws if it does not answer, or refuses. */
async function ask<T>(path: string): Promise<T> {
  const r = await fetch('https://en.wikipedia.org/' + path, { referrerPolicy: 'no-referrer', credentials: 'omit', signal: AbortSignal.timeout?.(10000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json() as Promise<T>;
}
/** An article's opening section, or its first paragraph when Wikipedia is too busy to give the whole of it. */
async function story(title: string): Promise<Story | null> {
  const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1', prop: 'extracts|info', inprop: 'url', exintro: '1', explaintext: '1', titles: title });
  try {
    const pg = (await ask<{ query?: { pages?: { title: string; extract?: string; fullurl?: string }[] } }>('w/api.php?' + q)).query?.pages?.[0];
    return pg ? asStory(pg.title, pg.fullurl ?? '', pg.extract ?? '') : null;
  } catch {
    const s = await ask<{ title: string; extract?: string }>('api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')));
    return asStory(s.title, '', s.extract ?? '');
  }
}
/** What is known of a church and its place. failed: something is written about them, but it could not be had just now. */
async function tell(id: string, titles: [string, string]): Promise<{ found: (Story | null)[]; failed: boolean }> {
  let failed = false;
  const held = await fetch(`${import.meta.env.BASE_URL}stories/${id.slice(-2)}.json`).then((r) => (r.ok ? r.json() as Promise<Record<string, [Held, Held]>> : {} as Record<string, [Held, Held]>)).catch(() => ({} as Record<string, [Held, Held]>));
  const found = await Promise.all(titles.map(async (title, i) => {
    if (!title) return null;
    const had = told.get(title);
    if (had) return had;
    const h = held[id]?.[i];
    try {
      const s = h ? asStory(...h) : await story(title);
      if (s) told.set(title, s);
      return s;
    } catch { failed = true; return null; }
  }));
  return { found, failed };
}
type Block = { k: 'h' | 'p'; t: string } | { k: 'c'; t: string; url: string };
/** The history as blocks: the church's paragraphs, then the place's under its name, each ending in its credit. */
function blocksOf(c: Story | null, t: Story | null, place: string): Block[] | null {
  const out: Block[] = [];
  const add = (st: Story, head: string) => {
    if (head) out.push({ k: 'h', t: head });
    for (const x of st.paras) out.push({ k: 'p', t: x });
    out.push({ k: 'c', t: `From Wikipedia, "${st.title}"`, url: st.url });
  };
  if (c) add(c, '');
  if (t) add(t, place);
  return out.length ? out : null;
}
type Telling = { blocks: Block[] | null; state: 'wait' | 'done' | 'failed'; none: boolean; again: () => void };
function useBlocks(id: string, place: string): Telling {
  const all = useOnce(loadHistory);
  const h = all?.[id];
  const [blocks, setBlocks] = useState<Block[] | null>(() => (h?.every((x) => !x || told.has(x)) ? blocksOf(told.get(h[0]) ?? null, told.get(h[1]) ?? null, place) : null));
  const [state, setState] = useState<Telling['state']>(blocks ? 'done' : 'wait');
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!h || blocks) return;
    let live = true;
    setState('wait');
    void tell(id, h).then(({ found: [c, t], failed }) => { if (live) { const b = blocksOf(c, t, place); setBlocks(b); setState(failed && !b ? 'failed' : 'done'); } });
    return () => { live = false; };
  }, [h, place, tries]);
  // none: nothing has been written about this church or its place, so there is no history to wait for.
  return { blocks, state, none: !!all && !h?.some(Boolean), again: () => setTries(tries + 1) };
}

const Blocks = ({ list }: { list: Block[] }) => (
  <>
    {list.map((b, i) => (b.k === 'h' ? <h2 key={i} class="np-th">{b.t}</h2>
      : b.k === 'p' ? <p key={i}>{b.t}</p>
      : <a key={i} class="np-tc" data-tap="control" href={(b as { url: string }).url} target="_blank" rel="noopener noreferrer">{b.t}. CC BY-SA 4.0</a>))}
  </>
);

type Size = { w: number; h: number };
/** Fill pages of the given sizes with the blocks, a sentence at a time, measuring in a hidden page of the same style. */
function paginate(blocks: Block[], sizes: { start: Size; left: Size; right: Size }, probe: HTMLDivElement): Block[][] {
  const pages: Block[][] = [];
  let page: Block[] = [];
  // Page 0 is the space under the photograph, on the left; after it the pages go right, left, right, left.
  const size = () => (pages.length === 0 ? sizes.start : pages.length % 2 ? sizes.right : sizes.left);
  // Where the space under the photograph is too small for a line, it is left empty and the history starts on the right.
  const mayLeave = () => page.length > 0 || pages.length === 0;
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
      if (mayLeave() && !fits([...page, ...keep])) next();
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
      if (lo === 0 && !mayLeave()) lo = 1; // a page too small for one word still takes one, so nothing is lost
      if (lo > 0) page.push({ k: 'p', t: words.slice(from, from + lo).join(' ') });
      from += lo;
      if (from < words.length) next();
    }
  }
  if (page.length) pages.push(page);
  return pages;
}

/**
 * A church page: its name, the facts, the photograph and the start of the history down the left page, carrying on down
 * the right. "Turn the page" turns a paper leaf over the spine onto the next two pages. On an upright phone the whole
 * history simply follows the photo. A church with no history has its photograph, larger, on the right page instead.
 */
const cutPages = new Map<string, Block[][]>();   // pages already measured, so a church he comes back to opens where he left it
function ChurchBook({ id, place, parent, plate, children }: { id: string; place: string; parent: Parent; plate: preact.ComponentChildren; children: preact.ComponentChildren }) {
  document.documentElement.dataset.skin = 'notebook';
  namePage(place);
  const { blocks, state, none, again } = useBlocks(id, place);
  const phone = isPhone();
  const startRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<Block[][] | null>(() => (!phone && blocks && cutPages.get(id)) || null);
  const [spread, setSpread] = useKept('spread', 0);
  const [leaf, setLeaf] = useState<{ dir: 1 | -1; list: Block[]; n: number } | null>(null);
  const [, bump] = useState(0);
  useEffect(() => {
    if (phone || !blocks) { setPages(null); return; }
    let live = true;
    // Measure only once the handwriting itself has loaded, or the pages are cut for the wrong letters.
    const run = () => void Promise.all([document.fonts.load('700 31px Caveat'), document.fonts.load('700 44px Caveat')]).then(() => document.fonts.ready).then(() => {
      const s0 = startRef.current, l = leftRef.current, r = rightRef.current, pr = probeRef.current;
      if (!live || !s0 || !l || !r || !pr) return;
      const pg = paginate(blocks, { start: { w: s0.clientWidth, h: s0.clientHeight }, left: { w: l.clientWidth, h: l.clientHeight }, right: { w: r.clientWidth, h: r.clientHeight } }, pr); cutPages.set(id, pg); setPages(pg);
    });
    run();
    const ro = new ResizeObserver(run);
    if (startRef.current) ro.observe(startRef.current);
    return () => { live = false; ro.disconnect(); };
  }, [blocks, phone]);
  useEffect(() => { const f = () => bump((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const spreads = pages ? Math.max(1, Math.ceil(pages.length / 2)) : 1;
  useEffect(() => { if (pages && spread > spreads - 1) setSpread(spreads - 1); }, [pages]);
  const pageAt = (s: number, side: 0 | 1) => pages?.[s * 2 + side] ?? [];
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const turn = (dir: 1 | -1) => {
    const from = spread;
    const list = pageAt(from, dir === 1 ? 1 : 0);
    setSpread(from + dir);
    if (!still) setLeaf({ dir, list, n: Date.now() });
  };
  const turnBtn = (dir: 1 | -1) => <TurnButton dir={dir} turn={() => turn(dir)} />;
  return (
    <div class="nb np" style={`background-image:url(${B}paper.jpg)`}>
      <Defs />
      {phone && <TopNav parent={parent} />}
      <Leaves on={phone} class="is-page">
        <section class="nb-left np-flow np-church">
          {!phone && <TopNav parent={parent} />}
          {children}
          {!none && plate}
          {blocks && !phone && <div class="np-text np-text-start" ref={startRef}>{pages && <Blocks list={pages[0]} />}</div>}
        </section>
        <section class="nb-right np-flow">
          {none && plate}
          {blocks && (phone
            ? <div class="np-text np-text-all"><Blocks list={blocks} /></div>
            : <div class="np-text np-text-next"><Blocks list={pageAt(0, 1)} /></div>)}
          {state === 'failed' && (
            <div class="np-untold" role="status">
              <p>The history of {place} could not be fetched just now.</p>
              <button type="button" class="np-turn is-prev" data-tap="control" onClick={again}>Try again</button>
            </div>
          )}
          {/* The way to the towers nearby shares the foot of the page with the turn. */}
          <div class="np-foots"><NearEntry id={id} />{!phone && blocks && spreads > 1 && spread === 0 && turnBtn(1)}</div>
        </section>
      </Leaves>
      {/* The spread used to measure page sizes, and the hidden page used to measure text. */}
      <div class="np-spread is-ghost" aria-hidden="true">
        <section class="nb-left"><TopNav parent={parent} /><div class="np-text" ref={leftRef} /><span class="np-turn-gap" /></section>
        <section class="nb-right"><div class="np-text" ref={rightRef} /><span class="np-turn-gap" /></section>
        <div class="np-text np-probe" ref={probeRef} />
      </div>
      {spread > 0 && pages && (
        <div class="np-spread" style={`background-image:url(${B}paper.jpg)`} key={spread}>
          <section class="nb-left">
            <TopNav parent={parent} />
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
          <div class="np-text"><Blocks list={leaf.list} /></div>
        </div>
      )}
    </div>
  );
}

export function NotebookChurch() {
  const other = hashQuery('id');
  if (other && other !== HORTON_ID) return <ChurchOf key={other} />;
  return (
    <ChurchBook id={HORTON_ID} place="Horton" parent={HOME} plate={<ChurchPlate id={HORTON_ID} alt="St Michael and All Angels, Horton" />}>
        <h1 class="np-title np-title-s" tabIndex={-1}>The church</h1>
        <dl class="nb-facts">
          <div><dt>Bells</dt><dd>6</dd></div>
          <div><dt>Tenor</dt><dd>8-0-23</dd></div>
          <div><dt>Note</dt><dd>G sharp</dd></div>
        </dl>
    </ChurchBook>
  );
}

/** Contents: three short groups, all on one page. */
export function NotebookContents() {
  const [x0, y0, x1, y1] = ukBox;
  const [looking, setLooking] = useState(false);
  const somewhere = () => {
    if (looking) return;
    setLooking(true);
    const here = location.hash;
    void somewhereNew().then((id) => { setLooking(false); if (id && location.hash === here) location.hash = `#/notebook-tower?id=${id}&new=1`; });
  };
  return (
    <Page name="Contents" parent={HOME} contents={false}>
      <section class="nb-left">
        <PageNav />
        <h1 class="np-title np-title-s np-title-toc" tabIndex={-1}>Contents</h1>
        <div class="np-toc">
          <div>
          <h2 class="np-head">Ring</h2>
          <Entry to="#/notebook" home>Horton <small>your home tower</small></Entry>
          <Entry tap={() => { handOver(unlockedContext()); location.hash = '#/notebook-chamber?lesson=1'; }}>First lesson <small>new to ringing</small></Entry>
          <h2 class="np-head">Your ringing</h2>
          <Entry to="#/notebook-records">All your record boards</Entry>
          <Entry to="#/notebook-rang">Towers you rang at</Entry>
          </div>
          <div>
          <h2 class="np-head">Churches</h2>
          <Entry to="#/notebook-find">Find a church</Entry>
          <Entry to="#/notebook-counties">Every county</Entry>
          <Entry tap={somewhere}>Somewhere new</Entry>
          </div>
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
