// The ringing room is laid out for a sideways iPad and an upright phone. On a sideways phone the room would be too
// short to ring in with every word at 18pt, so this note asks him to turn the phone upright. It sits outside the
// ringing code, over the room, and goes away as soon as the phone is upright.
import { useEffect, useState } from 'preact/hooks';
import { SIDEWAYS_PHONE, matches } from './layout';

// The room picks its rope layout when it first loads. If it loaded sideways, turning upright reloads it so the
// ropes are laid out for the upright phone.
const loadedSideways = matches(SIDEWAYS_PHONE);

export function TurnUpright() {
  const [sideways, setSideways] = useState(loadedSideways);
  useEffect(() => {
    const check = () => {
      const now = matches(SIDEWAYS_PHONE);
      if (loadedSideways && !now) { location.reload(); return; }
      setSideways(now);
    };
    addEventListener('resize', check);
    addEventListener('orientationchange', check);
    return () => { removeEventListener('resize', check); removeEventListener('orientationchange', check); };
  }, []);
  if (!sideways) return null;
  return (
    <div class="nb-turn" role="dialog" aria-modal="true" aria-labelledby="nb-turn-h">
      <div class="nb-turn-card">
        <svg class="nb-turn-i" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="20" y="8" width="24" height="44" rx="5" fill="none" stroke="currentColor" stroke-width="4" />
          <path d="M8 40a24 24 0 0 0 14 18" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
          <path d="M16 58h7v-7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <p id="nb-turn-h" class="nb-turn-h">Turn your phone upright to ring.</p>
        <p class="nb-turn-s">The ringing room is laid out for an upright phone.</p>
      </div>
    </div>
  );
}
