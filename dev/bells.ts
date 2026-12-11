// Developer listening page; see bells.html.
import { createRing, type Ring } from '../src/audio/ring';
import { HORTON_TENOR_HZ } from '../src/audio/voice';
import { builtInMethods } from '../src/ringing/method';
import type { Speed } from '../src/ringing/rhythm';
import { plainCourseTouch } from '../src/ringing/touch';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
let ring: Ring | null = null;

$('ring').addEventListener('click', async () => {
  await ring?.close();
  const speed = $<HTMLSelectElement>('speed').value as Speed;
  ring = createRing({ bells: 6, tenorLb: 919, tenorHz: HORTON_TENOR_HZ, speed });
  const method = builtInMethods(6)[$<HTMLSelectElement>('method').value === 'hunt' ? 1 : 0];
  const touch = plainCourseTouch(method, 6);
  ring.ring(touch);
  const current = ring;
  const show = () => {
    if (ring !== current) return;
    const log = current.engine.log;
    const gaps = log.slice(1).map((s, i) => s.at - log[i].at);
    $('log').textContent =
      `${log.length} strikes, audio ${current.audioState()}\n` +
      `gaps (ms): ${gaps.slice(-13).map((g) => Math.round(g * 1000)).join(' ')}\n` +
      touch.calls.map((c) => `row ${c.row}: ${c.words}`).join('\n');
    if (current.scheduler.running) requestAnimationFrame(show);
  };
  show();
});

$('stand').addEventListener('click', () => ring?.stand());
