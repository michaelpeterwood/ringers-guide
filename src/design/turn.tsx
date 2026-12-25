// Turning pages. Nothing in the notebook scrolls: whatever does not fit on a page carries on over the leaf, and
// "Turn the page" turns to it. The browser's own columns cut the pages, one column to a page, so no row or line is split.
import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { keepPlace, restorePlace, setBook } from './nav';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEAF_MS = 600;   // as long as np-fwd in notebook.css

/** The page an element starts on. The pages lie side by side, each exactly as wide as the box that holds them. */
const pageOf = (e: Element, box: DOMRect) => Math.max(0, Math.floor((e.getBoundingClientRect().left - box.left) / box.width + 0.01));

/** "Turn the page" and "Back a page", the same wherever pages turn. */
export const TurnButton = ({ dir, turn }: { dir: 1 | -1; turn: () => void }) => (
  <button type="button" class={`np-turn ${dir === 1 ? 'is-next' : 'is-prev'}`} data-tap="control" data-turn={dir} onClick={turn}>
    {dir === 1 ? <><span>Turn<span class="np-turn-w"> the page</span></span> <span aria-hidden="true">→</span></> : <><span aria-hidden="true">←</span> <span>Back<span class="np-turn-w"> a page</span></span></>}
  </button>
);

/** A copy of one page's content, to draw on the paper leaf as it turns. A long list copies only the rows on that page. */
function copyOf(sheet: HTMLElement, page: number): HTMLElement {
  const box = sheet.getBoundingClientRect();
  const list = sheet.matches('.np-index') ? sheet : sheet.querySelector<HTMLElement>('.np-index');
  const rows = list ? [...list.children] : [];
  const here = rows.filter((e) => pageOf(e, box) === page);
  const wholly = list && here.length > 0 && (list === sheet || pageOf(list, box) < page);
  if (!wholly) {
    // Rows past this page cannot move anything on it, so they are left out of the copy.
    const last = here.length ? rows.indexOf(here[here.length - 1]) : rows.findIndex((e) => pageOf(e, box) > page) - 1;
    const copy = sheet.cloneNode(rows.length <= 60) as HTMLElement;
    if (rows.length > 60) {
      const thin = (from: Element, to: Element) => { for (const c of from.childNodes) { if (c === list) { const l = c.cloneNode(false) as Element; l.append(...rows.slice(0, last + 1).map((r) => r.cloneNode(true))); to.append(l); } else if (c instanceof Element && c.contains(list)) { const d = c.cloneNode(false) as Element; thin(c, d); to.append(d); } else to.append(c.cloneNode(true)); } };
      thin(sheet, copy);
    }
    copy.style.setProperty('--p', String(page));
    return copy;
  }
  let copy = list.cloneNode(false) as HTMLElement;
  copy.append(...here.map((e) => e.cloneNode(true)));
  for (let up = list; up !== sheet; ) { up = up.parentElement!; const wrap = up.cloneNode(false) as HTMLElement; wrap.append(copy); copy = wrap; }
  copy.style.setProperty('--p', '0');
  return copy;
}

/** A sheet of paper laid over the page, with a copy of a page's content exactly where it stands on the page itself. */
function paper(win: HTMLElement, content: HTMLElement, kind: string): HTMLElement {
  const nb = win.closest<HTMLElement>('.nb')!;
  const N = nb.getBoundingClientRect(), W = win.getBoundingClientRect(), k = N.width / nb.offsetWidth || 1;
  const open = nb.offsetWidth > nb.offsetHeight;   // an open book shows two pages, and only the right-hand one turns
  const from = open ? N.width / 2 : 0;
  const leaf = document.createElement('div');
  leaf.className = `tp-leaf ${kind}${open ? ' is-half' : ''}`;
  leaf.setAttribute('aria-hidden', 'true');
  leaf.inert = true;
  leaf.style.backgroundImage = nb.style.backgroundImage;
  const at = document.createElement('div');
  at.className = 'tp-win';
  at.style.cssText = `position:absolute;left:${(W.left - N.left - from) / k}px;top:${(W.top - N.top) / k}px;width:${W.width / k}px;height:${W.height / k}px`;
  at.append(content);
  leaf.append(at);
  nb.append(leaf);
  return leaf;
}

type Props = {
  /** Whether this holds the pages here. Off, its contents are laid out as if it were not there. */
  on: boolean;
  class?: string; sheetClass?: string; label?: string; live?: boolean;
  /** When this changes the pages are new ones, so he starts again from the first. */
  fresh?: string;
  /** Words for a way back to the first page, where the letters are. */
  start?: string;
  children: preact.ComponentChildren;
};

