import { render } from 'preact';
import { App } from './app';
import { isNotebook, startNotebook } from './design/shell';
import type { TextSetting } from './design/tokens';
import './design/design.css';
import './app.css';

// The notebook pages, or the holding page for any other address.
const [route, query = ''] = location.hash.split('?');
const text = (new URLSearchParams(query).get('text') ?? 'standard') as TextSetting;
document.documentElement.dataset.text = text;
const root = document.getElementById('app')!;
if (isNotebook(route)) startNotebook(root);
else render(<App />, root);
// Notebook pages switch in place; anything else reloads.
addEventListener('hashchange', (e) => { if (!(isNotebook(new URL(e.oldURL).hash) && isNotebook(location.hash))) location.reload(); });
// Keep a copy on the device so the notebook opens without a connection (built site only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`); });
