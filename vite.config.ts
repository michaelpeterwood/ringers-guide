import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

// Writes sw.js: the notebook, its pictures and the fonts it uses are kept on the device, so it opens without a connection.
function offline(): Plugin {
  return {
    name: 'ringers-guide-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f) || /-latin-[^/]*\.woff2$/.test(f) && !/latin-ext/.test(f));
      // photos/ holds the photographs of his own towers, so those work offline.
      const pub = ['nb', 'icons', 'photos'].filter((d) => existsSync(`public/${d}`)).flatMap((d) => readdirSync(`public/${d}`).map((f) => `${d}/${f}`));
      const files = ['./', 'manifest.webmanifest', ...pub, ...built];
      // The records, towers and histories keep their names when their contents change, so their contents count too:
      // otherwise a device that has seen the app would go on showing the old ones.
      const data = ['.', 'stories'].flatMap((d) => (existsSync(`public/${d}`) ? readdirSync(`public/${d}`).filter((f) => f.endsWith('.json')).sort().map((f) => `public/${d}/${f}`) : []));
      const hash = createHash('sha1').update(files.join('|'));
      for (const f of data) hash.update(readFileSync(f));
      const version = hash.digest('hex').slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `// Generated at build. Keeps the app usable offline.
const CACHE = 'ringers-guide-${version}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ringers-guide-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {   // the page itself: the newest when online, the kept copy when not
    e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); return res; }).catch(() => caches.match('./', { cacheName: CACHE })));
    return;
  }
  e.respondWith(caches.match(r, { ignoreVary: true }).then((hit) => hit || fetch(r).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); } return res; })));
});
` });
    },
  };
}

// Served from https://michaelpeterwood.github.io/ringers-guide/
export default defineConfig({
  base: '/ringers-guide/',
  plugins: [preact(), offline()],
});
