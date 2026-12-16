import { render } from 'preact';
import { App } from './app';
import { Gallery, GallerySecond } from './design/gallery';
import { Book, Book2 } from './design/book';
import { Notebook, NotebookChamber, NotebookRinging } from './design/notebook';
import { NotebookBoards, NotebookChurch, NotebookContents, NotebookCounty, NotebookListen } from './design/notebook-pages';
import { Contents } from './design/contents';
import { Sample } from './design/sample';
import type { TextSetting } from './design/tokens';
import './design/design.css';
import './app.css';

// "#/design" shows the component page the design checks measure. "#/design2" is its second sample screen.
const [route, query = ''] = location.hash.split('?');
const text = (new URLSearchParams(query).get('text') ?? 'standard') as TextSetting;
document.documentElement.dataset.text = text;
const root = document.getElementById('app')!;
if (route === '#/design') render(<Gallery initial={text} />, root);
else if (route === '#/sample') render(<Sample skin={new URLSearchParams(query).get('skin') ?? 'current'} />, root);
else if (route === '#/contents') render(<Contents />, root);
else if (route === '#/book') render(<Book />, root);
else if (route === '#/notebook-county') render(<NotebookCounty />, root);
else if (route === '#/notebook-contents') render(<NotebookContents />, root);
else if (route === '#/notebook-listen') render(<NotebookListen />, root);
else if (route === '#/notebook-boards') render(<NotebookBoards />, root);
else if (route === '#/notebook-church') render(<NotebookChurch />, root);
else if (route === '#/notebook-ringing') render(<NotebookRinging />, root);
else if (route === '#/notebook-chamber') render(<NotebookChamber />, root);
else if (route === '#/notebook') render(<Notebook />, root);
else if (route === '#/book2') render(<Book2 />, root);
else if (route === '#/design2') render(<GallerySecond />, root);
else render(<App />, root);
addEventListener('hashchange', () => location.reload());
// Keep a copy on the device so the notebook opens without a connection (built site only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`); });
