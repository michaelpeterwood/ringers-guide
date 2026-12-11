// Old notebook concept: Horton's page as a ringer's well-used notebook. Exploration only.
import '@fontsource/patrick-hand';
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

// A real sally: fat, woolly, tufted outline, broad soft bands of red, cream and blue.
const Sally = () => (
  <svg class="nb-sally" viewBox="0 0 80 190" aria-hidden="true">
    <path d="M40 0v30M40 160v30" stroke="#e9dcc0" stroke-width="8" stroke-linecap="round" />
    <path d="M38 2v26M42 162v26" stroke="#8c7a5b" stroke-width="1.3" stroke-dasharray="6 5" />
    <g filter="url(#nb-fuzz)">
      <g clip-path="url(#nb-sally-clip)">
        <rect x="0" y="10" width="80" height="170" fill="#efe6d2" />
        <g transform="rotate(-17 40 95)" stroke-width="27">
          <line x1="-40" x2="120" y1="34" y2="34" stroke="#b5332c" />
          <line x1="-40" x2="120" y1="95" y2="95" stroke="#2f4f86" />
          <line x1="-40" x2="120" y1="156" y2="156" stroke="#b5332c" />
        </g>
      </g>
      <rect x="13" y="24" width="54" height="142" rx="27" fill="none" stroke="#f4ecd9" stroke-width="5" stroke-dasharray="1.5 3.5" />
      <path d="M20 40l-6 4M60 44l7-3M16 78l-7 2M64 84l8 1M15 118l-7 4M65 122l7 3M22 152l-5 6M58 154l6 5" stroke="#f4ecd9" stroke-width="2" stroke-linecap="round" />
    </g>
  </svg>
);

const Row = ({ img, w, label }: { img: string; w: number; label: string }) => (
  <button type="button" class="nb-row" data-tap="control">
    <span class="nb-pic"><img src={B + img} alt="" style={`width:${w}%`} /></span>
    <span>{label}</span>
  </button>
);

export function Notebook() {
  document.documentElement.dataset.skin = 'notebook';
  return (
    <div class="nb" style={`background-image:url(${B}paper.jpg)`}>
      <Defs />
      <section class="nb-left">
        <nav class="nb-nav">
          <button type="button" class="nb-link" data-tap="control">Contents</button>
          <button type="button" class="nb-link" data-tap="control"><span aria-hidden="true">←</span> Staffordshire</button>
        </nav>
        <h1 class="nb-title">
          <svg viewBox="0 0 430 118" role="img" aria-label="Horton">
            <path d="M2 22H428M2 100H426" stroke="#8a8079" stroke-width="0.8" />
            <text x="2" y="100" filter="url(#nb-rough)" fill="url(#nb-hatch)" stroke="#1d1916" stroke-width="2.2" paint-order="stroke">Horton</text>
          </svg>
        </h1>
        <p class="nb-ded">St Michael and All Angels</p>
        <p class="nb-home">
          <svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="25" rx="20" ry="19" fill="none" stroke="#c9961a" stroke-width="3.2" transform="rotate(-8 24 24)" /><path d="M13 25l8 9L38 11" fill="none" stroke="#c9961a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
          Your home tower. You rang here.
        </p>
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
        <img class="nb-doodle" src={B + 'doodle-1.png'} alt="" />
        <figure class="nb-plate">
          <img src={B + 'room-6.jpg'} alt="The ringing chamber" />
          <i class="c1" /><i class="c2" /><i class="c3" /><i class="c4" />
        </figure>
        <button type="button" class="nb-go" data-tap="control" aria-label="Look to. Enter the ringing chamber">
          <svg class="nb-ink" viewBox="0 0 680 150" preserveAspectRatio="none" aria-hidden="true">
            <rect x="8" y="8" width="664" height="134" rx="6" fill="url(#nb-scribble)" filter="url(#nb-rough)" />
          </svg>
          <Sally />
          <span class="nb-go-t">Look to</span>
        </button>
        <div class="nb-today">
          <p class="nb-today-h">Today</p>
          <p>A note for today goes here.</p>
        </div>
      </section>
    </div>
  );
}
