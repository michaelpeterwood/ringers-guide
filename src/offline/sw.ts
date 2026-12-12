/**
 * The offline worker. Built to sw.js at the site root by the offline plugin,
 * which puts this build's file list in front of it as self.__RG_BUILD__.
 * Nothing registers it yet: that waits on the install name and icon (F-05).
 */

import { type Build, activate, install, respond, routeFor } from './swCore';
import { respondVisited, visitedRoute } from './visited';

interface ExtendableEvent extends Event {
  waitUntil(p: Promise<unknown>): void;
}
interface FetchEvent extends ExtendableEvent {
  readonly request: Request;
  respondWith(r: Promise<Response>): void;
}
interface MessageEventLike extends Event {
  readonly data: unknown;
}
interface WorkerScope {
  readonly __RG_BUILD__: Build;
  readonly caches: CacheStorage;
  readonly location: { readonly origin: string };
  skipWaiting(): Promise<void>;
  fetch(r: Request): Promise<Response>;
  addEventListener(type: 'install' | 'activate', fn: (e: ExtendableEvent) => void): void;
  addEventListener(type: 'fetch', fn: (e: FetchEvent) => void): void;
  addEventListener(type: 'message', fn: (e: MessageEventLike) => void): void;
}

declare const self: WorkerScope;

const build = self.__RG_BUILD__;

self.addEventListener('install', (e) => e.waitUntil(install(self.caches, build)));
self.addEventListener('activate', (e) => e.waitUntil(activate(self.caches, build)));
self.addEventListener('fetch', (e) => {
  const kept = visitedRoute(e.request, self.location.origin, build.base);
  if (kept) return e.respondWith(respondVisited(e.request, kept, self.caches, self.location.origin, (r) => self.fetch(r)));
  const route = routeFor(e.request, self.location.origin, build);
  if (route === 'network') return;
  e.respondWith(respond(e.request, route, self.caches, build, (r) => self.fetch(r)));
});
// The page asks for the new version only when he is not ringing (see updates.ts).
self.addEventListener('message', (e) => {
  if ((e.data as { type?: string } | null)?.type === 'activate-now') void self.skipWaiting();
});
