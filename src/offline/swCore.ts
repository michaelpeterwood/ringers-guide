/**
 * The offline worker's logic (F-05, plumbing only), kept apart from the
 * worker itself so it can be tested.
 *
 * - On install, every file of this build is stored in one cache named for the
 *   build. The new worker then waits: it never takes over by itself, so an
 *   update can never land in the middle of ringing (NFR-15).
 * - On activate, caches from older builds are removed.
 * - Files of this build come from the cache first. Pages fall back to the
 *   stored index.html when there is no connection. Anything else (photos,
 *   data from other sites) goes to the network as normal.
 */

export const CACHE_PREFIX = 'rg-app-';

export function cacheName(version: string): string {
  return CACHE_PREFIX + version;
}

/** The parts of CacheStorage this needs. */
export interface Caches {
  open(name: string): Promise<Pick<Cache, 'addAll' | 'match'>>;
  keys(): Promise<string[]>;
  delete(name: string): Promise<boolean>;
}

export interface Build {
  version: string;
  /** Where the app is served from, ending in a slash, e.g. /ringers-guide/. */
  base: string;
  /** Files of this build, relative to base, e.g. assets/index-abc.js. */
  files: readonly string[];
}

export function precacheUrls(build: Build): string[] {
  const urls = build.files.map((f) => build.base + f.replace(/^\//, ''));
  return [...new Set(urls)];
}

export async function install(caches: Caches, build: Build): Promise<void> {
  const cache = await caches.open(cacheName(build.version));
  await cache.addAll(precacheUrls(build));
}

/** Remove this app's caches from older builds. Returns their names. */
export async function activate(caches: Caches, build: Build): Promise<string[]> {
  const keep = cacheName(build.version);
  const old = (await caches.keys()).filter((k) => k.startsWith(CACHE_PREFIX) && k !== keep);
  await Promise.all(old.map((k) => caches.delete(k)));
  return old;
}

export type Route = 'precache' | 'page' | 'network';

/** How to answer a request. */
export function routeFor(request: Pick<Request, 'url' | 'method' | 'mode'>, origin: string, build: Build): Route {
  if (request.method !== 'GET') return 'network';
  const url = new URL(request.url);
  if (url.origin !== origin || !url.pathname.startsWith(build.base)) return 'network';
  if (request.mode === 'navigate') return 'page';
  return precacheUrls(build).includes(url.pathname) ? 'precache' : 'network';
}

export async function respond(
  request: Request,
  route: Route,
  caches: Caches,
  build: Build,
  fetchFn: (r: Request) => Promise<Response>,
): Promise<Response> {
  if (route === 'network') return fetchFn(request);
  const cache = await caches.open(cacheName(build.version));
  if (route === 'precache') {
    const hit = await cache.match(request);
    return hit ?? fetchFn(request);
  }
  // A page: try the network so a fresh deploy is seen, fall back to the stored app.
  try {
    return await fetchFn(request);
  } catch {
    const shell = await cache.match(build.base + 'index.html');
    if (shell) return shell;
    throw new Error('Offline and the app is not stored yet');
  }
}
