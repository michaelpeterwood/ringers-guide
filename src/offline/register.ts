/**
 * Register the offline worker and connect it to the update gate. Not called
 * yet: main.tsx will call it once the install name and icon are settled.
 */

import { type UpdateGate, createUpdateGate } from './updates';

export function registerOffline(base: string, isBusy: () => boolean): UpdateGate | null {
  if (!('serviceWorker' in navigator)) return null;
  const sw = navigator.serviceWorker;
  let registration: ServiceWorkerRegistration | null = null;
  const gate = createUpdateGate({
    isBusy,
    activate: () => registration?.waiting?.postMessage({ type: 'activate-now' }),
    reload: () => location.reload(),
  });
  const hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    // The first install takes control without a reload; only updates reload.
    if (hadController) gate.controllerChanged();
  });
  void sw.register(`${base}sw.js`, { scope: base }).then((reg) => {
    registration = reg;
    if (reg.waiting && sw.controller) gate.waiting();
    reg.addEventListener('updatefound', () => {
      const incoming = reg.installing;
      incoming?.addEventListener('statechange', () => {
        if (incoming.state === 'installed' && sw.controller) gate.waiting();
      });
    });
  });
  return gate;
}
