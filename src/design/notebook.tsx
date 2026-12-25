// Old notebook concept: Horton's page as a ringer's well-used notebook. Exploration only.
import '@fontsource/caveat/700.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Leaves } from './turn';
import { TopNav, go, goToRoom, namePage, redirect, useBack, useEscape, useLayers } from './nav';
import { LEAD_IN, bellMark, plainHunt, LESSON_ROWS, effortFor, missBreaksStay, nominalHz, plainCourse, ringBell, ringFor, ringRows, ropeSlap, rounds, sayBritish, standRow, stayCrack, strikeTimes, type Method, type Strike } from './ringing';
import { methodsFor, touchFor, type Touch } from './methods';
import { HORTON_ID, countyHash, firstPeal, fullDedication, isPeal, isRang, loadHistory, loadPhotos, loadRecords, loadTowers, onRecord, photoSrc, rangIds, somewhereNew, toggleRang, type TowerRow } from './towers';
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
export const House = () => (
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
const Row = ({ img, w, label, to }: { img: string; w: number; label: string; to: string }) => (
  <button type="button" class="nb-row" data-tap="control" onClick={go(to)}>
    <span class="nb-pic"><img src={B + img} alt="" style={`width:${w}%`} /></span>
    <span>{label}</span>
    <span class="nb-go-arrow" aria-hidden="true">→</span>
  </button>
);

// A row of little pencil bells, one per bell in the tower.
const Bells = ({ n }: { n: number }) => (
  <svg class="nb-bells" viewBox={`0 0 ${n * 30 + 4} 34`} aria-hidden="true">
    <g fill="none" stroke="#4a4541" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" filter="url(#nb-doodle)">
      {Array.from({ length: n }, (_, i) => (
        <g transform={`translate(${i * 30 + 3} ${i % 2})`}>
          <path d="M5 26c1-6 2-12 4-16 2-5 8-5 10 0 2 4 3 10 4 16z" />
          <path d="M3 26c7 1 15 1 22 0" />
          <path d="M14 27c-1 2 1 4 2 2" />
          <path d="M13 6c0-2 2-2 2 0" />
        </g>
      ))}
    </g>
  </svg>
);

/** The painted room that stands for a tower of this many bells: village, town or city. */
export const roomFor = (bells: number) => `room-${bells <= 6 ? 6 : bells <= 8 ? 8 : 12}.jpg`;

/** A tower's page. With no id it is Horton, his home tower; with a Dove id it is that tower, laid out the same way.
 *  Every fact comes from the tower list and his BellBoard records; where there is nothing on record the line is left out. */
export function Notebook({ id = '' }: { id?: string }) {
  document.documentElement.dataset.skin = 'notebook';
  const home = !id || id === HORTON_ID;
  const tid = home ? HORTON_ID : id;
  // What has already been fetched is there from the first moment; the rest fills in as it comes.
  const [, redraw] = useState(0);
  const [bad, setBad] = useState(false);
  const [looking, setLooking] = useState(false);
  useEffect(() => {
    let live = true;
    for (const load of [loadTowers, loadRecords, loadPhotos, loadHistory]) if (!load.now()) void load().then(() => { if (live) redraw((n) => n + 1); });
    return () => { live = false; };
  }, []);
  const rows = loadTowers.now(), photos = loadPhotos.now(), all = loadRecords.now(), history = loadHistory.now();
  const row = home ? undefined : rows?.find((x) => x[0] === id);
  if (!home && rows && !row) { redirect('#/notebook-counties'); return null; }
  const photo = (!bad && photos?.[tid]) || null;
  const place = home ? 'Horton' : row?.[1] ?? '';
  const dedication = home ? 'St Michael and All Angels' : row ? fullDedication(row[2]) : '';
  const bells = home ? 6 : row?.[3] ?? 0;
  const county = home ? 'Staffordshire' : row?.[4] ?? '';
  namePage(place);
  const record = onRecord(tid, row);
  const rang = home || (!!row && isRang(rangIds(), id, record));
  const recs = (all ?? []).filter((x) => x.tower === tid);
  const peals = recs.some(isPeal);
  const first = firstPeal(all);
  const q = home ? '' : `?id=${id}`;
  const enter = bells >= 3 && bells <= 12 ? (home ? '#/notebook-chamber' : `#/notebook-chamber?tower=${id}`) : '';
  const another = param('new', '') === '1';
  const somewhere = () => {
    if (looking) return;
    setLooking(true);
    const here = location.hash;
    void somewhereNew().then((next) => { setLooking(false); if (next && location.hash === here) location.hash = `#/notebook-tower?id=${next}&new=1`; });
  };
  const phone = isPhone();
  const parent = { to: countyHash(county || 'Staffordshire'), label: county || 'Every county' };
  // "Look to" follows his bells and his tick on a phone or an upright iPad, and sits under the picture on the open book.
  const lookTo = enter
    ? (
      <button type="button" class="nb-go" onClick={() => goToRoom(enter)} data-tap="control" aria-label="Look to. Enter the ringing chamber">
        <img class="nb-ink" src={B + 'shade.svg'} alt="" />
        <img class="nb-sally" src={B + 'sally.svg'} alt="" />
        <span class="nb-go-t">Look to</span>
      </button>
    )
    : bells > 0 && <p class="nb-soon">Ringing on {bells} bells is to come.</p>;
  return (
    <div class="nb nt" style={`background-image:url(${B}paper.jpg)`}>
      <Defs />
      {phone && <TopNav parent={parent} />}
      <Leaves on={phone} class="is-page">
      <section class="nb-left">
        {!phone && <TopNav parent={parent} />}
        {place.length <= 8
          ? (
            <h1 class="nb-title" tabIndex={-1} aria-label={place}>
              <svg viewBox="0 0 430 134" aria-hidden="true">
                <text x="14" y="112" style="font-feature-settings:&quot;calt&quot; 0" fill="#1d1916">{place}</text>
              </svg>
            </h1>
          )
          : <h1 class={`nb-title nb-title-long${place.length > 16 ? ' is-xl' : ''}`} tabIndex={-1}>{place}</h1>}
        <p class="nb-ded">{dedication}</p>
        {/* Plain facts are pencil notes with a doodle: nothing here looks tappable. */}
        {bells > 0 && <p class="nb-info"><Bells n={bells} /> {bells} bells</p>}
        {home && <p class="nb-info nb-mine"><span class="nb-tick" aria-hidden="true">✓</span> You've rung peals here</p>}
        {!home && row && (
          <button type="button" class={`np-rang${rang ? ' is-on' : ''}`} data-tap="control" aria-pressed={rang} onClick={() => { toggleRang(id, record); redraw((n) => n + 1); }}>
            {rang ? <><span class="nb-tick" key="t" aria-hidden="true">✓</span> <span>{peals ? "You've rung peals here" : 'You rang here'} <small>tap to take it off</small></span></> : 'I rang here'}
          </button>
        )}
        {phone && lookTo}
        <Row img="bell.png" w={74} label="Listen to the bells" to={`#/notebook-listen${q}`} />
        {recs.length > 0 && <Row img="board.png" w={78} label="Read the record boards" to={`#/notebook-records?id=${tid}`} />}
        {(!history || history[tid]) && <Row img="church.png" w={100} label="See the church" to={`#/notebook-church${q}`} />}
        {another
          ? <button type="button" class="nb-foot" data-tap="control" onClick={somewhere}>Another church <span aria-hidden="true">→</span></button>
          : first && first.tower === tid
            ? <button type="button" class="nb-foot" data-tap="control" onClick={go(`#/notebook-boards?p=${first.id}`)}>Your first peal, {first.date.slice(0, 4)} <span aria-hidden="true">→</span></button>
            : county && <button type="button" class="nb-foot" data-tap="control" onClick={go(countyHash(county))}>More churches in {county} <span aria-hidden="true">→</span></button>}
      </section>
      <section class="nb-right">
        {home && <p class="nb-mark"><House /> Home tower</p>}
        <figure class={`nb-plate${photo ? ' has-photo' : ''}`}>
          {/* The church itself where there is a photograph; a painted room where there is none. Blank paper until that is known. */}
          {photo
            ? <img key="photo" class="nb-plate-photo" src={photoSrc(photo)} alt={`${dedication}, ${place}`} onError={() => setBad(true)} />
            : photos ? <img key="room" src={B + roomFor(bells || 6)} alt={home ? 'The ringing chamber' : 'A painted ringing chamber'} /> : <div class="nb-plate-wait" />}
          <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
          {photo && <a class="nb-plate-credit" data-tap="control" href={photo.page} target="_blank" rel="noopener noreferrer">Photo: {photo.artist}, {photo.licence}</a>}
        </figure>
        {!phone && lookTo}
      </section>
      </Leaves>
    </div>
  );
}

// The ringing chamber in the notebook look: the painted room, six ropes to choose from, handwritten controls.
// Ropes hang in a ring seen from the door: 1 (treble) front right, going clockwise, 6 (tenor) front left.
const ROPES_WIDE = [{n:1,x:20,top:4,s:1},{n:2,x:31.5,top:9,s:.74},{n:3,x:41,top:11,s:.66},{n:4,x:50.5,top:11,s:.66},{n:5,x:60,top:9,s:.74},{n:6,x:71,top:4,s:1}];
// An upright phone: the same ring, spread across the full width and drawn smaller (see the phone rules in notebook.css).
const ROPES_PHONE = [{n:1,x:9,top:10,s:1},{n:2,x:25,top:13,s:.8},{n:3,x:41.5,top:14.5,s:.72},{n:4,x:58.5,top:14.5,s:.72},{n:5,x:75,top:13,s:.8},{n:6,x:91,top:10,s:1}];
export const isPhone = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 1100px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)').matches;
export const isShort = () => typeof matchMedia !== 'undefined' && matchMedia('(max-height: 500px) and (orientation: landscape)').matches;
// Sideways phone: the six ropes spread across the left two thirds, clear of the line board on the right.
const ROPES_SHORT = [{n:1,x:8,top:13,s:1},{n:2,x:19,top:16,s:.85},{n:3,x:30,top:18,s:.78},{n:4,x:41,top:18,s:.78},{n:5,x:52,top:16,s:.85},{n:6,x:63,top:13,s:1}];
type Rope = { n: number; x: number; top: number; s: number };
/** Where each rope hangs. Six keeps the hand-set ring above; other numbers are spread on the same arc, drawn smaller as they grow. */
/** Width of one column on the line board, by number of bells. */
const cellW = (bells: number) => (isPhone() ? (bells > 10 ? 20 : 22) : bells > 8 ? 26 : 30);
function ropesFor(bells: number): Rope[] {
  const six = isShort() ? ROPES_SHORT : isPhone() ? ROPES_PHONE : ROPES_WIDE;
  if (bells === 6) return six;
  const down = isPhone() && !isShort() ? 4 : 0; // an upright phone: clear of the words above
  const [x0, x1] = [six[0].x, six[5].x], [t0, t1] = [six[0].top + down, six[2].top + down], sMid = six[2].s;
  const grow = Math.max(0, bells - 6), k = Math.min(1.15, (6 / bells) ** 0.62);
  // The line board hangs on the right (not on an upright phone): the last rope must stay clear of it.
  const board = cellW(bells) * bells + 70, clear = isShort() ? 100 - (board / 844) * 100 - 3 : 100 - (board / 1180) * 100 - 6;
  const left = Math.max(isPhone() ? 5 : 6, x0 - grow * 2.2), right = isPhone() && !isShort() ? Math.min(93, x1 + grow * 0.6) : Math.min(clear, x1 + grow * 0.6);
  return Array.from({ length: bells }, (_, i) => {
    const u = bells === 1 ? 0.5 : i / (bells - 1), d = Math.sin(Math.PI * u) ** 0.8;
    return { n: i + 1, x: Math.round((left + (right - left) * u) * 10) / 10, top: Math.round((t0 + (t1 - t0) * d) * 10) / 10, s: Math.round((1 - (1 - sMid) * d) * k * 100) / 100 };
  });
}
const param = (k: string, d: string) => new URLSearchParams(location.hash.split('?')[1] ?? '').get(k) ?? d;

// Three ways to dress the chamber's controls, chosen with ?ui=
//  a: oak boards hung in the room   b: the room as a plate on the notebook page, notes in the margins   c: bare writing on the painting
// What the room remembers between visits: how he likes to ring, and the method for each number of bells, by name.
// Never the rope: he always takes his own.
type RoomSettings = { speed: number; tailOnly: boolean; prompts: boolean; follow: boolean; practice: boolean; methods: Record<string, [name: string, calls: number]> };
const ROOM_KEY = 'ringers-guide.room';
const ROOM: RoomSettings = { speed: 1, tailOnly: false, prompts: true, follow: true, practice: false, methods: {} };
function roomSettings(): RoomSettings {
  try {
    const v = JSON.parse(localStorage.getItem(ROOM_KEY) ?? '{}') as Partial<RoomSettings>;
    return { ...ROOM, ...v, speed: SPEEDS[v.speed ?? 1] ? v.speed ?? 1 : 1, methods: v.methods && typeof v.methods === 'object' ? v.methods : {} };
  } catch { return ROOM; }
}

// Sound may only start from a tap. "First lesson" in Contents is that tap, so it hands its sound on to the room.
let handed: AudioContext | null = null;
export const handOver = (ctx: AudioContext): void => { handed = ctx; };

export function NotebookChamber() {
  document.documentElement.dataset.skin = 'notebook';
  namePage('The ringing room');
  const [given] = useState(() => { const ctx = param('lesson', '0') === '1' ? handed : null; handed = null; return ctx; });
  const [mine, setMine] = useState(given ? 2 : 0);
  const [ring, setRing] = useState<AudioContext | null>(given);
  const [picking, setPicking] = useState(false);
  const [setting, setSetting] = useState(false);
  const [lesson, setLesson] = useState(!!given);
  const [tries, setTries] = useState(0);
  const [room, setRoom] = useState(roomSettings);
  const change = (v: Partial<RoomSettings>) => { const next = { ...room, ...v }; setRoom(next); try { localStorage.setItem(ROOM_KEY, JSON.stringify(next)); } catch { /* private browsing: kept for this visit only */ } };
  const where = useWhere();
  const bells = where?.bells ?? 6;
  const PIECES = piecesFor(bells), ROPES = ropesFor(bells);
  const [name, calls] = room.methods[bells] ?? ['', 0];
  const known = PIECES.findIndex((p) => p.name === name);
  const piece = known < 0 ? Math.min(2, PIECES.length - 1) : known;
  const choose = (i: number, c: number) => change({ methods: { ...room.methods, [bells]: [PIECES[i].name, c] } });
  const [launch, setLaunch] = useState<AudioContext | null>(null);
  const launchRef = useRef<AudioContext | null>(null);
  launchRef.current = launch;
  useEffect(() => () => { if (launchRef.current && launchRef.current.state !== 'closed') void launchRef.current.close(); }, []);
  const learn = (ctx: AudioContext) => { setMine(2); setLesson(true); setRing(ctx); };
  const notYet = () => { if (launch) void launch.close(); setLaunch(null); setMine(0); };
  const ropes = () => { setRing(null); setLesson(false); setMine(0); };
  const shut = () => { if (picking) setPicking(false); else if (setting) setSetting(false); else if (launch) notYet(); };
  // Back closes the top board first, then ringing, and only then leaves the room.
  useLayers(ring ? 1 : (launch || setting ? 1 : 0) + (picking ? 1 : 0), (to) => { if (picking) setPicking(false); if (to === 0) { if (ring) ropes(); if (launch) notYet(); setSetting(false); } });
  useEscape(!ring && (picking || setting || !!launch), shut);
  const { label, back } = useBack(where && !where.own ? { to: `#/notebook-tower?id=${where.id}`, label: where.place } : { to: '#/notebook', label: 'Horton' });
  // While a board is open, only the top one can be reached by VoiceOver or the keyboard; closing it goes back to what opened it.
  const depth = ring ? 0 : (launch ? 1 : 0) + (setting ? 1 : 0) + (picking ? 1 : 0);
  const root = useRef<HTMLDivElement>(null);
  const openers = useRef<HTMLElement[]>([]);
  useLayoutEffect(() => {
    const parts = [...(root.current?.children ?? [])] as HTMLElement[];
    parts.forEach((e, i) => { e.inert = depth > 0 && i < parts.length - 1; });
    const kept = openers.current;
    if (depth > kept.length) { kept.push(document.activeElement as HTMLElement); parts[parts.length - 1]?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); }
    else if (depth < kept.length) { const to = kept[depth]; kept.length = depth; if (to?.isConnected) to.focus({ preventScroll: true }); }
  }, [depth]);
  if (ring) return <NotebookRinging key={tries} bells={bells} own={!!where?.own} rope={mine} ctx={ring} piece={piece} calls={calls} speed={room.speed} tailOnly={room.tailOnly} prompts={room.prompts} follow={room.follow} practice={room.practice} lesson={lesson} onStop={ropes} onRetry={() => { setTries(tries + 1); setRing(unlockedContext()); }} />;
  const p = PIECES[piece];
  return (
    <div class="nb nc nc-ui-h nc-num-2 nc-col-3" ref={root}>
      <Defs />
      <h1 class="nb-sr" tabIndex={-1}>The ringing room{where && `, ${where.place}`}</h1>
      <div class="nc-stage">
        <img class="nc-room" src={B + roomFor(bells)} alt={where?.own ? 'The ringing chamber at Horton' : 'A painted ringing chamber'} />
        {where && ROPES.map((r) => (
          <button type="button" class={`nc-rope${mine === r.n ? ' is-mine' : ''}`} style={`left:${r.x}%;top:${r.top}%;--s:${r.s}`} onClick={() => { setMine(r.n); setLaunch(unlockedContext()); }} data-tap="control" aria-label={`Take rope ${r.n}${r.n === 1 ? ', the treble' : r.n === bells ? ', the tenor' : ''}`}>
            <span class="nc-clip"><span class="nc-cord"><span class="nc-line" /><img class="nc-sally" src={B + 'sally-room.svg'} alt="" /></span></span>
            <span class="nc-num">{r.n}</span>
          </button>
        ))}
      </div>
      <button type="button" class="nc-ctl nc-back" data-tap="control" onClick={back} aria-label={label === 'Back' ? 'Back' : `Back to ${label}`}><span aria-hidden="true">←</span> <span class="nc-back-t">{label}</span></button>
      <button type="button" class="nc-ctl nc-contents" data-tap="control" onClick={go('#/notebook-contents')}>Contents</button>
      <button type="button" class={`nc-ctl nc-learn${param('lesson', '0') === '1' ? ' is-called' : ''}`} data-tap="control" onClick={() => learn(unlockedContext())}>New to ringing? First lesson <span aria-hidden="true">→</span></button>
      <p class="nc-ctl nc-prompt">Choose your rope</p>
      <div class="nc-bar">
        <button type="button" class="nc-ctl nc-method" data-tap="control" aria-label={`Method: ${p.name}. Tap to change`} onClick={() => setPicking(true)}><small>Method</small> {p.name}{touchOf(p, calls) ? CALL_TAIL[calls] : ''}</button>
        <button type="button" class="nc-ctl nc-set" data-tap="control" onClick={() => setSetting(true)}>Settings</button>
      </div>
      {launch && where && (
        <RingLaunch where={where} ctx={launch} piece={piece} calls={calls} mine={mine} setMine={setMine} onMethod={() => setPicking(true)}
          onGo={() => { if (mine === 1) sayBritish('Look to'); setRing(launch); setLaunch(null); }} onClose={notYet} />
      )}
      {picking && <MethodBoard pieces={PIECES} piece={piece} calls={calls} choose={choose} close={() => setPicking(false)} />}
      {setting && <SettingsBoard room={room} change={change} close={() => setSetting(false)} />}
    </div>
  );
}

/** An ivory board hung over the room. It closes by its own button, a tap outside, Escape or Back. */
const Board = ({ title, wide, close, list, items, open = 0, children }: { title: string; wide?: boolean; close: () => void; list: string; items: preact.JSX.Element[]; open?: number; children?: preact.ComponentChildren }) => {
  // Where the screen is too small for the whole list, it is cut into pages that turn from the foot of the board.
  const ref = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState<{ per: number; h: number } | null>(null);
  const [page, setPage] = useState(0);
  useLayoutEffect(() => {
    const e = ref.current;
    if (cut || !e || e.scrollHeight <= e.clientHeight + 4) return;
    const top = e.getBoundingClientRect().top, end = e.getBoundingClientRect().bottom + 1;
    const per = Math.max(1, [...e.children].filter((x) => x.getBoundingClientRect().bottom <= end).length);
    setCut({ per, h: (e.children[per - 1].getBoundingClientRect().bottom - top) / (e.getBoundingClientRect().height / e.offsetHeight || 1) });
    setPage(Math.floor(open / per));   // at the one already chosen
  });
  useEffect(() => { const f = () => { setCut(null); setPage(0); }; addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const pages = cut ? Math.ceil(items.length / cut.per) : 1;
  return (
    <div class="nc-veil" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div class={`nc-pick${wide ? ' is-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <h2 class="nc-pick-h" tabIndex={-1}>{title}</h2>
        <div class={list} ref={ref} style={cut ? { height: cut.h, flex: 'none' } : undefined}>{cut ? items.slice(page * cut.per, (page + 1) * cut.per) : items}</div>
        {children}
        <div class="nc-pick-foot">
          {pages > 1 && <button type="button" class={`nc-pick-i nc-pick-turn${page ? '' : ' is-end'}`} data-tap="control" data-turn="-1" disabled={!page} aria-label="Back a page" onClick={() => setPage(page - 1)}>← Back</button>}
          <button type="button" class="nc-pick-i nc-pick-done" data-tap="control" onClick={close}>Close</button>
          {pages > 1 && <button type="button" class={`nc-pick-i nc-pick-turn${page < pages - 1 ? '' : ' is-end'}`} data-tap="control" data-turn="1" disabled={page === pages - 1} aria-label="Turn the page" onClick={() => setPage(page + 1)}>Turn →</button>}
        </div>
      </div>
    </div>
  );
};

/** What to ring, and whether the conductor calls. It stays open while he chooses, so he can see what each choice does. */
function MethodBoard({ pieces, piece, calls, choose, close }: { pieces: Piece[]; piece: number; calls: number; choose: (i: number, calls: number) => void; close: () => void }) {
  const p = pieces[piece], plain = !p.method || p.name === 'Plain Hunt';
  return (
    <Board title="What shall we ring?" close={close} list="nc-pick-list" open={piece} items={
        pieces.map((x, i) => <button key={x.name} type="button" class={`nc-pick-i${i === piece ? ' is-on' : ''}`} data-tap="control" aria-pressed={i === piece} onClick={() => choose(i, calls)}>{x.name}</button>)}>
      <div class="nc-pick-calls" role="radiogroup" aria-label="Calls">
        <span class="nc-pick-sub">Calls</span>
        {CALLS.map((c, i) => <button type="button" class={`nc-pick-i${i === calls ? ' is-on' : ''}`} data-tap="control" role="radio" aria-checked={i === calls} onClick={() => choose(piece, i)}>{c}</button>)}
      </div>
      <p class="nc-pick-note" aria-live="polite">{calls === 0 ? 'A plain course: no calls.' : plain ? `${p.name} has no calls.` : touchOf(p, calls) ? `A short touch: the conductor calls ${calls === 1 ? 'the bobs' : 'the bobs and singles'}.` : `No short touch of ${p.name} like that: the plain course is rung.`}</p>
    </Board>
  );
}

/** How he likes to ring, all in one place, and remembered. */
function SettingsBoard({ room, change, close }: { room: RoomSettings; change: (v: Partial<RoomSettings>) => void; close: () => void }) {
  const line = (label: string, note: string, on: number, words: string[], set: (i: number) => void) => (
    <div key={label} class="nc-set-row" role="radiogroup" aria-label={label}>
      <span class="nc-set-l">{label} <small>{note}</small></span>
      <span class="nc-set-o">{words.map((w, i) => <button type="button" class={`nc-pick-i${i === on ? ' is-on' : ''}`} data-tap="control" role="radio" aria-checked={i === on} onClick={() => set(i)}>{w}</button>)}</span>
    </div>
  );
  return (
    <Board title="Settings" wide close={close} list="nc-set-list" items={[
      line('Speed', 'how fast the band rings', room.speed, SPEEDS.map((s) => s.name), (i) => change({ speed: i })),
      line('You ring', 'the sally, the tail end', room.tailOnly ? 1 : 0, ['Both strokes', 'Tail end only'], (i) => change({ tailOnly: i === 1 })),
      line('Pull prompts', 'a glow when to pull', room.prompts ? 0 : 1, ['On', 'Off'], (i) => change({ prompts: i === 0 })),
      line('Follow light', 'marks the bell to follow', room.follow ? 0 : 1, ['On', 'Off'], (i) => change({ follow: i === 0 })),
      line('Practice', 'the stay never breaks', room.practice ? 0 : 1, ['On', 'Off'], (i) => change({ practice: i === 0 })),
    ]} />
  );
}


// What we know to be true about the tower he is ringing at. Nothing here is invented: gaps stay out.
type Where = { id: string; place: string; county: string; dedication: string; bells: number; mine: string; own: boolean };
const TOWER: Where = { id: '', place: 'Horton', county: 'Staffordshire', dedication: 'St Michael and All Angels', bells: 6, mine: "Your home tower. You've rung peals here", own: true };
/** The tower whose room this is: Horton, or with ?tower=ID any six-bell tower in the list. null while the list opens.
 *  Another tower borrows the painted room and a general ring of six, and the opening board says so. */
function useWhere(): Where | null {
  const id = param('tower', '');
  const facts = (r: TowerRow): Where => ({ id, place: r[1], county: r[4], dedication: fullDedication(r[2]), bells: r[3], mine: isRang(rangIds(), id, onRecord(id, r)) ? 'You rang here' : '', own: false });
  const [w, setW] = useState<Where | null>(() => { if (!id) return TOWER; const r = loadTowers.now()?.find((x) => x[0] === id); return r && r[3] >= 3 && r[3] <= 12 ? facts(r) : null; });
  useEffect(() => {
    if (!id || w) return;
    let live = true;
    void loadTowers().then((rows) => {
      if (!live) return;
      const r = rows.find((x) => x[0] === id);
      if (!r || r[3] < 3 || r[3] > 12) { redirect(r ? `#/notebook-tower?id=${id}` : '#/notebook-counties'); return; }
      setW(facts(r));
    });
    return () => { live = false; };
  }, []);
  return w;
}

/** A small drawn bell; the treble is lightest, so the bells grow from 1 to the tenor. */
const BellGlyph = ({ n, of }: { n: number; of: number }) => {
  const k = 0.74 + (0.26 * (n - 1)) / Math.max(1, of - 1);
  return (
    <svg class="rl-bell-g" viewBox="0 0 60 64" style={`--k:${k}`} aria-hidden="true">
      <path d="M30 6c-3 0-5 2-5 5v2c-9 2-14 10-14 20v10c0 6-3 9-6 11v4h50v-4c-3-2-6-5-6-11V33c0-10-5-18-14-20v-2c0-3-2-5-5-5z" />
      <circle cx="30" cy="60" r="4" />
    </svg>
  );
};

const greeted = new WeakSet<AudioContext>();
/** The opening board: a moment of ceremony before ringing. Tower, method, and which bell he takes, with how busy that bell is. */
function RingLaunch(props: { where: Where; ctx: AudioContext; piece: number; calls: number; mine: number; setMine: (n: number) => void; onMethod: () => void; onGo: () => void; onClose: () => void }) {
  const { ctx, piece, mine } = props;
  const TOWER = props.where;
  const { tenorHz: TENOR_HZ, hum: HUM } = ringOf(TOWER.bells, TOWER.own);
  const p = pieceAt(TOWER.bells, piece);
  const course = p.method ? plainCourse(p.method) : null;
  const bells = TOWER.bells;
  // The band greets him with one quick round as the board comes down (started by his tap, so the sound is allowed).
  useEffect(() => {
    void ctx.resume();
    if (greeted.has(ctx)) return;
    greeted.add(ctx);
    const t = ctx.currentTime + 0.35;
    for (let b = 1; b <= bells; b++) ringBell(ctx, nominalHz(b, bells, TENOR_HZ), t + (b - 1) * 0.2, 0.32, HUM);
  }, []);
  const eff = (b: number) => (p.method ? effortFor(p.method, b) : null);
  const chosen = mine ? eff(mine) : null;
  const name = (b: number) => (b === 1 ? 'the treble' : b === bells ? 'the tenor' : `the ${b}`);
  const say = !mine ? 'Tap a bell to take hold of its rope.'
    : !course ? `Rounds on ${name(mine)}: every bell in order, treble first.`
    : `${p.name} on ${name(mine)}: ${chosen!.words.toLowerCase()}.`;
  return (
    <div class="rl" role="dialog" aria-modal="true" aria-labelledby="rl-h" onClick={(ev) => { if (ev.target === ev.currentTarget) props.onClose(); }}>
      <div class="rl-glow" aria-hidden="true" />
      <div class="rl-board">
        <p class="rl-kicker">{TOWER.place}, {TOWER.county}</p>
        <h2 id="rl-h" class="rl-h" tabIndex={-1}>{TOWER.dedication}</h2>
        {TOWER.mine && <p class="rl-mine"><span class="nb-tick" aria-hidden="true">✓</span> {TOWER.mine}</p>}
        {!TOWER.own && <p class="rl-kicker rl-plain">A painted room and a general ring of {TOWER.bells}, not this tower's own.</p>}
        <div class="rl-rule" aria-hidden="true"><i /><b /><i /></div>
        <div class="rl-row">
          <span class="rl-label">Ringing</span>
          <button type="button" class="rl-method" data-tap="control" onClick={props.onMethod}>{p.name}{touchOf(p, props.calls) ? CALL_TAIL[props.calls] : ''} <small>Change</small></button>
        </div>
        <div class="rl-row rl-row-bells">
          <span class="rl-label">Your bell</span>
          <div class={`rl-bells${bells > 6 ? ' is-many' : ''}`} style={{ '--per': Math.ceil(bells / 2), '--per-wide': bells === 7 ? 7 : bells === 8 ? 8 : Math.ceil(bells / 2), '--per-tall': bells > 10 ? 4 : Math.ceil(bells / 2) }} role="radiogroup" aria-label="Choose your bell">
            {Array.from({ length: bells }, (_, i) => i + 1).map((b, i) => {
              const e = eff(b);
              return (
                <button type="button" role="radio" aria-checked={mine === b} class={`rl-bell${mine === b ? ' is-on' : ''}`} style={`--i:${i}`} data-tap="control"
                  aria-label={`Bell ${b}${b === 1 ? ', the treble' : b === bells ? ', the tenor' : ''}${e ? `: ${e.words}` : ''}`}
                  onClick={() => { props.setMine(b); ringBell(ctx, nominalHz(b, bells, TENOR_HZ), ctx.currentTime, 0.45, HUM); }}>
                  <BellGlyph n={b} of={bells} />
                  <b>{b}</b>
                  {e && <span class={`rl-pips l${e.level}`} aria-hidden="true"><i /><i /><i /></span>}
                </button>
              );
            })}
          </div>
        </div>
        <p class="rl-say" aria-live="polite">{say}</p>
        {course && <p class="rl-key"><span class="rl-pips l1" aria-hidden="true"><i /><i /><i /></span> More dots, harder work</p>}
        <div class="rl-actions">
          <button type="button" class="rl-back" data-tap="control" onClick={props.onClose}>Not yet</button>
          <button type="button" class={`rl-go${mine ? '' : ' is-wait'}`} data-tap="control" aria-disabled={!mine} onClick={() => mine && props.onGo()}>{mine === 1 ? 'Look to' : 'Take hold'} <span aria-hidden="true">→</span></button>
        </div>
      </div>
    </div>
  );
}

/** A new AudioContext unlocked inside the tap itself (older iOS only allows sound started during the gesture). */
export function unlockedContext(): AudioContext {
  const c = new AudioContext();
  void c.resume();
  const src = c.createBufferSource();
  src.buffer = c.createBuffer(1, 1, c.sampleRate);
  src.connect(c.destination); src.start(0);
  return c;
}

const PLACE = ['Lead', '2nds place', '3rds place', '4ths place', '5ths place', '6ths place', '7ths place', '8ths place', '9ths place', '10ths place', '11ths place', '12ths place'];
// Horton's ring, set from its tenor as recorded: 8-0-23 in G sharp.
export const HORTON = ringFor(6, 'G#', '8-0-23');
/** The ring sounded for a room: Horton's own tenor at Horton, and a general ring elsewhere, lower and longer-humming as the bells grow in number. */
export function ringOf(bells: number, own: boolean): { tenorHz: number; hum: number } {
  if (own && bells === 6) return HORTON;
  const note = bells <= 6 ? 'G#' : bells <= 8 ? 'F' : bells <= 10 ? 'D' : 'C';
  return { tenorHz: ringFor(bells, note, '8-0-0').tenorHz, hum: bells <= 6 ? 1 : bells <= 8 ? 1.15 : bells <= 10 ? 1.3 : 1.4 };
}
// What can be rung. Rounds and Plain Hunt come first, then the methods.
type Piece = { name: string; method: Method | null; times: number };
const pieceCache = new Map<number, Piece[]>();
function piecesFor(bells: number): Piece[] {
  let p = pieceCache.get(bells);
  if (!p) pieceCache.set(bells, p = [
    { name: 'Rounds', method: null, times: 0 },
    { name: 'Plain Hunt', method: plainHunt(bells), times: bells <= 6 ? 3 : bells <= 8 ? 2 : 1 },
    ...methodsFor(bells).map((m) => ({ name: m.name, method: m, times: 1 })),
  ]);
  return p;
}
/** The piece chosen, kept inside the list: a tower with few bells has a shorter list. */
/** Calls: none (the plain course), bobs, or bobs and singles. A touch is rung only where a short true one exists. */
const CALLS = ['Plain course', 'Bobs', 'Bobs and singles'], CALL_TAIL = ['', ', bobs', ', bobs and singles'];
const touchOf = (p: Piece, calls: number): Touch | null => (p.method && p.name !== 'Plain Hunt' && (calls === 1 || calls === 2) ? touchFor(p.method, calls) : null);
const pieceAt = (bells: number, i: number) => { const p = piecesFor(bells); return p[Math.min(Math.max(0, i), p.length - 1)]; };
const SPEEDS = [{ name: 'Slow', beat: 0.8 }, { name: 'Steady', beat: 0.6 }, { name: 'Brisk', beat: 0.45 }];
const ROPE_LEAD_S = 0.7;   // seconds between a rope being pulled and its bell striking, whatever the pace
/** Timing colour from how far off the blow was, in beats: sage (true) through ochre to muted russet. */
export function timingColour(off: number): string {
  const stops: [number, number[]][] = [[0, [122, 150, 96]], [0.35, [122, 150, 96]], [0.7, [201, 154, 58]], [1.2, [160, 82, 45]]];
  const x = Math.min(off, 1.2);
  let i = 0; while (i < stops.length - 2 && x > stops[i + 1][0]) i++;
  const [a, ca] = stops[i], [b, cb] = stops[i + 1];
  const k = b === a ? 0 : (x - a) / (b - a);
  return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(',')})`;
}

interface Eng {
  rows: number[][]; course: number[][]; touch: Touch | null; strikes: Strike[];
  first: number; last: number; total: number;
  started: boolean; t0: number; ctx: AudioContext | null;
  next: number; sched: number; row: number; cueRow: number;
  up: boolean[]; struck: number; call: string; fb: string; fbAt: number; bloom: { end: 'sally' | 'tail'; colour: string; n: number; d: number } | null;
  auto: boolean; rung: Set<number>; done: boolean; mineAt: number; mineFrom: number;
  missed: Strike | null; broke: boolean; warnedAt: number; tailOnly: boolean; tug: number; snap: number; stood: boolean; setRow: number; standing: boolean; vis: number; at0: number; away: boolean; warnAt: number; standAt: number; practice: boolean;
  nowFor: number; // the row he should pull for now (the bell before him has just struck), else -1
}

export function NotebookRinging(props: { bells?: number; own?: boolean; rope?: number; ctx?: AudioContext; piece?: number; calls?: number; speed?: number; tailOnly?: boolean; prompts?: boolean; follow?: boolean; practice?: boolean; lesson?: boolean; onStop?: () => void; onRetry?: () => void }) {
  document.documentElement.dataset.skin = 'notebook';
  // The first lesson is rounds, slowly, in practice (the stay cannot break), with a coach board that explains each step.
  const lesson = props.lesson ?? param('lesson', '0') === '1';
  const bells = props.bells ?? +param('bells', '6');
  const piece = pieceAt(bells, lesson ? 0 : props.piece ?? +param('piece', '2'));
  const ROPES = ropesFor(bells);
  const { tenorHz: TENOR_HZ, hum: HUM } = ringOf(bells, props.own ?? bells === 6);
  const BEAT = SPEEDS[lesson ? 0 : props.speed ?? +param('speed', '1')].beat;
  const m = piece.method;
  const mine = props.rope ?? +param('rope', '3');
  const prompts = props.prompts ?? param('prompts', '1') !== '0';
  const followOn = props.follow ?? param('follow', '1') !== '0';
  const [, redraw] = useState(0);
  const ref = useRef<Eng | null>(null);
  const pullRef = useRef<() => void>(() => {});
  if (!ref.current) {
    const touch = lesson ? null : touchOf(piece, props.calls ?? +param('calls', '0'));
    const course = touch ? touch.rows : m ? plainCourse(m) : [rounds(bells)];
    const body = m ? Array.from({ length: piece.times }, () => course.slice(1)).flat() : Array.from({ length: lesson ? LESSON_ROWS : 6 }, () => rounds(bells));
    const rows = ringRows(bells, body);
    ref.current = {
      rows, course, touch, strikes: strikeTimes(rows, BEAT), first: LEAD_IN, last: LEAD_IN - 1 + body.length, total: body.length,
      started: false, t0: 0, ctx: props.ctx ?? null, next: 0, sched: 0, row: 0, cueRow: 0,
      up: Array(bells + 1).fill(false), struck: 0, call: '', fb: '', fbAt: 0, bloom: null, auto: param('auto', '0') === '1', rung: new Set(), done: false, mineAt: 0, mineFrom: 0, nowFor: -1, missed: null, broke: false, warnedAt: -99, tailOnly: props.tailOnly ?? param('tail', '0') === '1', tug: 0, snap: 0, stood: false, setRow: rows.length - 1, standing: false, vis: 0, at0: 0, away: false, warnAt: -99, standAt: -1, practice: lesson || (props.practice ?? param('practice', '0') === '1'),
    };
    const e0 = ref.current;
    e0.mineAt = e0.strikes.find((k) => k.bell === mine)!.t;
    e0.mineFrom = -2.2;
  }
  const e = ref.current;
  const now = () => performance.now() / 1000 - e.t0;
  const say = sayBritish;
  // On the treble he calls it: the band waits, and his first pull is the treble's first blow ("Treble's going, she's gone").
  // On any other rope the band's treble ringer calls it and the ringing starts on its own.
  const start = () => {
    if (e.started) return;
    e.ctx ??= new AudioContext();
    void e.ctx.resume();
    if (mine === 1) {
      e.t0 = performance.now() / 1000;
      say("Treble's going. She's gone.");
    } else {
      e.t0 = performance.now() / 1000 + 2.2;
      say("Look to. Treble's going. She's gone.");
    }
    e.started = true;
    // Strike times are fixed against the audio clock once, here, so screen-timer jitter never reaches the bells.
    e.at0 = e.ctx.currentTime + (e.t0 - performance.now() / 1000);
    redraw((n) => n + 1);
  };

  useEffect(() => {
    // Nothing starts until he taps, on any rope.
    const id = setInterval(() => {
      if (!e.started || e.done) return;
      const t = now();
      let changed = false;
      while (e.sched < e.strikes.length && e.strikes[e.sched].t < t + 0.25) {
        const s = e.strikes[e.sched++];
        const when = e.at0 + s.t;
        // A strike already well past (the screen stalled) is dropped rather than piled up with the others.
        if ((s.bell !== mine || e.auto || (e.tailOnly && s.hand)) && e.ctx && when > e.ctx.currentTime - 0.05) ringBell(e.ctx, nominalHz(s.bell, bells, TENOR_HZ), Math.max(when, e.ctx.currentTime), 0.4, HUM);
      }
      // A rope moves before its bell speaks: the pull swings the bell, which strikes a moment later.
      // So the band's ropes move ROPE_LEAD beats ahead of their sound, as a ringer following them would see.
      while (e.vis < e.strikes.length && e.strikes[e.vis].t - ROPE_LEAD_S <= t) {
        const s = e.strikes[e.vis++];
        if (s.bell !== mine || e.auto || (e.tailOnly && s.hand)) { e.up[s.bell] = s.hand; changed = true; }
      }
      while (e.next < e.strikes.length && e.strikes[e.next].t <= t) {
        const s = e.strikes[e.next++];
        // His own rope moves when he pulls it (see pull), not on the band's schedule, unless the bell is being rung for him.
        e.struck = s.bell; e.row = s.row;
        if (s.bell === mine) {
          e.cueRow = Math.min(s.row + 1, e.rows.length - 1);
          e.nowFor = -1;
          if (!e.auto && !(e.tailOnly && s.hand)) e.missed = s;   // checked below: if he never pulls for it, the bell goes over
          const nextMine = e.strikes.find((k) => k.bell === mine && k.row === s.row + 1);
          e.mineFrom = s.t; e.mineAt = nextMine ? nextMine.t : s.t;
        }
        const nx = e.strikes[e.next];
        if (nx && nx.bell === mine && s.bell !== mine && !(e.tailOnly && nx.hand)) e.nowFor = nx.row;  // the bell before him has just struck
        if (s.pos === 0) {
          if (m && s.row === e.first - 1) { e.call = `${piece.name} starts next round`; say(e.call); }
          else if (s.row === e.last + 1) { e.call = "That's all"; say(e.call); }
          else if (s.row === e.last + 3 && e.standAt < 0) { e.call = 'Stand'; say('Stand'); }
          else if (s.row === e.standAt) { e.call = 'Stand'; say('Stand'); }   // his own Stand, held to the handstroke   // called at handstroke: one more backstroke, then set at the next handstroke
          else if (s.row === e.first) e.call = '';
          else {
            // The conductor calls a bob or single a whole pull before it takes effect.
            const k = s.row - (e.first - 1);
            const c = e.touch?.calls.find((x) => x.at - 1 === k);
            if (c) { e.call = c.name; say(c.name); } else if ((e.call === 'Bob' || e.call === 'Single') && e.touch?.calls.some((x) => x.at + 2 === k)) e.call = '';
          }
        }
        changed = true;
      }
      // A stroke he did not pull at all: the bell goes over the balance and breaks the stay.
      if (e.missed && (e.auto || e.rung.has(e.missed.row))) e.missed = null;
      // One miss is a warning. Another within the next twelve rows breaks the stay.
      const setting = e.missed && e.missed.row === e.setRow;   // the final handstroke, where he sets the bell after "Stand"
      if (e.missed && t > e.missed.t + 2 * BEAT && !missBreaksStay(e.practice, !!setting, e.missed.row - e.warnedAt)) {
        e.warnedAt = e.missed.row; e.missed = null;
        e.warnAt = t; changed = true;   // shown in the banner at the top, never over the ropes
      }
      if (e.warnAt > -99 && t - e.warnAt > 6 * BEAT) { e.warnAt = -99; changed = true; }
      if (e.missed && t > e.missed.t + 2 * BEAT) {
        e.broke = true; e.done = true; e.nowFor = -1; e.fb = '';
        e.snap = 1 + Math.floor(Math.random() * 3);   // one of three little breaking pictures
        if (!setting) { e.call = 'Stand'; say('Stand'); }
        e.missed = null;
        if (e.ctx) stayCrack(e.ctx, e.ctx.currentTime);
        redraw((n) => n + 1);
        return;
      }
      if (e.fb && t - e.fbAt > (e.fb.startsWith('Missed') ? 6 : 2.5) * BEAT) { e.fb = ''; changed = true; }
      if (e.next >= e.strikes.length && t > e.strikes[e.strikes.length - 1].t + 1.2) { e.done = true; e.stood = true; e.up.fill(false); e.call = ''; changed = true; }
      if (changed) redraw((n) => n + 1);
    }, 20);
    const key = (k: KeyboardEvent) => { if ((k.key === ' ' || k.key === 'Enter') && !(k.target as Element)?.closest?.('button')) { k.preventDefault(); if (!k.repeat) pullRef.current(); } };
    // If the iPad sleeps or he leaves the app, the band stops rather than piling up every late strike on his return.
    const away = () => { if ((document.hidden || (e.ctx?.state as string) === 'interrupted') && e.started && !e.done) { e.done = true; e.away = true; e.up.fill(false); e.call = ''; e.fb = ''; void e.ctx?.suspend(); redraw((n) => n + 1); } };
    document.addEventListener('visibilitychange', away);
    e.ctx?.addEventListener('statechange', away);   // a phone call or the lock screen interrupts the sound on iOS
    addEventListener('keydown', key);
    return () => { clearInterval(id); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', away); void e.ctx?.close(); };
  }, []);

  // Any tap anywhere is a pull: it rings whichever stroke is due (sally at handstroke, tail end at backstroke).
  const pull = () => {
    if (!e.done && !e.auto) { e.tug++; redraw((n) => n + 1); }   // every press tugs his rope at once
    if (!e.started) { start(); if (mine !== 1) return; }
    if (e.auto || e.done || !e.ctx) return;
    const t = now();
    let best: Strike | null = null;
    for (const s of e.strikes) {
      if (s.bell !== mine || e.rung.has(s.row)) continue;
      if (e.tailOnly && s.hand) continue;
      if (s.t > t + 2 * BEAT) break;
      if (Math.abs(s.t - t) <= 2 * BEAT && (!best || Math.abs(s.t - t) < Math.abs(best.t - t))) best = s;
    }
    if (!best) {
      // Nothing of his is due: answer at once anyway, with a dull rope slap, a russet bloom and "Not yet".
      ropeSlap(e.ctx, e.ctx.currentTime);
      const nextMine = e.strikes.find((k) => k.bell === mine && !e.rung.has(k.row) && k.t > t && !(e.tailOnly && k.hand));
      e.fb = 'Not yet'; e.fbAt = t;
      e.bloom = { end: nextMine && !nextMine.hand ? 'tail' : 'sally', colour: timingColour(2), n: (e.bloom?.n ?? 0) + 1, d: 2 };
      redraw((n) => n + 1);
      return;
    }
    e.rung.add(best.row);
    e.up[mine] = best.hand;          // handstroke sends the sally up; backstroke brings it down
    if (e.nowFor === best.row) e.nowFor = -1;
    ringBell(e.ctx, nominalHz(mine, bells, TENOR_HZ), e.ctx.currentTime, 0.5, HUM);
    const d = (t - best.t) / BEAT;
    e.fb = d < -0.5 ? 'Early' : d > 0.5 ? 'Late' : '';
    // A watercolour bloom round the end he pulled: sage when true, ochre when a little out, muted russet when well out.
    e.bloom = { end: best.hand ? 'sally' : 'tail', colour: timingColour(Math.abs(d)), n: (e.bloom?.n ?? 0) + 1, d };
    e.fbAt = t;
    redraw((n) => n + 1);
  };
  pullRef.current = pull;
  const leave = () => { if (props.onStop) props.onStop(); else location.hash = '#/notebook-chamber'; };
  // "Stand" stands the bells (sets them upright), as a conductor calls it: called at a handstroke,
  // one more backstroke, then every bell sets at the next handstroke. He sets his own unless it is rung for him.
  const stand = () => {
    if (!e.started || e.done || e.standing) { leave(); return; }
    const ahead = e.sched > 0 ? e.strikes[e.sched - 1].row : 0;
    const cut = standRow(e.row, ahead);       // even rows are handstrokes
    if (cut >= e.setRow) { e.standing = true; redraw((n) => n + 1); return; }   // already on the way to standing
    e.strikes = e.strikes.filter((k) => k.row <= cut);
    e.setRow = cut; e.standing = true;
    // "Stand" is called at a handstroke. If that handstroke is already being rung, call now; otherwise at the next one.
    if (e.row >= cut - 2) { e.call = 'Stand'; say('Stand'); e.standAt = e.row; } else e.standAt = cut - 2;
    redraw((n) => n + 1);
  };

  // What to tell him: his place in the row he rings next, and the bell he rings after.
  const row = e.rows[e.cueRow];
  const pos = row.indexOf(mine);
  const follow = pos > 0 ? row[pos - 1] : e.cueRow > 0 ? e.rows[e.cueRow - 1][bells - 1] : 0;
  const inRounds = !m || e.cueRow < e.first || e.cueRow > e.last;
  let cue = inRounds
    ? `Rounds. ${pos > 0 ? `Follow the ${follow}.` : follow ? `Lead after the ${follow}.` : 'You lead.'}`
    : pos === 0 ? `Lead. After the ${follow}.` : `${PLACE[pos]}. Follow the ${follow}.`;
  if (!e.started) cue = mine === 1 ? 'You call it. Pull to start.' : 'Tap when you are ready.';
  else if (e.next === 0) cue = "Look to. Treble's going. She's gone.";
  if (e.warnAt > -99 && !e.done) cue = e.practice ? `Missed. Keep going. ${cue}` : `Missed. Careful! ${cue}`;
  if (e.done) cue = e.away ? 'The band stopped while you were away.' : e.stood ? 'Stood. Well set.' : "That's all.";
  if (e.broke) cue = e.snap && e.setRow <= e.cueRow ? 'The stay broke as you set.' : 'Missed pull. The stay has broken.';

  // The coach's words for the first lesson, step by step as the ringing goes on.
  const coach: [string, string] = !lesson ? ['', '']
    : e.done ? ['Well rung', 'That was rounds: every bell in turn, treble to tenor. Next, try Plain Hunt with Practice on.']
    : !e.started ? ['1. A tap is a pull', 'Your rope is the one with the gold number. Tap anywhere, or press the space bar, to pull it. Tap once to begin.']
    : e.call === 'Stand' ? ['5. Stand', '"Stand" has been called. Ring one more backstroke, then your next pull on the sally sets the bell upright.']
    : e.row < 4 ? ['2. Two strokes', 'Each pull is one of two strokes. Handstroke: you pull the sally. Backstroke: you pull the tail end. They take turns.']
    : e.row < 10 ? ['3. Follow a bell', 'Watch the rope with the white light. That is the bell you ring after. Pull just after that rope moves.']
    : ['4. Keep it even', 'Listen. The bells should sound evenly spaced, like footsteps. A soft colour shows if you were true, early or late.'];

  // The line board shows the lead (or the whole of a short course) being rung.
  const per = e.course.length - 1;
  const block = m ? (per <= 16 ? per : Math.min(m.pn.length, 12)) : 0;
  const change = Math.max(0, Math.min(e.row - (e.first - 1), e.total));
  // The gold row is the row he rings next, so it always agrees with the words at the top.
  const nextChange = Math.max(0, Math.min(e.cueRow - (e.first - 1), e.total));
  const inCourse = nextChange === 0 ? 0 : ((nextChange - 1) % Math.max(per, 1)) + 1;
  const lead = block ? Math.min(Math.floor(Math.max(0, inCourse - 1) / block), per / block - 1) : 0;
  const grid = block ? e.course.slice(lead * block, lead * block + block + 1) : [];
  const at = inCourse - lead * block;
  const cw = cellW(bells), rh = isShort() ? 18 : isPhone() ? 19 : 33;
  const path = (b: number) => grid.map((r, i) => `${r.indexOf(b) * cw + cw / 2},${i * rh + rh / 2}`).join(' ');
  const pullNow = e.started && !e.done && !e.auto && e.nowFor >= 0;
  // Which end he pulls next: the sally at handstroke (even rows), the tail end at backstroke.
  const dueEnd: 'sally' | 'tail' | '' = !e.started || e.done || e.auto ? (e.started ? '' : (e.tailOnly ? 'tail' : 'sally')) : e.cueRow % 2 === 0 ? (e.tailOnly ? '' : 'sally') : 'tail';

  return (
    <div class={`nb nc nc-ui-h nc-col-3 nc-num-2 nr nr-fol-a${e.broke ? ' is-broke' : ''}`} onPointerDown={(ev) => { if (!(ev.target as Element).closest('button, .nc-pick')) pull(); }} onClickCapture={(ev) => { setTimeout(() => (ev.target as Element).closest<HTMLElement>('button')?.blur(), 0); }}>
      <Defs />
      <h1 class="nb-sr">Ringing {piece.name}</h1>
      <div class="nc-stage">
        <img class="nc-room nr-soft" src={B + roomFor(bells)} alt="" />
        <div class="nr-wash" />
        {ROPES.map((r) => (
          <div class={`nc-rope${mine === r.n ? ' is-mine' : ''}${e.started && !e.done ? (e.up[r.n] ? ' is-up' : e.vis > 0 ? ' is-down' : '') : ''}${e.struck === r.n && e.started && !e.done ? ' is-struck' : ''}${e.broke && mine === r.n ? ' is-broken' : ''}${followOn && follow === r.n && e.started && !e.done ? ' is-follow' : ''}${mine === r.n && e.tug ? ` is-tug${e.tug % 2}` : ''}`} style={`left:${r.x}%;top:${r.top}%;--s:${r.s};--beat:${BEAT}s`}>
            {mine === r.n && e.broke && e.snap > 0 && <span class={`nr-snap v${e.snap}`} aria-hidden="true"><i class="a" /><i class="b" /><i class="s1" /><i class="s2" /><i class="s3" /><i class="puff" /></span>}
            {mine === r.n && e.bloom && <span class={`nr-bloom is-${e.bloom.end}`} key={`b${e.bloom.n}`} style={`--bloom:${e.bloom.colour.replace('rgb(', 'rgba(').replace(')', ',.85)')};--bloom2:${e.bloom.colour.replace('rgb(', 'rgba(').replace(')', ',.5)')}`} aria-hidden="true" />}
            <span class="nc-clip"><span class="nc-cord">
              {/* The pull prompts ride on the rope, so the glow stays on the sally and the tail end as they move. */}
              {mine === r.n && !e.tailOnly && <span class={`nr-band is-sally${prompts && dueEnd === 'sally' ? ` is-due${pullNow ? ' is-now' : ''}` : ''}`} aria-hidden="true" />}
              {mine === r.n && <span class={`nr-band is-tail${prompts && dueEnd === 'tail' ? ` is-due${pullNow ? ' is-now' : ''}` : ''}`} aria-hidden="true"><span class="nr-tail-l">Tail end</span></span>}
              <span class="nc-line" /><img class="nc-sally" src={B + 'sally-room.svg'} alt="" />
            </span></span>
            <span class="nc-num">{r.n}</span>
            {mine === r.n && e.fb && <span class={`nr-fb is-${e.fb.split(/[ .]/)[0].toLowerCase()}`}>{e.fb}</span>}
          </div>
        ))}
      </div>
      <p class={`nr-cue${e.warnAt > -99 && !e.done ? ' is-warn' : ''}`} aria-live="polite">{cue}</p>
      {e.call && <p class="nr-call">{e.call}</p>}
      {lesson && (
        <div class="nr-line nr-coach" aria-live="polite">
          <b>{coach[0]}</b>
          <p>{coach[1]}</p>
        </div>
      )}
      {block > 0 && (
        <div class="nr-line" role="img" aria-label={`Your line in ${piece.name}, rope ${mine}`}>
          <b>Your line</b>
          <div class="nr-grid" style={`width:${cw * bells}px;height:${rh * grid.length}px`}>
            <i style={`top:${at * rh}px;height:${rh}px`} />
            <svg viewBox={`0 0 ${cw * bells} ${rh * grid.length}`}>
              <polyline points={path(1)} fill="none" stroke="#a5382f" stroke-width="3" stroke-linejoin="round" />
              <polyline points={path(mine)} fill="none" stroke="#2a4778" stroke-width="5" stroke-linejoin="round" />
            </svg>
            {grid.map((r, i) => r.map((b, j) => <span class={b === mine ? 'me' : ''} style={`left:${j * cw}px;top:${i * rh}px;width:${cw}px;height:${rh}px`}>{bellMark(b)}</span>))}
          </div>
        </div>
      )}
      <div class="nr-bar">
      <p class="nr-status">{piece.name}{e.touch ? ' touch' : ''} {m && <small>{e.row >= e.first && e.row <= e.last ? `change ${change} of ${e.total}` : 'rounds'}</small>}</p>
      {!e.done && <button type="button" class="nc-ctl nr-auto" data-tap="control" aria-pressed={e.auto} onClick={() => { e.auto = !e.auto; redraw((n) => n + 1); }}>{e.auto ? 'I will ring it myself' : 'Ring my bell for me'}</button>}
      {e.done && <button type="button" class="nc-ctl nc-ring nr-retry" data-tap="control" onClick={() => (props.onRetry ? props.onRetry() : location.reload())}>{e.broke ? 'Try again' : 'Ring it again'}</button>}
      <button type="button" class={`nc-ctl ${e.done ? '' : 'nc-ring '}nr-stop`} data-tap="control" onClick={stand}>{e.done || !e.started || e.standing ? 'Back to the ropes' : 'Stand'}</button>
      </div>
    </div>
  );
}
