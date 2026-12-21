// Finding his way: one trail of the pages he has opened, so Back always returns to the page he left, as he left it.
// The app's Back, the iPad's edge swipe and the browser's Back all walk the same trail (the browser's own history).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** Where he was in a page: the row he tapped (or the first in view) and how far down the view it sat, 0 to 1. */
type Place = { row: string; down: number; y: number };
type Stop = { hash: string; name: string; keep: Record<string, unknown>; place?: Place; tapped?: string };
type Mark = { i?: number; over?: number } | null;
export type Move = 'first' | 'in' | 'back' | 'room';

const KEY = 'ringers-guide.trail';
let trail: Stop[] = [];
let at = -1;
let started = false;
let toRoom = false;
let draw: (move: Move) => void = () => {};

try { const v: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]'); if (Array.isArray(v)) trail = v as Stop[]; } catch { /* no saved trail */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(trail)); } catch { /* private browsing: the trail lasts until the page is closed */ } };
const mark = () => history.state as Mark;

/** Called by the shell with the function that draws the current page. */
export function onArrive(f: (move: Move) => void): void { draw = f; }

/** Works out which stop of the trail the browser is now on, adding one if the page is new. */
export function arrive(): Move {
  const was = at, i = mark()?.i;
  let move: Move;
  if (typeof i === 'number' && trail[i]?.hash === location.hash) {
    at = i;
    move = !started ? 'first' : at < was ? 'back' : 'in';
  } else {
    at = started ? was + 1 : 0;
    trail.length = at;
    trail.push({ hash: location.hash, name: '', keep: {} });
    history.replaceState({ i: at }, '');
    move = started ? 'in' : 'first';
  }
  if (toRoom && move === 'in') move = 'room';
  toRoom = false;
  started = true;
  save();
  return move;
}

export const go = (to: string) => () => { location.hash = to; };
/** "Look to": the sally pulls while the page opens into the ringing room. */
export function goToRoom(to: string): void { toRoom = true; location.hash = to; }
/** Shows another page in place of this one, so Back skips it. For redirects, and for stepping along a row of boards. */
export function swap(to: string, move: Move = 'in'): void {
  history.replaceState({ i: at }, '', to);
  trail[at] = { hash: location.hash, name: '', keep: {} };
  save();
  draw(move);
}
/** A redirect found while a page is being drawn: waits for the drawing to finish. */
export function redirect(to: string): void { const from = location.hash; setTimeout(() => { if (location.hash === from) swap(to); }, 0); }

/** Each page gives its name, which the next page shows on its Back link. */
export function namePage(name: string): void { const s = trail[at]; if (s && name && s.name !== name) { s.name = name; save(); } }

export type Parent = { to: string; label: string };
/** The way back: the page he came from, by name, or the page above this one when there is no earlier page. */
export function useBack(parent: Parent): { label: string; back: () => void } {
  const prev = useRef(trail[at - 1]).current;
  return prev
    // Contents always has its own link in the other corner, so the way back to it is not named twice.
    ? { label: prev.name === 'Contents' ? 'Back' : prev.name || 'Back', back: () => history.back() }
    : { label: parent.label, back: () => swap(parent.to, 'back') };
}

/** State that belongs to this visit to the page: it is there again when he comes back, or if the page is loaded again. */
export function useKept<T>(key: string, start: T): [T, (v: T) => void] {
  const stop = useRef(trail[at]).current;
  const [v, set] = useState<T>(() => (stop && key in stop.keep ? stop.keep[key] as T : start));
  return [v, (x) => { if (stop) { stop.keep[key] = x; save(); } set(x); }];
}

// ---- Place in a list -------------------------------------------------------------------------------------------
// On a sideways iPad the list scrolls; on a phone or an upright iPad the window does.
const scroller = (): HTMLElement | null => { const l = document.querySelector<HTMLElement>('.np-index'); return l && l.scrollHeight > l.clientHeight + 1 && getComputedStyle(l).overflowY !== 'visible' ? l : null; };
const view = (l: HTMLElement | null) => { if (!l) return { top: 0, height: innerHeight, k: 1 }; const r = l.getBoundingClientRect(); return { top: r.top, height: r.height, k: r.width / l.offsetWidth || 1 }; };
let timer = 0;

