// Component page: every shared component in every state. The automated design checks measure this page.
import { useState } from 'preact/hooks';
import { Chip, GlassPanel, MainButton, Rope, RopeDefs, Row, SaveButton, Screen, Seal, SoundButton, Switch, UndoMessage, WhiteButton } from './components';
import { textSettings, type TextSetting } from './tokens';
import './gallery.css';

const SETTINGS = ['Standard', 'Large', 'Larger'] as const;

export function Gallery({ initial }: { initial: TextSetting }) {
  const [text, setText] = useState<TextSetting>(initial);
  const [playing, setPlaying] = useState(false);
  const [rope, setRope] = useState<number | null>(3);
  const [speed, setSpeed] = useState<'Steady' | 'Tower pace' | 'Brisk'>('Tower pace');
  document.documentElement.dataset.text = text;
  const names = ['1', '2', '3', '4', '5', '6'];
  const spoken = ['the treble', 'the 2nd', 'the 3rd', 'the 4th', 'the 5th', 'the tenor'];
  return (
    <Screen back="Staffordshire">
      <RopeDefs />
      <div class="g">
        <h1 class="t-title">Design system</h1>
        <p class="t-second">Every shared part of the app, in every state. Text setting: {text} ({textSettings[text]} times).</p>
        <Switch label="Text size" options={SETTINGS} value={SETTINGS[Object.keys(textSettings).indexOf(text)]} onChange={(v) => setText(v.toLowerCase() as TextSetting)} />

        <section>
          <p class="t-second">Main action. Red means ringing.</p>
          <MainButton label="Ring with the band" />
          <MainButton label="Ring with the band" waiting />
          <MainButton label="Stop" stop />
        </section>

        <section>
          <p class="t-second">Sound is blue. Everything else is white. Selected is black.</p>
          <div class="g-line">
            <SoundButton label="Listen" playing={playing} onTap={() => setPlaying(!playing)} />
            <WhiteButton label="See the church" />
            <WhiteButton label="I rang here" selected={false} />
            <WhiteButton label="By county" selected />
          </div>
        </section>

        <section>
          <p class="t-second">Rows. Gold means his, and always comes with a tick and words.</p>
          <div class="g-rows">
            <Row title="Staffordshire" detail="Towers listed by place" />
            <Row title="Horton" detail="St Michael and All Angels. You rang here" his />
            <Row title="Cornwall" detail="Chosen" current />
          </div>
        </section>

        <section>
          <p class="t-second">Chips and switches.</p>
          <div class="chips">
            <Chip label="1960s" />
            <Chip label="1970s" selected />
            <Chip label="A quarter peal" />
            <Chip label="Treble" round />
            <Chip label="3" round selected />
            <Chip label="10" round />
          </div>
          <Switch label="Speed" options={['Steady', 'Tower pace', 'Brisk'] as const} value={speed} onChange={setSpeed} />
        </section>

        <section>
          <p class="t-second">His: the seal with words, and saving to his book.</p>
          <p class="t-body g-seal"><Seal /> You rang here</p>
          <SaveButton label="Save to my book" />
          <SaveButton label="Save to my book" waiting />
        </section>

        <section>
          <p class="t-second">Over a painting: glass panel and the undo message.</p>
          <div class="g-room">
            <GlassPanel>
              <p class="t-second g-hint">Your rope: {rope ? spoken[rope - 1] : 'none yet'}. Tap another rope to take it.</p>
              <MainButton label="Ring with the band" waiting={rope === null} />
            </GlassPanel>
            <UndoMessage text="Added to your book." action="See the board" />
          </div>
        </section>

        <section>
          <p class="t-second">Ropes. Treble on the left. The whole strip is the tap target.</p>
          <div class="g-room g-ropes">
            {names.map((n, i) => (
              <Rope number={n} label={`Rope of ${spoken[i]}`} his={rope === i + 1} follow={i === 5} pull={i === 1 ? 1 : i === 4 ? -1.6 : 0} back={false} height={380} onTap={() => setRope(i + 1)} />
            ))}
          </div>
        </section>
      </div>
    </Screen>
  );
}

/** A second sample screen so the checks can compare the Home pill's place, with the large title used on Home and tower pages. */
export function GallerySecond() {
  return (
    <Screen back="The church">
      <div class="g">
        <h1 class="t-title-large">Horton</h1>
        <p class="t-second">St Michael and All Angels</p>
        <p class="t-body">6 bells. Tenor 8-0-23 in G sharp.</p>
      </div>
    </Screen>
  );
}
