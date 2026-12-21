import { formatWeight, formatNote } from './lib/bells';
import { Screen } from './design/components';

// Horton, Staffordshire: the reference tower for every check (PRD section 5).
const HORTON = { bells: 6, tenorLb: 919, note: 'G#' };

export function App() {
  return (
    <Screen home>
      <main class="holding">
        <p class="t-body">Hosting is working. The app goes here.</p>
        <p class="t-second">
          Reference tower: {HORTON.bells} bells, tenor {formatWeight(HORTON.tenorLb)} in {formatNote(HORTON.note)}
        </p>
      </main>
    </Screen>
  );
}
