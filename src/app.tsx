import { formatWeight, formatNote } from './lib/bells';

// Horton, Staffordshire: the reference tower for every check (PRD section 5).
const HORTON = { bells: 6, tenorLb: 919, note: 'G#' };

export function App() {
  return (
    <main class="holding">
      <p>Hosting is working. The app goes here.</p>
      <p class="small">
        Reference tower: {HORTON.bells} bells, tenor {formatWeight(HORTON.tenorLb)} in {formatNote(HORTON.note)}
      </p>
    </main>
  );
}
