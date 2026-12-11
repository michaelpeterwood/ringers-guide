import { describe, expect, it } from 'vitest';
import { type EngineContext, createBellEngine } from './engine';
import { HORTON_TENOR_HZ } from './voice';

function fakeContext() {
  const starts: { buffer: unknown; when: number }[] = [];
  const ctx: EngineContext & { currentTime: number } = {
    currentTime: 0,
    sampleRate: 8000,
    destination: {},
    createBuffer: (_c, length) => {
      const data = new Float32Array(length);
      return { data, copyToChannel: (d: Float32Array) => data.set(d) };
    },
    createBufferSource() {
      const node = {
        buffer: null as unknown,
        connect: () => undefined,
        start: (when: number) => void starts.push({ buffer: node.buffer, when }),
      };
      return node;
    },
    createGain: () => ({ gain: { value: 1 }, connect: () => undefined }),
  };
  return { ctx, starts };
}

describe('bell engine (F-06)', () => {
  it('makes one generic voice per bell and strikes it at the exact time asked', () => {
    const { ctx, starts } = fakeContext();
    const engine = createBellEngine(ctx, { bells: 6, tenorHz: HORTON_TENOR_HZ });
    expect(engine.generic).toBe(true);
    ctx.currentTime = 1.7;
    engine.strike(1, 2.0);
    engine.strike(6, 2.3231);
    expect(starts.map((s) => s.when)).toEqual([2.0, 2.3231]);
    expect(starts[0].buffer).not.toBe(starts[1].buffer);
    expect(engine.log).toEqual([
      { bell: 1, at: 2.0, handedOverAt: 1.7 },
      { bell: 6, at: 2.3231, handedOverAt: 1.7 },
    ]);
  });

  it('refuses a bell it does not have', () => {
    const { ctx } = fakeContext();
    const engine = createBellEngine(ctx, { bells: 6, tenorHz: HORTON_TENOR_HZ });
    expect(() => engine.strike(7, 1)).toThrow(RangeError);
  });
});
