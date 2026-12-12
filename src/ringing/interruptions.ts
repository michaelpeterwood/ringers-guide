/**
 * Surviving interruptions (H-10), without the screen.
 *
 * When the app goes to the background (he switches apps, locks the iPad) or
 * the system takes the audio away (a phone call), ringing pauses at once and
 * the place is kept. Nothing restarts by itself: he carries on with a tap, from
 * the row after the last one rung, so no row is skipped or repeated. Strokes
 * follow the row number, so every rope is still on the stroke it should be.
 * Whether a band would rather start again from rounds is for Michael to say.
 *
 * The place is also written to session storage, so it survives Safari
 * unloading the page in the background. That storage holds only this one
 * place, never his book.
 */

import { type Stroke, strokeOf } from './rhythm';

export type InterruptReason = 'hidden' | 'audio-interrupted';

export interface Place {
  /** Names what was being rung, so a stale place is not resumed in another touch. */
  key: string;
  /** The last row rung before the pause, or -1 if none had been rung. */
  row: number;
}

/** What the guard needs from whatever is ringing. */
export interface Ringing {
  /** True while blows are being struck. */
  isRinging(): boolean;
  place(): Place;
  /** Stop at once. */
  pause(): void;
}

/** The parts of `document` used here. */
export interface PageEvents extends EventTarget {
  readonly hidden: boolean;
}

/** The parts of AudioContext used here. Safari reports 'interrupted' during a call. */
export interface AudioEvents extends EventTarget {
  readonly state: string;
}

/** The parts of sessionStorage used here. */
export interface PlaceStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORE_KEY = 'rg-place';

export interface GuardOptions {
  page: PageEvents;
  audio?: AudioEvents;
  ringing: Ringing;
  store?: PlaceStore;
  onPause?: (reason: InterruptReason, place: Place) => void;
}

export interface InterruptionGuard {
  /** The place kept by the last pause, or null. */
  readonly kept: Place | null;
  /** Forget the kept place (after resuming, or when he chooses something else). */
  clear(): void;
  dispose(): void;
}

/** The row to carry on from after a pause at `place`, and its stroke. */
export function resumeRow(place: Place): { row: number; stroke: Stroke } {
  const row = place.row + 1;
  return { row, stroke: strokeOf(row) };
}

/** A kept place from session storage, if one was written for `key`. */
export function loadPlace(store: PlaceStore, key: string): Place | null {
  try {
    const raw = store.getItem(STORE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Place>;
    if (p.key !== key || typeof p.row !== 'number' || !Number.isInteger(p.row) || p.row < -1) return null;
    return { key: p.key, row: p.row };
  } catch {
    return null;
  }
}

export function createInterruptionGuard(options: GuardOptions): InterruptionGuard {
  let kept: Place | null = null;

  function interrupt(reason: InterruptReason): void {
    if (!options.ringing.isRinging()) return;
    const place = options.ringing.place();
    options.ringing.pause();
    kept = place;
    try {
      options.store?.setItem(STORE_KEY, JSON.stringify(place));
    } catch {
      // Storage full or blocked: the place is still kept in memory.
    }
    options.onPause?.(reason, place);
  }

  const onVisibility = () => {
    if (options.page.hidden) interrupt('hidden');
  };
  const onPageHide = () => interrupt('hidden');
  const onAudio = () => {
    const s = options.audio?.state;
    if (s === 'interrupted' || s === 'suspended') interrupt('audio-interrupted');
  };

  options.page.addEventListener('visibilitychange', onVisibility);
  options.page.addEventListener('pagehide', onPageHide);
  options.audio?.addEventListener('statechange', onAudio);

  return {
    get kept() {
      return kept;
    },
    clear() {
      kept = null;
      try {
        options.store?.removeItem(STORE_KEY);
      } catch {
        // Nothing to do.
      }
    },
    dispose() {
      options.page.removeEventListener('visibilitychange', onVisibility);
      options.page.removeEventListener('pagehide', onPageHide);
      options.audio?.removeEventListener('statechange', onAudio);
    },
  };
}
