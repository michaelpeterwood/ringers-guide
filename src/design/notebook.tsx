// Old notebook concept: Horton's page as a ringer's well-used notebook. Exploration only.
import '@fontsource/cabin-sketch/700.css';
import '@fontsource/fredericka-the-great';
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

// A small pencil doodle, drawn the way the notebook's owner might: plain grey pencil, a bit wobbly.
const Doodle = () => (
  <svg class="nb-doodle" viewBox="0 0 120 80" fill="none" stroke="#4f4a45" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g filter="url(#nb-wobble)">
      <path d="M8 62C30 50 52 38 74 30c12-4 24-8 38-16" />
      <path d="M26 53c-3-8 0-14 7-17 2 7 0 13-7 17zM46 43c-2-8 2-14 9-16 1 7-2 13-9 16zM88 24c0-7 4-12 11-13 0 7-4 11-11 13zM34 50c7 1 12 5 13 11-7 0-11-4-13-11zM58 38c7 2 11 6 11 12-7-1-10-5-11-12z" />
      <path d="M74 30c-1 4-1 6 0 9M66 60c2-6 3-12 4-17 1-4 7-5 9-1 2 5 4 11 8 16-7 2-14 3-21 2zM76 61v4" />
      <path d="M70 47l6 9M73 45l7 10M68 52l4 6" stroke-width="1" />
      <path d="M27 51l5-12M47 41l6-11" stroke-width="1" />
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
  const [pull, setPull] = useState(false);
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
            <text x="2" y="100" filter="url(#nb-rough)" fill="#1d1916">Horton</text>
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
        <Doodle />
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
