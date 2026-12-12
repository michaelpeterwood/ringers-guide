// A self-contained preview of the whole notebook build (Contents, Staffordshire, Horton and its pages, chamber, ringing), scaled to fit any window.
import { render } from 'preact';
import { Notebook, NotebookChamber, NotebookRinging } from './design/notebook';
import { NotebookBoards, NotebookChurch, NotebookContents, NotebookCounty, NotebookListen } from './design/notebook-pages';
import { TurnUpright } from './design/turn-upright';
import { FLOW, applyTextScale, matches } from './design/layout';
import './design/design.css';

const fit = document.getElementById('fit')!;
const size = () => {
  // Upright screens and sideways phones get the flowing layout; only a sideways iPad gets the scaled stage.
  if (matches(FLOW)) { fit.style.transform = ''; return; }
  const k = Math.min(innerWidth / 1180, innerHeight / 820);
  fit.style.transform = `scale(${k}) translate(-50%, -50%)`;
};
addEventListener('resize', size);
size();

const PAGES: Record<string, () => preact.JSX.Element> = {
  '#/notebook-contents': () => <NotebookContents />,
  '#/notebook-county': () => <NotebookCounty />,
  '#/notebook-listen': () => <NotebookListen />,
  '#/notebook-boards': () => <NotebookBoards />,
  '#/notebook-church': () => <NotebookChurch />,
  '#/notebook-chamber': () => <><NotebookChamber /><TurnUpright /></>,
  '#/notebook': () => <Notebook />,
  // Straight to the ringing screen (?rope=3&piece=2, add &auto=1 to have the bell rung for you), for the design checks.
  '#/notebook-ringing': () => <><NotebookRinging /><TurnUpright /></>,
};
const app = document.getElementById('app')!;
const show = () => {
  applyTextScale();
  const route = location.hash.split('?')[0];
  const page = PAGES[route] ?? PAGES['#/notebook'];
  render(null, app);          // unmount the last page so its sound stops
  render(page(), app);
  scrollTo(0, 0);
};
addEventListener('hashchange', show);
// Larger Text can change while the page is in the background.
addEventListener('visibilitychange', () => { if (!document.hidden) applyTextScale(); });
show();
