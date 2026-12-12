import { render } from 'preact';
import { App } from './app';
import { Notebook, NotebookChamber, NotebookRinging } from './design/notebook';
import { NotebookBoards, NotebookChurch, NotebookContents, NotebookCounty, NotebookListen } from './design/notebook-pages';
import { TurnUpright } from './design/turn-upright';
import type { TextSetting } from './design/tokens';
import { applyTextScale } from './design/layout';
import './design/design.css';
import './app.css';

// The notebook pages, one route each, for working on them. The default route is the holding page the live site shows.
// The pre-notebook design pages (#/design, #/design2, #/sample, #/contents, #/book, #/book2) were retired on 12 Dec 2026.
const [route, query = ''] = location.hash.split('?');
const text = (new URLSearchParams(query).get('text') ?? 'standard') as TextSetting;
document.documentElement.dataset.text = text;
applyTextScale();
const root = document.getElementById('app')!;
const PAGES: Record<string, () => preact.JSX.Element> = {
  '#/notebook': () => <Notebook />,
  '#/notebook-contents': () => <NotebookContents />,
  '#/notebook-county': () => <NotebookCounty />,
  '#/notebook-listen': () => <NotebookListen />,
  '#/notebook-boards': () => <NotebookBoards />,
  '#/notebook-church': () => <NotebookChurch />,
  '#/notebook-chamber': () => <><NotebookChamber /><TurnUpright /></>,
  '#/notebook-ringing': () => <><NotebookRinging /><TurnUpright /></>,
};
render((PAGES[route] ?? (() => <App />))(), root);
addEventListener('hashchange', () => location.reload());
