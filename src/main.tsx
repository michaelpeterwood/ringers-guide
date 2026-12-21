import { startNotebook } from './design/shell';
import './design/design.css';

// Every address opens the notebook. With nothing after the site's address, that is Horton's page.
startNotebook(document.getElementById('app')!);
// Keep a copy on the device so the notebook opens without a connection (built site only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`); });
