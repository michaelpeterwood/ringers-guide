/**
 * Getting sound out on iPhone and iPad (F-08).
 *
 * Safari only lets audio start inside a tap, and by default an iPhone with its
 * ringer switch on silent mutes web audio. Asking for a "playback" audio
 * session lets the bells sound like music would. The first tap the person makes
 * anyway (choosing a rope, say) unlocks sound, so the app never needs a
 * separate "tap to enable audio" message.
 *
 * Nothing here draws anything. When sound cannot start, the result says why, so
 * a screen can show its plain-words message.
 */

export type AudioState = 'ready' | 'needs-tap' | 'unavailable';

/** The parts of AudioContext this file uses, so tests can pass a fake. */
export interface UnlockableContext {
  readonly state: string;
  readonly sampleRate: number;
  resume(): Promise<void>;
  createBuffer(channels: number, length: number, sampleRate: number): unknown;
  createBufferSource(): { buffer: unknown; connect(node: unknown): unknown; start(when?: number): void };
  readonly destination: unknown;
}

interface AudioSessionNavigator {
  audioSession?: { type: string };
}

/**
 * Ask for a playback audio session so the ringer switch on silent does not mute
 * the bells. Safari 16.4 and later supports this; elsewhere it does nothing.
 * Returns true if the session type was set.
 */
export function usePlaybackSession(nav: unknown = globalThis.navigator): boolean {
  const session = (nav as AudioSessionNavigator | undefined)?.audioSession;
  if (!session) return false;
  try {
    session.type = 'playback';
    return session.type === 'playback';
  } catch {
    return false;
  }
}

export function audioState(ctx: UnlockableContext | null): AudioState {
  if (!ctx) return 'unavailable';
  return ctx.state === 'running' ? 'ready' : 'needs-tap';
}

/**
 * Call from inside a tap handler, before anything else in it awaits.
 * Resumes the context and plays one silent sample, which is what older
 * Safari versions need to open the audio path.
 */
export async function unlockAudio(ctx: UnlockableContext): Promise<AudioState> {
  const source = ctx.createBufferSource();
  source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  source.connect(ctx.destination);
  source.start(0);
  try {
    await ctx.resume();
  } catch {
    return 'needs-tap';
  }
  return audioState(ctx);
}

/**
 * Listen for the first tap anywhere on the page and unlock sound with it.
 * Returns a function that stops listening.
 */
export function unlockOnFirstTap(
  target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>,
  ctx: UnlockableContext,
  onChange: (state: AudioState) => void = () => {},
): () => void {
  const events = ['pointerdown', 'touchend', 'keydown'] as const;
  const handler = () => {
    void unlockAudio(ctx).then((state) => {
      onChange(state);
      if (state === 'ready') stop();
    });
  };
  const stop = () => events.forEach((e) => target.removeEventListener(e, handler));
  events.forEach((e) => target.addEventListener(e, handler));
  return stop;
}
