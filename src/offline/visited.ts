/**
 * Keeping visited towers offline (C-09).
 *
 * Only what he opens is kept: a tower's data file when he opens it, and a
 * photograph when it is shown. Nothing is fetched ahead, so there is never a
 * big download on mobile data (NFR-12). The kept copies live in their own
 * cache, which app updates leave alone, so a tower he visited last month
 * still opens with the connection off (NFR-06).
 *
 * - Tower data (this site, under data/): the network first, so corrections
 *   are seen, and the kept copy when there is no connection.
 * - Photographs (images from other sites): the kept copy first, as photos do
 *   not change. If a photo cannot be had at all, the answer is an error, so
 *   the page shows its frame instead (NFR-13).
 */

export const VISITED_CACHE = 'rg-visited';
/** At most this many photographs are kept; the oldest go first. */
export const MAX_PHOTOS = 400;

/** The parts of Cache used here. */
export interface KeptCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
  keys(): Promise<readonly Request[]>;
  delete(request: Request): Promise<boolean>;
}

export interface KeptCaches {
  open(name: string): Promise<KeptCache>;
}

export type VisitedRoute = 'tower-data' | 'photo' | null;

/** Which kept-copy rule applies to a request, if any. */
export function visitedRoute(
  request: Pick<Request, 'url' | 'method' | 'destination'>,
  origin: string,
  base: string,
): VisitedRoute {
  if (request.method !== 'GET') return null;
  const url = new URL(request.url);
  if (url.origin === origin) return url.pathname.startsWith(base + 'data/') ? 'tower-data' : null;
  if (url.protocol === 'https:' && request.destination === 'image') return 'photo';
  return null;
}

/** A response worth keeping: a good answer, or an opaque one from another site's image. */
function keepable(r: Response): boolean {
  return r.ok || r.type === 'opaque';
}

const unavailable = () => new Response('', { status: 504, statusText: 'Not available offline' });

async function trimPhotos(cache: KeptCache, origin: string): Promise<void> {
  const photos = (await cache.keys()).filter((r) => new URL(r.url).origin !== origin);
  const extra = photos.length - MAX_PHOTOS;
  for (let i = 0; i < extra; i++) await cache.delete(photos[i]);
}

export async function respondVisited(
  request: Request,
  route: Exclude<VisitedRoute, null>,
  caches: KeptCaches,
  origin: string,
  fetchFn: (r: Request) => Promise<Response>,
): Promise<Response> {
  const cache = await caches.open(VISITED_CACHE);
  if (route === 'tower-data') {
    try {
      const fresh = await fetchFn(request);
      if (fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    } catch {
      return (await cache.match(request)) ?? unavailable();
    }
  }
  const kept = await cache.match(request);
  if (kept) return kept;
  try {
    const fresh = await fetchFn(request);
    if (keepable(fresh)) {
      await cache.put(request, fresh.clone());
      await trimPhotos(cache, origin);
    }
    return fresh;
  } catch {
    return unavailable();
  }
}
