import { describe, expect, it } from 'vitest';
import { type Build, type Caches, activate, cacheName, install, precacheUrls, respond, routeFor } from './swCore';
import { createUpdateGate } from './updates';
import { buildInfo, hashText } from './vitePlugin';

const build: Build = {
  version: 'v2',
  base: '/ringers-guide/',
  files: ['index.html', 'assets/index-abc.js', 'assets/index-def.css'],
};
const ORIGIN = 'https://example.test';
const url = (p: string) => ORIGIN + p;

function fakeCaches(start: Record<string, string[]> = {}) {
  const store = new Map<string, Map<string, Response>>();
  for (const [k, v] of Object.entries(start)) store.set(k, new Map(v.map((u) => [u, new Response('old')])));
  const caches: Caches = {
    async open(name) {
      if (!store.has(name)) store.set(name, new Map());
      const c = store.get(name)!;
      return {
        async addAll(reqs: RequestInfo[]) {
          for (const r of reqs) c.set(String(r), new Response(`stored ${String(r)}`));
        },
        async match(r: RequestInfo | URL) {
          const key = typeof r === 'string' ? r : r instanceof URL ? r.pathname : new URL(r.url).pathname;
          return c.get(key)?.clone();
        },
      } as Pick<Cache, 'addAll' | 'match'>;
    },
    async keys() {
      return [...store.keys()];
    },
    async delete(name) {
      return store.delete(name);
    },
  };
  return { caches, store };
}

describe('install and activate', () => {
  it('stores every file of the build under the base', async () => {
    const { caches, store } = fakeCaches();
    await install(caches, build);
    expect([...store.get(cacheName('v2'))!.keys()]).toEqual(precacheUrls(build));
    expect(precacheUrls(build)[0]).toBe('/ringers-guide/index.html');
  });

  it('removes only this app\'s older caches', async () => {
    const { caches, store } = fakeCaches({ 'rg-app-v1': [], 'rg-app-v2': [], 'someone-else': [] });
    expect(await activate(caches, build)).toEqual(['rg-app-v1']);
    expect([...store.keys()].sort()).toEqual(['rg-app-v2', 'someone-else']);
  });
});

describe('routeFor', () => {
  const req = (u: string, mode: RequestMode = 'cors', method = 'GET') => ({ url: u, mode, method });

  it('serves this build\'s files from the store', () => {
    expect(routeFor(req(url('/ringers-guide/assets/index-abc.js')), ORIGIN, build)).toBe('precache');
  });

  it('treats opening the app as a page', () => {
    expect(routeFor(req(url('/ringers-guide/'), 'navigate'), ORIGIN, build)).toBe('page');
  });

  it('leaves other sites, other paths and posts to the network', () => {
    expect(routeFor(req('https://upload.wikimedia.org/x.jpg'), ORIGIN, build)).toBe('network');
    expect(routeFor(req(url('/elsewhere/a.js')), ORIGIN, build)).toBe('network');
    expect(routeFor(req(url('/ringers-guide/assets/index-abc.js'), 'cors', 'POST'), ORIGIN, build)).toBe('network');
    expect(routeFor(req(url('/ringers-guide/towers/123.json')), ORIGIN, build)).toBe('network');
  });
});

describe('respond', () => {
  it('answers a stored file without the network', async () => {
    const { caches } = fakeCaches();
    await install(caches, build);
    const r = await respond(new Request(url('/ringers-guide/assets/index-abc.js')), 'precache', caches, build, () => {
      throw new Error('network used');
    });
    expect(await r.text()).toBe('stored /ringers-guide/assets/index-abc.js');
  });

  it('opens the stored app when there is no connection', async () => {
    const { caches } = fakeCaches();
    await install(caches, build);
    const r = await respond(new Request(url('/ringers-guide/')), 'page', caches, build, () =>
      Promise.reject(new TypeError('offline')),
    );
    expect(await r.text()).toBe('stored /ringers-guide/index.html');
  });

  it('prefers the network for the page when it is there', async () => {
    const { caches } = fakeCaches();
    await install(caches, build);
    const r = await respond(new Request(url('/ringers-guide/')), 'page', caches, build, async () => new Response('fresh'));
    expect(await r.text()).toBe('fresh');
  });
});

describe('createUpdateGate', () => {
  function gate(busy: { now: boolean }) {
    const log: string[] = [];
    const g = createUpdateGate({ isBusy: () => busy.now, activate: () => log.push('activate'), reload: () => log.push('reload') });
    return { g, log };
  }

  it('takes a new version at once when nothing is ringing', () => {
    const busy = { now: false };
    const { g, log } = gate(busy);
    g.waiting();
    g.controllerChanged();
    expect(log).toEqual(['activate', 'reload']);
  });

  it('never takes a new version while ringing, and takes it when ringing stops', () => {
    const busy = { now: true };
    const { g, log } = gate(busy);
    g.waiting();
    expect(log).toEqual([]);
    expect(g.state).toBe('waiting');
    busy.now = false;
    g.quiet();
    expect(log).toEqual(['activate']);
  });

  it('holds the reload if ringing started while the new version took over', () => {
    const busy = { now: false };
    const { g, log } = gate(busy);
    g.waiting();
    busy.now = true;
    g.controllerChanged();
    expect(log).toEqual(['activate']);
    expect(g.state).toBe('reload-pending');
    busy.now = false;
    g.quiet();
    expect(log).toEqual(['activate', 'reload']);
  });

  it('reloads only once', () => {
    const { g, log } = gate({ now: false });
    g.waiting();
    g.controllerChanged();
    g.controllerChanged();
    g.quiet();
    expect(log.filter((x) => x === 'reload').length).toBe(1);
  });
});

describe('buildInfo', () => {
  it('lists the files to store, without the worker or source maps', () => {
    const info = buildInfo(['sw.js', 'index.html', 'assets/a.js.map', 'assets/a.js'], '<html>', '/ringers-guide/');
    expect(info.files).toEqual(['assets/a.js', 'index.html']);
    expect(info.base).toBe('/ringers-guide/');
  });

  it('gives a new version when index.html changes', () => {
    const a = buildInfo(['index.html'], '<html>one', '/');
    const b = buildInfo(['index.html'], '<html>two', '/');
    expect(a.version).not.toBe(b.version);
  });

  it('hashes the same text the same way', () => {
    expect(hashText('peal')).toBe(hashText('peal'));
    expect(hashText('peal')).toMatch(/^[0-9a-f]{8}$/);
  });
});
