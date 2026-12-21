// The record boards: the wall of his boards for a tower, and one board up close.
import { RINGER, fullDedication, hisBell, isPeal, lengthName, longDate, type Rec } from './towers';
import { Back, Page, TopNav, go, hashQuery, placeOf, useRecords, useTowers } from './notebook-pages';

const HORTON_ID = '13635';
/** Which look a record takes: his peals cycle the four lettered boards; everything else is a paper card on oak. */
const boardLook = (recs: Rec[], r: Rec) => (isPeal(r) ? `is-v${(recs.filter(isPeal).indexOf(r) % 4) + 1}` : 'is-card');
const kindOf = (r: Rec) => lengthName(r).toLowerCase() || 'ringing of';

/** The wall of record boards: every performance on record for a tower (or all of them), small. Tap one to read it up close. */
export function NotebookRecords() {
  const id = hashQuery('id');
  const towers = useTowers();
  const recs = useRecords();
  // Newest first, with the lettered peal boards hung before the paper cards.
  const newest = (recs ?? []).filter((r) => !id || r.tower === id).reverse();
  const mine = [...newest.filter(isPeal), ...newest.filter((r) => !isPeal(r))];
  const place = id ? placeOf(towers, id) : '';
  const peals = mine.filter(isPeal).length;
  return (
    <Page>
      <section class="nb-left">
        {id ? <TopNav to={id === HORTON_ID ? '#/notebook' : `#/notebook-tower?id=${id}`} label={place.length > 12 ? 'The church' : place || 'Back'} /> : <TopNav to="#/notebook" label="Horton" />}
        <h1 class="np-title np-title-s np-title-xs">Record boards</h1>
        {place && <p class="np-sub np-wrap">{place}</p>}
        {recs && <p class="np-pencil np-count">{mine.length === 0 ? 'No ringing of yours is on record here yet.' : `${mine.length} ${mine.length === 1 ? 'board' : 'boards'}${peals ? `, ${peals} ${peals === 1 ? 'a peal' : 'of them peals'}` : ''}.`}</p>}
        {mine.length > 0 && <p class="np-pencil np-wrap">Tap a board to read it up close.</p>}
        <p class="np-pencil np-note">Copied from BellBoard, the Ringing World's record of performances.</p>
      </section>
      <section class="nb-right">
        <div class={`np-index np-wall${mine.length <= 2 ? ' is-few' : ''}`} tabIndex={0} aria-label="Record boards">
          {!recs && <p class="np-pencil">Opening the records…</p>}
          {mine.map((r) => {
            const bell = hisBell(r);
            return (
              <button type="button" class={`np-mini ${boardLook(recs!, r)}`} data-tap="control" onClick={go(`#/notebook-boards?p=${r.id}${id ? `&from=${id}` : ''}`)} aria-label={`${kindOf(r)} ${r.method}, ${longDate(r.date)}${id ? '' : `, ${placeOf(towers, r.tower)}`}. Open the board`}>
                <span class="m-s">{r.date.slice(0, 4)}{!id && ` · ${placeOf(towers, r.tower)}`}</span>
                <span class="m-i">{kindOf(r)}</span>
                <span class="m-l">{r.method}</span>
                {bell && <span class="m-me">You rang {bell}</span>}
              </button>
            );
          })}
        </div>
      </section>
    </Page>
  );
}

/** One performance lettered as a record board, up close: every word is from the BellBoard record. ?p= picks it; Horton's latest peal otherwise. */
export function NotebookBoards() {
  const towers = useTowers();
  const recs = useRecords();
  const want = hashQuery('p'), from = hashQuery('from');
  const all = recs ?? [];
  const r = want ? all.find((x) => x.id === want) : all.filter((x) => isPeal(x) && x.tower === HORTON_ID).pop() ?? all.filter(isPeal).pop();
  // Earlier and later step along the same wall he came from: one tower's boards, or all of them.
  const wall = all.filter((x) => !from || x.tower === from);
  const i = r ? wall.indexOf(r) : -1;
  const t = r && towers?.find((x) => x[0] === r.tower);
  const top = r ? Math.max(...r.band.map((x) => Number(x[0]) || 0)) : 0;
  const conductor = r?.band.find((x) => x[2])?.[1];
  const h = r ? Math.floor(r.mins / 60) : 0, m = r ? r.mins % 60 : 0;
  const tail = from ? `&from=${from}` : '';
  const step = (x: Rec, label: string, back: boolean) => (
    <button type="button" class="np-entry" data-tap="control" onClick={go(`#/notebook-boards?p=${x.id}${tail}`)}>
      {back && <span aria-hidden="true">←</span>}<span>{label} <small>{x.date.slice(0, 4)}</small></span>{!back && <span aria-hidden="true" class="np-arrow">→</span>}
    </button>
  );
  return (
    <Page>
      <section class="nb-left">
        {r ? <TopNav to={`#/notebook-records?id=${from || r.tower}`} label="All the boards" /> : <Back />}
        <h1 class="np-title np-title-s">Record board</h1>
        <p class="np-sub np-wrap">Lettered from the BellBoard record.</p>
        {r && i >= 0 && (
          <div class="np-step">
            {i > 0 && step(wall[i - 1], 'Earlier', true)}
            {i < wall.length - 1 && step(wall[i + 1], 'Later', false)}
          </div>
        )}
        {r?.note && <p class="np-pencil np-note np-wrap">{r.note}</p>}
      </section>
      <section class="nb-right">
        {!r ? <p class="np-pencil">{recs ? 'No board is on record yet.' : 'Opening the records…'}</p> : (
          <div class={`np-board ${boardLook(all, r)}${r.band.length > 6 ? ' is-tall' : ''}`}>
            {r.assoc && <p class="b-s">{r.assoc}</p>}
            <p class="b-s">{t ? `${fullDedication(t[2])}, ${t[1]}` : ''}</p>
            <p class="b-s">On {longDate(r.date)}</p>
            {r.mins > 0 && <p class="b-s">in {h > 0 && `${h} ${h === 1 ? 'hour' : 'hours'}`}{h > 0 && m > 0 && ' and '}{m > 0 && `${m} minutes`}</p>}
            <p class="b-i">{kindOf(r)}</p>
            <p class="b-l">{r.method}</p>
            {r.changes > 0 && <p class="b-s">{r.changes.toLocaleString('en-GB')} changes</p>}
            <dl>
              {r.band.map(([bell, name]) => <div class={name === RINGER ? 'is-me' : undefined}><dt>{!bell ? '' : bell === '1' ? 'Treble' : Number(bell) === top ? 'Tenor' : bell}</dt><dd>{name}</dd></div>)}
            </dl>
            {conductor && <p class="b-s">Conducted by {conductor}</p>}
          </div>
        )}
      </section>
    </Page>
  );
}

