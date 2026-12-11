// Book concept: Horton's entry drawn as an open book spread. Exploration only.
import { RopeDefs } from './components';
import './book.css';

const Bell = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 3c-4.6 0-7 3.6-7 8.2 0 4.3-1.3 6.6-3 8.3h20c-1.7-1.7-3-4-3-8.3C21 6.6 18.6 3 14 3z" fill="currentColor"/><circle cx="14" cy="23" r="2.6" fill="currentColor"/></svg>
);
const Flourish = () => (
  <svg class="bk-fl" viewBox="0 0 240 20" aria-hidden="true"><path d="M2 10h84M154 10h84" stroke="currentColor" stroke-width="1.5"/><path d="M120 3l7 7-7 7-7-7z" fill="currentColor"/><circle cx="98" cy="10" r="2.5" fill="currentColor"/><circle cx="142" cy="10" r="2.5" fill="currentColor"/></svg>
);
const Corner = ({ c }: { c: string }) => (
  <svg class={`bk-cn ${c}`} viewBox="0 0 40 40" aria-hidden="true"><path d="M2 38V14C2 7 7 2 14 2h24" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 38V16c0-4.5 3.5-8 8-8h22" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="9" cy="9" r="2.5" fill="currentColor"/></svg>
);

export function Book() {
  document.documentElement.dataset.skin = 'book';
  return (
    <div class="pb">
      <RopeDefs />
      <button type="button" class="pb-ribbon" data-tap="control" aria-label="Contents"><span>Contents</span></button>
      <section class="pb-left">
        <button type="button" class="pb-back" data-tap="control">‹ Staffordshire</button>
        <h1 class="bk-name">Horton</h1>
        <p class="bk-ded">St Michael and All Angels</p>
        <div class="pb-low">
          <Flourish />
          <dl class="bk-facts">
            <div><dt>Bells</dt><dd>6</dd></div>
            <div><dt>Tenor</dt><dd>8-0-23</dd></div>
            <div><dt>Note</dt><dd>G sharp</dd></div>
          </dl>
          <div class="bk-his"><span class="bk-seal"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5l3.5 3.5L14 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>Your home tower</b><small>You rang here</small></span></div>
          <div class="pb-acts">
            <button type="button" class="bk-btn bk-blue" data-tap="control"><span class="bk-ic"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9.5-5.5z" fill="currentColor"/></svg></span>Listen</button>
            <button type="button" class="bk-btn bk-cream" data-tap="control">The records<i>›</i></button>
            <button type="button" class="bk-btn bk-cream" data-tap="control">The church<i>›</i></button>
          </div>
        </div>
      </section>
      <section class="pb-right">
        <figure class="bk-plate">
          <Corner c="tl" /><Corner c="tr" /><Corner c="bl" /><Corner c="br" />
          <div class="bk-pic" />
          <figcaption>The ringing chamber</figcaption>
        </figure>
        <button type="button" class="bk-btn bk-red" data-tap="main"><span class="bk-ic"><Bell /></span><span class="bk-lab">Enter the ringing chamber</span><span class="bk-go">›</span></button>
      </section>
    </div>
  );
}

const Tick = () => (<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5l3.5 3.5L14 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>);

// Second pass: controls are ink on the page, the painting is the only rich thing.
export function Book2() {
  document.documentElement.dataset.skin = 'book';
  return (
    <div class="pb q">
      <button type="button" class="pb-ribbon" data-tap="control" aria-label="Contents"><span>Contents</span></button>
      <section class="pb-left">
        <button type="button" class="pb-back" data-tap="control">‹ Staffordshire</button>
        <h1 class="bk-name">Horton</h1>
        <p class="bk-ded">St Michael and All Angels</p>
        <div class="q-low">
          <p class="q-his" data-job="his"><span class="q-seal"><Tick /></span>Your home tower. You rang here.</p>
          <dl class="q-facts">
            <div><dt>Bells</dt><dd>6</dd></div>
            <div><dt>Tenor</dt><dd>8-0-23</dd></div>
            <div><dt>Note</dt><dd>G sharp</dd></div>
          </dl>
          <nav class="q-rows">
            <button type="button" class="q-row q-snd" data-tap="row" data-job="sound"><span class="q-play"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 1.5v11l9-5.5z" fill="currentColor"/></svg></span>Listen to the bells</button>
            <button type="button" class="q-row" data-tap="row">Read the record boards<i>›</i></button>
            <button type="button" class="q-row" data-tap="row">See the church<i>›</i></button>
          </nav>
        </div>
      </section>
      <section class="pb-right">
        <button type="button" class="q-plate" data-tap="main" data-job="ringing">
          <span class="q-pic" />
          <span class="q-go"><span>Enter the ringing chamber</span><i>›</i></span>
        </button>
      </section>
    </div>
  );
}
