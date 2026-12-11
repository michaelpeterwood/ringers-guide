// Old notebook concept: Horton's page as a ringer's well-used notebook. Exploration only.
import '@fontsource/kalam/700.css';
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
  <svg class="nb-mark-i" viewBox="0 0 64 56" fill="none" stroke="#a8780f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g filter="url(#nb-wobble)">
      <path d="M6 28L32 6l27 23M12 25v24c13 1 27 1 41-1V25M27 49V35c4-1 7-1 11 0v14M44 12V6h6v11" />
      <path d="M15 30l5 6M16 38l4 5M45 30l5 6" stroke-width="1.6" />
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
          <svg viewBox="0 0 430 112" role="img" aria-label="Horton">
            <text x="4" y="92" filter="url(#nb-wobble)" fill="#1d1916">Horton</text>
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
