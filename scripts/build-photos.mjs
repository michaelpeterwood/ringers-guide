// Builds public/photos.json from data/photos_progress.jsonl: one real church photograph per tower, keyed by Dove tower id.
// Also writes public/towers.json from data/dove_towers.json: every tower in Dove's list, for the county lists and church pages.
// Only photographs marked "confident" are kept. A wrong church is worse than none.
//   node scripts/build-photos.mjs             write photos.json
//   node scripts/build-photos.mjs --download  also store the photographs of his own towers in public/photos/{id}.jpg,
//                                             so those towers work without a connection
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const SOURCE = 'data/photos_progress.jsonl';
const OUT = 'public/photos.json';
// Photographs chosen by eye where the collector's pick was wrong: keyed by Dove tower id, with the reason.
const FIXES = 'data/photo-fixes.json';
const LOCAL_DIR = 'public/photos';
const USER_AGENT = 'RingersGuidePhotoBuild/1.0 (build script for a private, non-commercial bell tower guide; fetches a handful of Commons thumbnails, one a second)';
const download = process.argv.includes('--download');

const noQuery = (url) => String(url).split('?')[0];
const text = (s) => String(s ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const rows = readFileSync(SOURCE, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const photos = {};
const his = [];
let skipped = 0;
for (const r of rows) {
  const p = r.pick;
  if (r.status !== 'confident' || !p || !p.thumb || !p.page || !(p.w > 0) || !(p.h > 0) || !/^https:\/\//.test(p.thumb) || !/^https:\/\//.test(p.page)) { skipped++; continue; }
  const id = String(r.id);
  photos[id] = { thumb: noQuery(p.thumb), page: noQuery(p.page), artist: text(p.artist) || 'Unknown author', licence: text(p.licence), w: p.w, h: p.h };
  if (r.his === true) his.push({ id, place: r.place });
}

for (const [id, { why: _, ...photo }] of Object.entries(JSON.parse(readFileSync(FIXES, 'utf8')))) photos[id] = photo;

const failed = [];
let stored = 0, bytes = 0;
for (const { id, place } of his) {
  const file = `${LOCAL_DIR}/${id}.jpg`;
  if (!existsSync(file) && download) {
    mkdirSync(LOCAL_DIR, { recursive: true });
    try {
      const res = await fetch(photos[id].thumb, { headers: { 'User-Agent': USER_AGENT } });
      const type = res.headers.get('content-type') ?? '';
      if (!res.ok || !type.startsWith('image/')) throw new Error(`HTTP ${res.status} ${type}`);
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    } catch (e) {
      failed.push(`${id} ${place}: ${e.cause?.code ?? e.message}`);
    }
    await sleep(1000);   // one request a second
  }
  // A stored copy is used whenever it is in the repo; otherwise the tower stays on the Wikimedia address.
  if (existsSync(file)) { photos[id].thumb = `photos/${id}.jpg`; stored++; bytes += statSync(file).size; }
}

writeFileSync(OUT, JSON.stringify(photos));

// Every tower in Dove's list (data/dove_towers.json: id, place, dedication, lat, lon, bells, county, country),
// for the county lists and church pages: [id, place, dedication, bells, county, rang there, 1 if outside England].
// Facts are copied as they stand. A tower with two rings is listed twice in Dove: the first is kept.
// Outside England Dove gives the country in place of a county. Sorted by county, then place.
// He rang there if the photo list flags it, or a BellBoard record of his (public/records.json) names the tower.
const rang = new Set(rows.filter((r) => r.his === true).map((r) => String(r.id)));
if (existsSync('public/records.json')) for (const r of JSON.parse(readFileSync('public/records.json', 'utf8'))) rang.add(String(r.tower));
const seen = new Set();
const towers = JSON.parse(readFileSync('data/dove_towers.json', 'utf8'))
  .filter((t) => t[0] && t[1] && t[6] && Number.isInteger(t[5]) && !seen.has(String(t[0])) && seen.add(String(t[0])))
  .map((t) => { const row = [String(t[0]), text(t[1]), text(t[2]), t[5], text(t[6]), rang.has(String(t[0])) ? 1 : 0]; if (t[7] !== 'England') row.push(1); return row; })
  .sort((a, b) => a[4].localeCompare(b[4]) || a[1].localeCompare(b[1]) || a[2].localeCompare(b[2]));
writeFileSync('public/towers.json', JSON.stringify(towers));
// Where each tower sits on the app's outline maps (src/design/ukmap.ts and staffs.ts). Those outlines are plain longitude
// and latitude, scaled: 57.75 units a degree across and 100 a degree down, with Horton at (383.3, 788.3).
const where = {};
for (const t of JSON.parse(readFileSync('data/dove_towers.json', 'utf8'))) if (Number.isFinite(t[3]) && Number.isFinite(t[4]) && t[7] && !(String(t[0]) in where)) {
  const x = 383.3 + 57.75 * (t[4] + 2.08802), y = 788.3 - 100 * (t[3] - 53.11354);
  if (x > 60 && x < 615 && y > 10 && y < 1110) where[String(t[0])] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}
writeFileSync('public/where.json', JSON.stringify(where));
console.log(`${rows.length} towers read. ${Object.keys(photos).length} have a photograph (confident only); ${skipped} left out.`);
console.log(`His towers: ${his.length}. Stored locally: ${stored} (${(bytes / 1024).toFixed(0)} KB).${download ? '' : ' Run with --download to fetch the rest.'}`);
if (failed.length) console.log(`Downloads that failed (left on the Wikimedia address):\n  ${failed.join('\n  ')}`);
console.log(`${OUT}: ${(statSync(OUT).size / 1024).toFixed(0)} KB. public/towers.json: ${towers.length} churches, ${(statSync('public/towers.json').size / 1024).toFixed(0)} KB`);
