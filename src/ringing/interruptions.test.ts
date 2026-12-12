import { describe, expect, it } from 'vitest';
import { type Place, type PlaceStore, createInterruptionGuard, loadPlace, resumeRow } from './interruptions';

class FakePage extends EventTarget {
  hidden = false;
  hide() {
    this.hidden = true;
    this.dispatchEvent(new Event('visibilitychange'));
  }
  show() {
    this.hidden = false;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

class FakeAudio extends EventTarget {
  state = 'running';
  set(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

function fakeRinging(row = 7) {
  const r = { ringing: true, pauses: 0, row };
  return {
    r,
    api: {
      isRinging: () => r.ringing,
      place: (): Place => ({ key: 'plain-bob-minor', row: r.row }),
      pause: () => {
        r.ringing = false;
        r.pauses++;
      },
    },
  };
}

function memoryStore(): PlaceStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe('interruption guard (H-10)', () => {
  it('pauses and keeps the place when the app goes to the background', () => {
    const page = new FakePage();
    const { r, api } = fakeRinging(7);
    const seen: string[] = [];
    const guard = createInterruptionGuard({ page, ringing: api, onPause: (why) => seen.push(why) });
    page.hide();
    expect(r.pauses).toBe(1);
    expect(guard.kept).toEqual({ key: 'plain-bob-minor', row: 7 });
    expect(seen).toEqual(['hidden']);
  });

  it('pauses when the system interrupts the audio, as for a phone call', () => {
    const page = new FakePage();
    const audio = new FakeAudio();
    const { r, api } = fakeRinging();
    createInterruptionGuard({ page, audio, ringing: api });
    audio.set('interrupted');
    expect(r.pauses).toBe(1);
  });

  it('does not restart by itself when the app comes back', () => {
    const page = new FakePage();
    const { r, api } = fakeRinging();
    createInterruptionGuard({ page, ringing: api });
    page.hide();
    page.show();
    expect(r.ringing).toBe(false);
  });

  it('does nothing when nothing is ringing', () => {
    const page = new FakePage();
    const { r, api } = fakeRinging();
    r.ringing = false;
    const guard = createInterruptionGuard({ page, ringing: api });
    page.hide();
    expect(r.pauses).toBe(0);
    expect(guard.kept).toBeNull();
  });

  it('pauses once when hiding fires both visibilitychange and pagehide', () => {
    const page = new FakePage();
    const { r, api } = fakeRinging();
    createInterruptionGuard({ page, ringing: api });
    page.hide();
    page.dispatchEvent(new Event('pagehide'));
    expect(r.pauses).toBe(1);
  });

  it('writes the place to session storage and reads it back only for the same touch', () => {
    const page = new FakePage();
    const store = memoryStore();
    const { api } = fakeRinging(12);
    const guard = createInterruptionGuard({ page, ringing: api, store });
    page.hide();
    expect(loadPlace(store, 'plain-bob-minor')).toEqual({ key: 'plain-bob-minor', row: 12 });
    expect(loadPlace(store, 'grandsire-doubles')).toBeNull();
    guard.clear();
    expect(guard.kept).toBeNull();
    expect(loadPlace(store, 'plain-bob-minor')).toBeNull();
  });

  it('ignores a damaged stored place', () => {
    const store = memoryStore();
    store.setItem('rg-place', '{not json');
    expect(loadPlace(store, 'x')).toBeNull();
    store.setItem('rg-place', JSON.stringify({ key: 'x', row: 2.5 }));
    expect(loadPlace(store, 'x')).toBeNull();
  });

  it('stops listening once disposed', () => {
    const page = new FakePage();
    const { r, api } = fakeRinging();
    const guard = createInterruptionGuard({ page, ringing: api });
    guard.dispose();
    page.hide();
    expect(r.pauses).toBe(0);
  });
});

describe('resumeRow', () => {
  it('carries on from the row after the last one rung, on that row\'s stroke', () => {
    expect(resumeRow({ key: 'x', row: 7 })).toEqual({ row: 8, stroke: 'hand' });
    expect(resumeRow({ key: 'x', row: 8 })).toEqual({ row: 9, stroke: 'back' });
    expect(resumeRow({ key: 'x', row: -1 })).toEqual({ row: 0, stroke: 'hand' });
  });
});
