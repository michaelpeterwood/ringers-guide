// The notebook's frame and page switching, shared by the real site and the preview build.
import { render } from 'preact';
import type { JSX } from 'preact';
import { Notebook, NotebookChamber, NotebookRinging } from './notebook';
import { NotebookBoards, NotebookChurch, NotebookContents, NotebookChurches, NotebookCounties, NotebookCounty, NotebookFind, NotebookHistory, NotebookListen, NotebookRang, NotebookRecords } from './notebook-pages';
import './shell.css';

export const PHONE = '(max-width: 1100px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)';
const PAGES: Record<string, () => JSX.Element> = {
  '#/notebook-contents': () => <NotebookContents />,
  '#/notebook-county': () => <NotebookCounty />,
  '#/notebook-listen': () => <NotebookListen />,
  '#/notebook-boards': () => <NotebookBoards />,
  '#/notebook-church': () => <NotebookChurch />,
  '#/notebook-history': () => <NotebookHistory />,
  '#/notebook-chamber': () => <NotebookChamber />,
  '#/notebook-rang': () => <NotebookRang />,
  '#/notebook-records': () => <NotebookRecords />,
  '#/notebook-find': () => <NotebookFind />,
  '#/notebook-counties': () => <NotebookCounties />,
  '#/notebook-churches': () => <NotebookChurches />,
  '#/notebook-tower': () => { const id = new URLSearchParams(location.hash.split('?')[1] ?? '').get('id') ?? ''; return <Notebook key={id} id={id} />; },
  '#/notebook-ringing': () => <NotebookRinging />,
  '#/notebook': () => <Notebook />,
};
export const isNotebook = (hash: string) => hash.split('?')[0] in PAGES;

/**
 * The device's Larger Text setting, as a factor from 1 to 1.3. Safari on iPhone and iPad reports it through the
 * system body font, which is 17 points at the standard setting. Elsewhere this is 1. "?text=1.3" forces it for checks.
 * It enlarges the notebook pages where they flow (phones and an upright iPad). The wide stage already fills the
 * screen, and the ringing room keeps its own sizes.
 */
export function textScale(): number {
  const forced = +(new URLSearchParams(location.hash.split('?')[1] ?? '').get('text') ?? '');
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
  document.documentElement.classList.add('nb-shell');
  document.documentElement.style.setProperty('--tz', String(textScale()));
  const size = () => {
    if (matchMedia(PHONE).matches) { fit.style.transform = ''; return; }
    const k = Math.min(innerWidth / 1180, innerHeight / 820);
    fit.style.transform = `scale(${k}) translate(-50%, -50%)`;
  };
  addEventListener('resize', size);
  size();
  const show = () => {
    const page = PAGES[location.hash.split('?')[0]] ?? PAGES['#/notebook'];
    render(null, app);          // unmount the last page so its sound stops
    render(page(), app);
    scrollTo(0, 0);
  };
  addEventListener('hashchange', show);
  show();
  // The rope layout is chosen when the app loads. If a phone is turned between upright and sideways, load again,
  // but never in the middle of ringing.
  const layout = () => `${matchMedia(PHONE).matches}/${matchMedia('(max-height: 500px) and (orientation: landscape)').matches}`;
  let was = layout();
  addEventListener('resize', () => { const now = layout(); if (now !== was) { was = now; if (!document.querySelector('.nr')) location.reload(); } });
}
