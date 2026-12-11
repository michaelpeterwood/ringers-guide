// Old notebook concept: Horton's page as a ringer's well-used notebook. Exploration only.
import '@fontsource/caveat/700.css';
import { useState } from 'preact/hooks';
import './notebook.css';

const B = import.meta.env.BASE_URL + 'nb/';

// One rough-edge filter and one pencil hatch, shared by every sketched piece on the page.
const Defs = () => (
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <filter id="nb-rough" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="5" />
      </filter>
      <filter id="nb-wobble"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="1" seed="3" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" /></filter>
      <filter id="nb-doodle" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="11" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" /></filter>
      <filter id="nb-fuzz" x="-30%" y="-10%" width="160%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="9" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="11" />
      </filter>
      <pattern id="nb-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <line x1="0" y1="0" x2="0" y2="5" stroke="#1d1916" stroke-width="3.9" />
      </pattern>
      <pattern id="nb-scribble" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        <rect width="7" height="7" fill="#262120" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="#151211" stroke-width="4" />
      </pattern>
      <clipPath id="nb-sally-clip"><rect x="13" y="24" width="54" height="142" rx="27" /></clipPath>
    </defs>
  </svg>
);

// Pencil doodle icons in the owner's hand. House = home tower. (A sally icon will mark other towers he rang at.)
const House = () => (
  <svg class="nb-mark-i" viewBox="0 0 84 72" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M16 44l8-9 5 12 7-14 5 15 8-15 5 14 8-12 4 12M18 54l9-8 6 9 8-10 6 10 8-9 7 9" stroke="#d2a52c" stroke-width="5" opacity=".75" filter="url(#nb-doodle)" />
    <g stroke="#3f3a36" stroke-width="1.7" filter="url(#nb-doodle)">
      <path d="M5 36C16 26 29 16 41 5c12 9 24 19 37 31" />
      <path d="M8 37C20 27 30 18 42 8c10 8 21 17 33 27" stroke-width="1.1" />
      <path d="M14 32c-1 11 0 22 1 33 17 2 35 2 54-1 0-11 1-21 0-32" />
      <path d="M16 63c18 3 34 2 51 0" stroke-width="1.1" />
      <path d="M35 65c0-7-1-14 0-21 4-1 9-1 13 0 1 7 0 14 0 21" />
      <path d="M45 55l1 1" stroke-width="2.4" />
      <path d="M20 40c4-1 7-1 10 0v9c-3 1-7 1-10 0zM25 40v9M20 45h10M54 40c3-1 7-1 10 0v9c-3 1-6 1-10 0z M59 40v9M54 45h10" stroke-width="1.3" />
      <path d="M56 17c0-4 0-8 1-12 3-1 5-1 8 0 0 6 0 12 1 19" />
      <path d="M60 2c-3-4 3-6 1-10M66 1c3-3-2-6 2-9" stroke-width="1.1" />
      <path d="M2 67c9-3 16 2 25-1s18 2 28 0 18-2 27 1" stroke-width="1.2" />
    </g>
  </svg>
);
const Scribble = () => (
  <svg class="nb-ul" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5c30-4 58 3 92-1s70 2 104-1M10 8c40-3 90 1 170-3" fill="none" stroke="#1d1916" stroke-width="2" stroke-linecap="round" /></svg>
);

const Row = ({ img, w, label }: { img: string; w: number; label: string }) => (
  <button type="button" class="nb-row" data-tap="control">
    <span class="nb-pic"><img src={B + img} alt="" style={`width:${w}%`} /></span>
    <span>{label}</span>
  </button>
);

export function Notebook() {
  document.documentElement.dataset.skin = 'notebook';
  const [pull, setPull] = useState(false);
  return (
    <div class="nb" style={`background-image:url(${B}paper.jpg)`}>
      <Defs />
      <section class="nb-left">
        <nav class="nb-nav">
          <button type="button" class="nb-link" data-tap="control"><span aria-hidden="true">←</span> <span class="nb-u">Staffordshire<Scribble /></span></button>
          <button type="button" class="nb-link" data-tap="control"><span class="nb-u">Contents<Scribble /></span></button>
        </nav>
        <h1 class="nb-title">
          <svg viewBox="0 0 430 146" role="img" aria-label="Horton">
            <text x="4" y="124" filter="url(#nb-wobble)" fill="#1d1916">Horton</text>
          </svg>
        </h1>
        <p class="nb-ded">St Michael and All Angels</p>
        <dl class="nb-facts">
          <div><dt>Bells</dt><dd>6</dd></div>
          <div><dt>Tenor</dt><dd>8-0-23</dd></div>
          <div><dt>Note</dt><dd>G sharp</dd></div>
        </dl>
        <Row img="bell.png" w={74} label="Listen to the bells" />
        <Row img="board.png" w={78} label="Read the record boards" />
        <Row img="church.png" w={100} label="See the church" />
      </section>
      <section class="nb-right">
        <p class="nb-mark"><House /> Home tower</p>
        <figure class="nb-plate">
          <img src={B + 'room-6.jpg'} alt="The ringing chamber" />
          <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
        </figure>
        <button type="button" class={`nb-go${pull ? ' is-pull' : ''}`} onClick={() => { setPull(false); requestAnimationFrame(() => setPull(true)); }} data-tap="control" aria-label="Look to. Enter the ringing chamber">
          <svg class="nb-ink" viewBox="0 0 680 150" preserveAspectRatio="none" aria-hidden="true">
            <rect x="8" y="8" width="664" height="134" rx="6" fill="url(#nb-scribble)" filter="url(#nb-rough)" />
          </svg>
          <img class="nb-sally" src={B + 'sally.svg'} alt="" />
          <span class="nb-go-t">Look to</span>
        </button>
      </section>
    </div>
  );
}
