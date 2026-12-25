// The record boards: the wall of his boards for a tower, and one board up close.
import { HORTON_ID, RINGER, firstPeal, fullDedication, hisBell, isPeal, kinds, lengthName, longDate, shortDate, towerHash, type Rec } from './towers';
import { Entry, HOME, List, Page, PageNav, hashQuery, placeOf, useRecords, useTowers } from './notebook-pages';
import { isPhone, isShort } from './notebook';
import { go, swap, usePlace } from './nav';

/** Which look a record takes: his peals cycle the four lettered boards; everything else is a paper card on oak. */
const boardLook = (recs: Rec[], r: Rec) => (isPeal(r) ? `is-v${(recs.filter(isPeal).indexOf(r) % 4) + 1}` : 'is-card');
const kindOf = (r: Rec) => lengthName(r).toLowerCase() || 'ringing of';
const boardHash = (r: Rec, from: string) => `#/notebook-boards?p=${r.id}${from ? `&from=${from}` : ''}`;

/** The wall of record boards: every performance on record for a tower (or all of them), small. Tap one to read it up close.
 *  His first peal leads the page, wherever it is on the wall. */
export function NotebookRecords() {
  const id = hashQuery('id');
  const towers = useTowers();
  const recs = useRecords();
  // Newest first, with the lettered peal boards hung before the paper cards.
  const newest = (recs ?? []).filter((r) => !id || r.tower === id).reverse();
  const mine = [...newest.filter(isPeal), ...newest.filter((r) => !isPeal(r))];
  const place = id ? placeOf(towers, id) : '';
  const first = firstPeal(recs);
  const title = 'Record boards';
  usePlace(!!recs);
  return (
    <Page name={title} parent={id && place ? { to: towerHash(id), label: place } : HOME}>
      <section class="nb-left">
        <PageNav />
        <h1 class="np-title np-title-s np-title-xs" tabIndex={-1}>{title}</h1>
        {place ? <p class="np-sub np-wrap">{place}</p> : <p class="np-sub np-wrap">All your record boards</p>}
        {recs && <p class="np-pencil np-count">{mine.length ? `${kinds(mine)} on record. Tap a board to read it.` : 'No ringing of yours is on record here yet.'}</p>}
        {first && (!id || id === first.tower) && (
          <button type="button" class="np-first" data-tap="control" data-row={`first-${first.id}`} onClick={go(boardHash(first, id))}>
            <span class="np-first-h"><span class="nb-tick" aria-hidden="true">✓</span> Your first peal</span>
            <span>{placeOf(towers, first.tower)}, {shortDate(first.date)}</span>
            <span class="np-first-go">See the board <span aria-hidden="true">→</span></span>
          </button>
        )}
        {id && <div class="np-links"><Entry to="#/notebook-records">All your record boards</Entry></div>}
        <p class="np-pencil np-note">Copied from BellBoard, the Ringing World's record of performances.</p>
      </section>
      <section class="nb-right">
        <List label="Record boards" class={`np-wall${mine.length <= 2 ? ' is-few' : ''}`}>
          {!recs && <p class="np-pencil">Opening the records…</p>}
          {mine.map((r) => {
            const bell = hisBell(r);
            return (
              <button type="button" class={`np-mini ${boardLook(recs!, r)}`} data-tap="control" data-row={r.id} onClick={go(boardHash(r, id))} aria-label={`${kindOf(r)} ${r.method}, ${longDate(r.date)}${id ? '' : `, ${placeOf(towers, r.tower)}`}. Open the board`}>
                <span class="m-s">{r.date.slice(0, 4)}{!id && ` · ${placeOf(towers, r.tower)}`}</span>
                <span class="m-i">{kindOf(r)}</span>
                <span class="m-l">{r.method}</span>
                {bell && <span class="m-me">You rang {bell}</span>}
              </button>
            );
          })}
        </List>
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
  // Stepping along the wall replaces the board, so Back still leads to the wall and not through every board he read.
  const step = (x: Rec, label: string, back: boolean) => (
    <button type="button" class="np-entry" data-tap="control" onClick={() => swap(boardHash(x, from), back ? 'back' : 'in')}>
      {back && <span aria-hidden="true">←</span>}<span>{label} <small>{x.date.slice(0, 4)}</small></span>{!back && <span aria-hidden="true" class="np-arrow">→</span>}
    </button>
  );
  const pair = r && i >= 0 && (
    <div class="np-pair">
      {i > 0 ? step(wall[i - 1], 'Earlier', true) : <span />}
      {i < wall.length - 1 ? step(wall[i + 1], 'Later', false) : <span />}
    </div>
  );
  const title = <h1 class="np-title np-title-s" tabIndex={-1}>Record board</h1>;
  const ways = r && i >= 0 && <>
    <Entry to="#/notebook-records">All your record boards</Entry>
    {t && <Entry to={towerHash(r.tower)}>{t[1]}</Entry>}
  </>;
  const note = r?.note && <p class="np-pencil np-note np-wrap">{r.note}</p>;
  const board = !r ? <p class="np-pencil">{recs ? 'No board is on record yet.' : 'Opening the records…'}</p> : (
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
  );
  const parent = r ? { to: `#/notebook-records${from ? `?id=${from}` : ''}`, label: from ? 'Record boards' : 'All your boards' } : HOME;
  // On a phone the board itself comes first, and the ways on follow over the leaf.
  if (isPhone()) {
    return (
      <Page name="Record board" parent={parent} fresh={r?.id}>
        <section class="nb-left">{isShort() || (r?.band.length ?? 0) > 6 ? <>{board}{title}{pair}</> : <>{title}{pair}{board}</>}</section>
        <section class="nb-right">{ways}{note}</section>
      </Page>
    );
  }
  return (
    <Page name="Record board" parent={parent}>
      <section class="nb-left">
        <PageNav />
        {title}
        <p class="np-sub np-wrap">Lettered from the BellBoard record.</p>
        {pair && <div class="np-step">{pair}{ways}</div>}
        {note}
      </section>
      <section class="nb-right">{board}</section>
    </Page>
  );
}
