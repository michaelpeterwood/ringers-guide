import { render } from 'preact';
import { App } from './app';
import { Gallery, GallerySecond } from './design/gallery';
import { Book, Book2 } from './design/book';
import { isNotebook, startNotebook } from './design/shell';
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
else if (isNotebook(route)) startNotebook(root);
else if (route === '#/book2') render(<Book2 />, root);
else if (route === '#/design2') render(<GallerySecond />, root);
else render(<App />, root);
// Notebook pages switch in place; the older design routes reload.
addEventListener('hashchange', (e) => { if (!(isNotebook(new URL(e.oldURL).hash) && isNotebook(location.hash))) location.reload(); });
// Keep a copy on the device so the notebook opens without a connection (built site only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`); });
