// The notebook's frame and page switching, shared by the real site and the preview build.
import { render } from 'preact';
import type { JSX } from 'preact';
import { Notebook, NotebookChamber, NotebookRinging } from './notebook';
import { NotebookBoards, NotebookRecords } from './notebook-boards';
import { NotebookChurch, NotebookContents, NotebookChurches, NotebookCounties, NotebookFind, NotebookListen, NotebookNear, NotebookRang } from './notebook-pages';
import { arrive, keepPlace, lastRow, onArrive, restorePlace, watchPlace, type Move } from './nav';
import { loadPhotos, loadRecords, loadTowers } from './towers';
import './shell.css';

export const PHONE = '(max-width: 1100px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)';
const param = (k: string) => new URLSearchParams(location.hash.split('?')[1] ?? '').get(k) ?? '';
const PAGES: Record<string, () => JSX.Element> = {
  '#/notebook-contents': () => <NotebookContents />,
  '#/notebook-county': () => <NotebookChurches county="Staffordshire" />,   // an old address, kept working
  '#/notebook-listen': () => <NotebookListen />,
  '#/notebook-boards': () => <NotebookBoards />,
  '#/notebook-church': () => <NotebookChurch />,
  '#/notebook-chamber': () => <NotebookChamber />,
  '#/notebook-rang': () => <NotebookRang />,
  '#/notebook-near': () => <NotebookNear />,
  '#/notebook-records': () => <NotebookRecords />,
  '#/notebook-find': () => <NotebookFind />,
  '#/notebook-counties': () => <NotebookCounties />,
  '#/notebook-churches': () => <NotebookChurches county={param('county')} />,
  '#/notebook-tower': () => <Notebook key={param('id')} id={param('id')} />,
  '#/notebook-ringing': () => <NotebookRinging />,
  '#/notebook': () => <Notebook />,
};

/**
 * The device's Larger Text setting, as a factor from 1 to 1.3. Safari on iPhone and iPad reports it through the
 * system body font, which is 17 points at the standard setting. Elsewhere this is 1. "?text=1.3" forces it for checks.
 * It enlarges the notebook pages where they flow (phones and an upright iPad). The wide stage already fills the
 * screen, and the ringing room keeps its own sizes.
 */
export function textScale(): number {
  const forced = +param('text');
  let k = forced;
  if (!(k > 0)) {
    const probe = document.createElement('span');
    probe.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden';
    if (!probe.style.font) return 1;   // not a browser that knows the system body font
    document.body.appendChild(probe);
    k = parseFloat(getComputedStyle(probe).fontSize) / 17;
    probe.remove();
  }
  return Math.min(1.3, Math.max(1, Math.round(k * 20) / 20)) || 1;
}

/** Wraps the app in the scaled stage and shows the page for the current address, switching pages without a reload. */
export function startNotebook(app: HTMLElement): void {
  const fit = document.createElement('div');
  fit.id = 'fit';
  app.replaceWith(fit);
  fit.appendChild(app);
  app.setAttribute('role', 'main');
  document.documentElement.classList.add('nb-shell');
  document.documentElement.style.setProperty('--tz', String(textScale()));
  document.documentElement.classList.toggle('nb-big', textScale() > 1.1);   // the turn buttons use fewer words
  const size = () => {
    if (matchMedia(PHONE).matches) { fit.style.transform = ''; return; }
    const k = Math.min(innerWidth / 1180, innerHeight / 820);
    fit.style.transform = `scale(${k}) translate(-50%, -50%)`;
  };
  addEventListener('resize', size);
  size();
  const page = () => (PAGES[location.hash.split('?')[0]] ?? PAGES['#/notebook'])();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let settled = 0;
  const show = (move: Move) => {
    fit.querySelector('.nb-gone')?.remove();
    if (move === 'room' && !calm.matches) leaveBehind();
    render(null, app);          // unmount the last page so its sound stops
    fit.dataset.move = move;    // how the new page comes in: see shell.css
    // Once it is in, nothing drawn later on this page may play the entrance again: the first pull must never wait for it.
    clearTimeout(settled);
    settled = window.setTimeout(() => { fit.dataset.move = 'first'; }, 420);
    render(page(), app);
    scrollTo(0, 0);
    restorePlace();
    if (move === 'first') return;
    // VoiceOver and the keyboard start from the new page's title, or from the row he left by.
    const row = move === 'back' && lastRow() ? app.querySelector<HTMLElement>(`[data-row="${CSS.escape(lastRow())}"]`) : null;
    (row ?? app.querySelector<HTMLElement>('h1'))?.focus({ preventScroll: true });
  };
  // Going into the ringing room, the page he leaves stays underneath with its sally pulling while the room opens over it.
  const leaveBehind = () => {
    const last = app.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
    if (!last) return;
    last.classList.add('nb-gone');
    last.setAttribute('aria-hidden', 'true');
    last.inert = true;
    last.querySelector('.nb-go')?.classList.add('is-pull');
    fit.appendChild(last);
    setTimeout(() => last.remove(), 460);
  };
  onArrive(show);
  const next = () => { keepPlace(true); show(arrive()); };
  addEventListener('hashchange', next);
  watchPlace();
  show(arrive());
  addEventListener('pagehide', () => keepPlace(true));
  // The iPad and iPhone nudge the whole page up to clear the keyboard: put it back when the typing is done.
  document.addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 50));
  document.addEventListener('touchstart', () => {}, { passive: true });   // lets iOS show the pressed look at once
  // Fetched early, so later pages open with their rows and pictures already there.
  void loadTowers(); void loadRecords(); void loadPhotos();
  // Turning the device draws the page again in its other layout, keeping his place, his rope and anything open.
  const layout = () => `${matchMedia(PHONE).matches}/${matchMedia('(max-height: 500px) and (orientation: landscape)').matches}`;
  let was = layout();
  addEventListener('resize', () => { const now = layout(); if (now === was) return; was = now; fit.dataset.move = 'first'; render(page(), app); restorePlace(); });
}
