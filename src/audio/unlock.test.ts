import { describe, expect, it } from 'vitest';
import { type UnlockableContext, audioState, unlockAudio, unlockOnFirstTap, usePlaybackSession } from './unlock';

function fakeContext(resumeWorks = true) {
  const started: number[] = [];
  const ctx: UnlockableContext & { state: string } = {
    state: 'suspended',
    sampleRate: 44100,
    destination: {},
    async resume() {
      if (!resumeWorks) throw new Error('not allowed');
      ctx.state = 'running';
    },
    createBuffer: () => ({}),
    createBufferSource: () => ({ buffer: null, connect: () => undefined, start: (w = 0) => void started.push(w) }),
  };
  return { ctx, started };
}

describe('sound on iPhone and iPad (F-08)', () => {
  it('asks for a playback session so the silent switch does not mute the bells', () => {
    const nav = { audioSession: { type: 'auto' } };
    expect(usePlaybackSession(nav)).toBe(true);
    expect(nav.audioSession.type).toBe('playback');
  });

  it('does nothing where the browser has no audio session', () => {
    expect(usePlaybackSession({})).toBe(false);
    expect(usePlaybackSession(undefined)).toBe(false);
  });

  it('unlocks with a silent sample and a resume, inside the tap', async () => {
    const { ctx, started } = fakeContext();
    expect(audioState(ctx)).toBe('needs-tap');
    expect(await unlockAudio(ctx)).toBe('ready');
    expect(started).toEqual([0]);
  });

  it('reports when sound still cannot start, so a screen can say so in plain words', async () => {
    const { ctx } = fakeContext(false);
    expect(await unlockAudio(ctx)).toBe('needs-tap');
    expect(audioState(null)).toBe('unavailable');
  });

  it('uses the first tap the person makes anyway, then stops listening', async () => {
    const { ctx } = fakeContext();
    const target = new EventTarget();
    const states: string[] = [];
    unlockOnFirstTap(target, ctx, (s) => states.push(s));
    target.dispatchEvent(new Event('pointerdown'));
    await new Promise((r) => setTimeout(r, 0));
    target.dispatchEvent(new Event('pointerdown'));
    await new Promise((r) => setTimeout(r, 0));
    expect(states).toEqual(['ready']);
  });
});