export function Leaves({ on, class: cls = '', sheetClass = '', label, live, fresh = '', start, children }: Props) {
  const win = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLElement>(null);
  const at = useRef(0);
  const [, draw] = useState(0);
  const [count, setCount] = useState(1);
  const pages = useRef(1);

  const measure = useCallback(() => {
    if (!sheet.current || !end.current) return;
    const box = sheet.current.getBoundingClientRect();
    if (!box.width) return;
    pages.current = pageOf(end.current, box) + 1;
    if (at.current > pages.current - 1) { at.current = pages.current - 1; draw((n) => n + 1); }
    setCount(pages.current);
  }, []);
  /** Shows a page. turning: with the paper leaf, as when he taps "Turn the page". */
  const show = useCallback((to: number, turning = false) => {
    const w = win.current, s = sheet.current;
    if (!w || !s) return;
    measure();
    const from = at.current, page = Math.min(Math.max(0, to), pages.current - 1);
    if (page === from) return;
    const nb = w.closest('.nb')!;
    nb.querySelectorAll('.tp-leaf').forEach((x) => x.remove());
    if (turning && !calm()) {
      // Forward, the page he leaves lifts off the next one. Back, the earlier page comes down over the one he leaves.
      const laid = page > from ? [paper(w, copyOf(s, from), 'is-fwd')] : [paper(w, copyOf(s, from), 'is-still'), paper(w, copyOf(s, page), 'is-back')];
      setTimeout(() => laid.forEach((x) => x.remove()), LEAF_MS + 20);
    }
    at.current = page;
    s.style.setProperty('--p', String(page));
    draw((n) => n + 1);
    if (turning) keepPlace();
  }, []);

  useLayoutEffect(() => {
    if (!on) { at.current = 0; return; }
    const rows = () => [...sheet.current!.querySelectorAll<HTMLElement>('[data-row]')];
    const book = {
      page: () => at.current,
      show: (n: number, turning?: boolean) => show(n, turning),
      pageOf: (row: string) => { const e = rows().find((x) => x.dataset.row === row); return e ? pageOf(e, sheet.current!.getBoundingClientRect()) : -1; },
      firstRow: () => {
        // The rows run on in order, so the first on this page is found by halving: a letter can hold hundreds.
        const all = rows(), box = sheet.current!.getBoundingClientRect();
        let lo = 0, hi = all.length;
        while (lo < hi) { const m = (lo + hi) >> 1; if (pageOf(all[m], box) < at.current) lo = m + 1; else hi = m; }
        return all[lo] && pageOf(all[lo], box) === at.current ? all[lo].dataset.row! : '';
      },
    };
    setBook(book);
    let queued = 0;
    const later = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(measure); };
    const fit = () => { restorePlace(); later(); };   // the pages are cut afresh, so find his row again
    let size = '';
    const ro = new ResizeObserver(() => { const w = win.current; const now = w ? `${w.clientWidth}/${w.clientHeight}` : ''; if (size && now !== size) fit(); size = now; });
    ro.observe(win.current!);
    const mo = new MutationObserver(later);
    mo.observe(sheet.current!, { childList: true, subtree: true });
    let live = true;
    if (document.fonts.status !== 'loaded') void document.fonts.ready.then(() => { if (live) fit(); });
    // The keyboard and VoiceOver move to things on other pages by scrolling them into view: turn to that page instead.
    const w = win.current!;
    const moved = () => { if (!w.scrollLeft && !w.scrollTop) return; const by = Math.round(w.scrollLeft / w.clientWidth); w.scrollLeft = 0; w.scrollTop = 0; if (by) show(at.current + by); };
    w.addEventListener('scroll', moved);
    return () => { live = false; setBook(null, book); cancelAnimationFrame(queued); ro.disconnect(); mo.disconnect(); w.removeEventListener('scroll', moved); };
  }, [on]);
  const was = useRef(fresh);
  useLayoutEffect(() => {
    if (was.current !== fresh) { was.current = fresh; if (on) { show(0); keepPlace(); } }
    if (on) measure();
  });

  const page = on ? at.current : 0;
  return (
    <div class={`tp${on ? ` is-on ${cls}` : ''}`}>
      <div class="tp-win" ref={win}>
        <div class={`tp-sheet ${sheetClass}`} ref={sheet} style={{ '--p': page }} role={label ? 'group' : undefined} aria-label={label} aria-live={live ? 'polite' : undefined}>
          {children}
          <i class="tp-end" ref={end} aria-hidden="true" />
        </div>
      </div>
      {on && (
        <div class="tp-foot">
          {count > 1 && <>
            {page > 0 ? <TurnButton dir={-1} turn={() => show(at.current - 1, true)} /> : <span />}
            {start && page > 0
              ? <button type="button" class="tp-n tp-start" data-tap="control" onClick={() => show(0, true)}><span>{page + 1} of {count}</span><b>{start}</b></button>
              : <span class="tp-n">{page + 1} of {count}</span>}
            {page < count - 1 ? <TurnButton dir={1} turn={() => show(at.current + 1, true)} /> : <span />}
          </>}
        </div>
      )}
    </div>
  );
}

/** The letters a long list runs through. A tap turns straight to the first name under that letter. */
export const Letters = ({ names, turnTo }: { names: [name: string, row: string][]; turnTo: (row: string) => void }) => {
  const first = new Map<string, string>();
  for (const [name, row] of names) { const l = name[0]?.toUpperCase(); if (l && !first.has(l)) first.set(l, row); }
  return (
    <div class="np-letters" role="group" aria-label="Turn to a letter">
      {[...first].map(([l, row]) => <button type="button" class="np-letter" data-tap="control" aria-label={`Turn to ${l}`} onClick={() => turnTo(row)}>{l}</button>)}
    </div>
  );
};