/** Remembers where he is on this page. Called as he scrolls and as he leaves. */
export function keepPlace(leaving = false): void {
  clearTimeout(timer);
  const s = trail[at];
  if (!s) return;
  const l = scroller(), v = view(l);
  const rows = [...document.querySelectorAll<HTMLElement>('[data-row]')];
  const inView = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.bottom > v.top + 4 && r.top < v.top + v.height - 4; };
  const row = (leaving && s.tapped ? rows.find((e) => e.dataset.row === s.tapped) : undefined) ?? firstInView(rows, v.top + 4);
  s.place = { row: row && inView(row) ? row.dataset.row! : '', down: row ? (row.getBoundingClientRect().top - v.top) / v.height : 0, y: l ? l.scrollTop : scrollY };
  if (!leaving) delete s.tapped;
  save();
}
/** Rows run down the page in order, so the first one in view is found by halving: a letter can hold hundreds. */
function firstInView(rows: HTMLElement[], top: number): HTMLElement | undefined {
  let lo = 0, hi = rows.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (rows[m].getBoundingClientRect().bottom <= top) lo = m + 1; else hi = m; }
  return rows[lo];
}

/** Puts him back where he was, by the row and not by distance, since the layout differs when the device is turned. */
export function restorePlace(): boolean {
  const p = trail[at]?.place;
  if (!p) return false;
  const l = scroller();
  const row = p.row ? document.querySelector<HTMLElement>(`[data-row="${CSS.escape(p.row)}"]`) : null;
  if (!row) { if (l) l.scrollTop = p.y; else scrollTo(0, p.y); return !p.row; }
  for (let n = 0; n < 2; n++) {   // twice: a zoomed page can report the first step a little short
    const v = view(l), by = (row.getBoundingClientRect().top - v.top - Math.min(Math.max(p.down, 0), 0.8) * v.height) / v.k;
    if (l) l.scrollTop += by; else scrollBy(0, by);
  }
  return true;
}
/** For pages whose rows arrive after the page: finds his place once they are there. */
export function usePlace(ready: boolean): void {
  const late = useRef(!ready);
  useLayoutEffect(() => { if (ready && late.current) { late.current = false; restorePlace(); } }, [ready]);
}
/** The row he left by, if he has just come back to it. */
export const lastRow = (): string => trail[at]?.tapped ?? '';

let watching = false;
export function watchPlace(): void {
  if (watching) return;
  watching = true;
  history.scrollRestoration = 'manual';
  addEventListener('scroll', () => { clearTimeout(timer); timer = window.setTimeout(keepPlace, 150); }, { capture: true, passive: true });
  addEventListener('click', (e) => { const r = (e.target as Element).closest?.<HTMLElement>('[data-row]'); const s = trail[at]; if (s) { if (r) s.tapped = r.dataset.row; else delete s.tapped; } }, { capture: true });
  // Turning the device changes the layout: drop any half-made note, so the place kept is the one before the turn.
  addEventListener('resize', () => clearTimeout(timer));
}

// ---- Boards over the ringing room --------------------------------------------------------------------------------
/** Boards that open over a page close on Back before the page does. depth: how many are open now. */
export function useLayers(depth: number, close: (to: number) => void): void {
  const now = useRef(depth);
  now.current = depth;
  const shut = useRef(close);
  shut.current = close;
  useEffect(() => {
    const over = mark()?.over ?? 0;
    if (depth > over) for (let n = over + 1; n <= depth; n++) history.pushState({ i: at, over: n }, '');
    else if (depth < over) history.go(depth - over);
  }, [depth]);
  useEffect(() => {
    const here = location.hash;
    const pop = () => { const over = mark()?.over ?? 0; if (location.hash === here && over < now.current) shut.current(over); };
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, []);
}
/** Escape closes the top board. */
export function useEscape(on: boolean, close: () => void): void {
  const f = useRef(close);
  f.current = close;
  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); f.current(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [on]);
}

// ---- The links at the top of every page ------------------------------------------------------------------------
export const Scribble = () => (
  <svg class="nb-ul" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5c30-4 58 3 92-1s70 2 104-1M10 8c40-3 90 1 170-3" fill="none" stroke="#1d1916" stroke-width="2" stroke-linecap="round" /></svg>
);
/** Back on the left, named after the page he came from; Contents on the right. The same on every page of the book. */
export const TopNav = ({ parent, contents = true }: { parent: Parent; contents?: boolean }) => {
  const { label, back } = useBack(parent);
  return (
    <nav class="nb-nav">
      <button type="button" class="nb-link nb-back" data-tap="control" onClick={back} aria-label={label === 'Back' ? 'Back' : `Back to ${label}`}><span aria-hidden="true">←</span> <span class="nb-u"><span class="nb-back-t">{label}</span><Scribble /></span></button>
      {contents && <button type="button" class="nb-link" data-tap="control" onClick={go('#/notebook-contents')}><span class="nb-u">Contents<Scribble /></span></button>}
    </nav>
  );
};
