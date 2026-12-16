// The notebook's frame and page switching, shared by the real site and the preview build.
import { render } from 'preact';
import type { JSX } from 'preact';
import { Notebook, NotebookChamber, NotebookRinging } from './notebook';
import { NotebookBoards, NotebookChurch, NotebookContents, NotebookCounty, NotebookListen } from './notebook-pages';
import './shell.css';

export const PHONE = '(max-width: 1100px) and (orientation: portrait), (max-height: 500px) and (orientation: landscape)';
const PAGES: Record<string, () => JSX.Element> = {
  '#/notebook-contents': () => <NotebookContents />,
  '#/notebook-county': () => <NotebookCounty />,
  '#/notebook-listen': () => <NotebookListen />,
  '#/notebook-boards': () => <NotebookBoards />,
  '#/notebook-church': () => <NotebookChurch />,
  '#/notebook-chamber': () => <NotebookChamber />,
  '#/notebook-ringing': () => <NotebookRinging />,
  '#/notebook': () => <Notebook />,
};
export const isNotebook = (hash: string) => hash.split('?')[0] in PAGES;

/** Wraps the app in the scaled stage and shows the page for the current address, switching pages without a reload. */
export function startNotebook(app: HTMLElement): void {
  const fit = document.createElement('div');
  fit.id = 'fit';
  app.replaceWith(fit);
  fit.appendChild(app);
  document.documentElement.classList.add('nb-shell');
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
