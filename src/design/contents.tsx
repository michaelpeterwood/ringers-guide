// Book concept: the contents page (Home). Exploration only.
import { bbox, horton, regions } from './ukmap';
import './book.css';

const TINT: Record<string, string> = {
  Scotland: '#d9e3d2', 'North East': '#ead9c4', 'North West': '#dfe4ea', 'Yorkshire and The Humber': '#e6dccb',
  'East Midlands': '#d6e0d4', 'West Midlands': '#f3d98a', Eastern: '#e9ddc9', London: '#d9c9b8',
  'South East': '#dde5d6', 'South West': '#e8dcc6', Wales: '#d8dfe6',
};
const Bell = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 3c-4.6 0-7 3.6-7 8.2 0 4.3-1.3 6.6-3 8.3h20c-1.7-1.7-3-4-3-8.3C21 6.6 18.6 3 14 3z" fill="currentColor"/><circle cx="14" cy="23" r="2.6" fill="currentColor"/></svg>
);

export function Contents() {
  document.documentElement.dataset.skin = 'book';
  const [x0, y0, x1, y1] = bbox;
  return (
    <div class="pb">
      <div class="pb-ribbon ct-here" aria-hidden="true"><span>Contents</span></div>
      <section class="pb-left">
        <p class="ct-over">The Ringer's Guide</p>
        <h1 class="ct-title">Contents</h1>
        <div class="ct-low">
          <div class="ct-home">
            <div class="bk-his"><span class="bk-seal"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5l3.5 3.5L14 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>Horton</b><small>Your home tower</small></span></div>
            <button type="button" class="bk-btn bk-cream ct-see" data-tap="control">Horton's page<i>›</i></button>
          </div>
          <button type="button" class="bk-btn bk-red" data-tap="main"><span class="bk-ic"><Bell /></span><span class="bk-lab">Ring at Horton</span><span class="bk-go">›</span></button>
          <nav class="ct-list" aria-label="Contents">
            <button type="button" class="ct-row" data-tap="row"><b>The country</b><span class="ct-dots" /><small>by area and county</small><i>›</i></button>
            <button type="button" class="ct-row" data-tap="row"><b>Every tower</b><span class="ct-dots" /><small>A to Z</small><i>›</i></button>
            <button type="button" class="ct-row ct-mine" data-tap="row"><b>My ringing book</b><span class="ct-dots" /><small>where you have rung</small><i>›</i></button>
          </nav>
        </div>
      </section>
      <section class="pb-right ct-right">
        <div class="ct-maphead">
          <h2>The country</h2>
          <p>Tap a part of the map.</p>
          <p class="ct-key"><span class="ct-dot" />Horton, your home tower</p>
          <button type="button" class="bk-btn bk-cream" data-tap="control">Ireland<i>›</i></button>
          <button type="button" class="bk-btn bk-cream" data-tap="control">Islands and overseas<i>›</i></button>
        </div>
        <svg class="ct-map" viewBox={`${x0 - 8} ${y0 - 8} ${x1 - x0 + 16} ${y1 - y0 + 16}`} role="img" aria-label="Map of Britain in eleven parts">
          <defs><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="5" /></filter></defs>
          <g filter="url(#ink)">
            {Object.entries(regions).map(([name, d]) => <path d={d} fill={TINT[name] ?? '#e6dccb'} stroke="#4a3626" stroke-width="2.2" stroke-linejoin="round"><title>{name}</title></path>)}
          </g>
          <circle cx={horton[0]} cy={horton[1]} r="13" fill="#fff" />
          <circle cx={horton[0]} cy={horton[1]} r="9" fill="#b98a1e" stroke="#4a3626" stroke-width="2" />
        </svg>
      </section>
    </div>
  );
}
