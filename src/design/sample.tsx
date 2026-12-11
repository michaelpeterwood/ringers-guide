// One realistic screen made from the shared components, used to compare look options.
import { Chip, GlassPanel, MainButton, Pill, Rope, RopeDefs, Row, SoundButton, Switch, WhiteButton } from './components';
import './skins.css';
import './sample.css';

export function Sample({ skin }: { skin: string }) {
  document.documentElement.dataset.skin = skin;
  const said = ['the treble', 'the 2nd', 'the 3rd', 'the 4th', 'the 5th', 'the tenor'];
  return (
    <div class="smp">
      <RopeDefs />
      <div class="smp-l">
        <nav class="smp-top"><Pill label="Home" home /><Pill label="Staffordshire" /></nav>
        <div>
          <p class="t-second">Staffordshire</p>
          <h1 class="t-title-large">Horton</h1>
          <p class="t-body">St Michael and All Angels</p>
          <p class="t-body">6 bells. Tenor 8-0-23 in G sharp.</p>
        </div>
        <MainButton label="Enter the ringing chamber" />
        <div class="smp-two"><SoundButton label="Listen to the bells" /><WhiteButton label="I rang here" /></div>
        <Row title="Horton" detail="Your home tower. You rang here" his />
        <Row title="Leek" detail="Last time" />
        <div class="chips"><Chip label="1960s" /><Chip label="1970s" selected /><Chip label="1980s" /><Chip label="3" round selected /><Chip label="4" round /></div>
        <Switch label="Speed" options={['Steady', 'Tower pace', 'Brisk'] as const} value="Tower pace" />
      </div>
      <div class="smp-r">
        <div class="smp-ropes">
          {said.map((s, i) => <Rope number={String(i + 1)} label={`Rope of ${s}`} his={i === 2} follow={i === 5} height={330} />)}
        </div>
        <GlassPanel>
          <p class="t-second smp-hint">Your rope: the 3rd. Tap another rope to take it.</p>
          <div class="smp-two"><MainButton label="Ring with the band" /><SoundButton label="Listen" /></div>
        </GlassPanel>
      </div>
    </div>
  );
}
