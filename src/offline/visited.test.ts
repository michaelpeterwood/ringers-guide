import { describe, expect, it } from 'vitest';
import { activate } from './swCore';
import { type KeptCache, MAX_PHOTOS, VISITED_CACHE, respondVisited, visitedRoute } from './visited';

const ORIGIN = 'https://example.test';
const BASE = '/ringers-guide/';
const PHOTO = 'https://photos.example.org/church.jpg';
const DATA = ORIGIN + BASE + 'data/staffordshire.json';

function fakeCaches() {
  const stores = new Map<string, Map<string, Response>>();
  const open = async (name: string): Promise<KeptCache> => {
    if (!stores.has(name)) stores.set(name, new Map());
    const c = stores.get(name)!;
    return {
      async match(r) {
        return c.get(r.url)?.clone();
      },
      async put(r, res) {
        c.set(r.url, res);
      },
      async keys() {
        return [...c.keys()].map((u) => new Request(u));
      },
      async delete(r) {
        return c.delete(r.url);
      },
    };
  };
  return { caches: { open }, stores };
}

const image = (u: string) => {
  const r = new Request(u);
  Object.defineProperty(r, 'destination', { value: 'image' });
  return r;
};
const offline = () => Promise.reject(new TypeError('offline'));

describe('visitedRoute (C-09)', () => {
  it('keeps tower data from this site and photographs from other sites', () => {
    expect(visitedRoute(new Request(DATA), ORIGIN, BASE)).toBe('tower-data');
    expect(visitedRoute(image(PHOTO), ORIGIN, BASE)).toBe('photo');
  });

  it('leaves everything else alone', () => {
    expect(visitedRoute(new Request(ORIGIN + BASE + 'assets/a.js'), ORIGIN, BASE)).toBeNull();
    expect(visitedRoute(new Request(PHOTO), ORIGIN, BASE)).toBeNull();
    expect(visitedRoute(new Request(DATA, { method: 'POST' }), ORIGIN, BASE)).toBeNull();
    expect(visitedRoute(image('http://photos.example.org/a.jpg'), ORIGIN, BASE)).toBeNull();
  });
});

describe('respondVisited', () => {
  it('opens a visited tower with the connection off', async () => {
    const { caches } = fakeCaches();
    await respondVisited(new Request(DATA), 'tower-data', caches, ORIGIN, async () => new Response('{"towers":1}'));
    const r = await respondVisited(new Request(DATA), 'tower-data', caches, ORIGIN, offline);
    expect(await r.text()).toBe('{"towers":1}');
  });

  it('prefers fresh tower data when there is a connection', async () => {
    const { caches } = fakeCaches();
    await respondVisited(new Request(DATA), 'tower-data', caches, ORIGIN, async () => new Response('old'));
    const r = await respondVisited(new Request(DATA), 'tower-data', caches, ORIGIN, async () => new Response('new'));
    expect(await r.text()).toBe('new');
  });

  it('does not keep a failed answer for tower data', async () => {
    const { caches, stores } = fakeCaches();
    await respondVisited(new Request(DATA), 'tower-data', caches, ORIGIN, async () => new Response('x', { status: 500 }));
    expect(stores.get(VISITED_CACHE)!.size).toBe(0);
  });

  it('shows a kept photograph without the network', async () => {
    const { caches } = fakeCaches();
    await respondVisited(image(PHOTO), 'photo', caches, ORIGIN, async () => new Response('jpeg'));
    const r = await respondVisited(image(PHOTO), 'photo', caches, ORIGIN, () => {
      throw new Error('network used');
    });
    expect(await r.text()).toBe('jpeg');
  });

  it('answers an error for a photograph it cannot get, so the page shows the frame', async () => {
    const { caches } = fakeCaches();
    const r = await respondVisited(image(PHOTO), 'photo', caches, ORIGIN, offline);
    expect(r.status).toBe(504);
  });

  it('fetches only what was asked for, never anything ahead', async () => {
    const { caches } = fakeCaches();
    const asked: string[] = [];
    await respondVisited(image(PHOTO), 'photo', caches, ORIGIN, async (r) => {
      asked.push(r.url);
      return new Response('jpeg');
    });
    expect(asked).toEqual([PHOTO]);
  });

  it(`keeps at most ${MAX_PHOTOS} photographs, dropping the oldest, and never drops tower data`, async () => {
    const { caches, stores } = fakeCaches();
    await respondVisited(new Request(DATA), 'tower-data', caches, ORIGIN, async () => new Response('{}'));
    for (let i = 0; i <= MAX_PHOTOS; i++) {
      await respondVisited(image(`https://photos.example.org/${i}.jpg`), 'photo', caches, ORIGIN, async () => new Response(String(i)));
    }
    const kept = stores.get(VISITED_CACHE)!;
    expect(kept.size).toBe(MAX_PHOTOS + 1);
    expect(kept.has('https://photos.example.org/0.jpg')).toBe(false);
    expect(kept.has(`https://photos.example.org/${MAX_PHOTOS}.jpg`)).toBe(true);
    expect(kept.has(DATA)).toBe(true);
  });

  it('is left alone when an app update clears old app caches', async () => {
    const deleted: string[] = [];
    await activate(
      {
        open: async () => ({}) as never,
        keys: async () => ['rg-app-v1', VISITED_CACHE],
        delete: async (n) => {
          deleted.push(n);
          return true;
        },
      },
      { version: 'v2', base: BASE, files: [] },
    );
    expect(deleted).toEqual(['rg-app-v1']);
  });
});
