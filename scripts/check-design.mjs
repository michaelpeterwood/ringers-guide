// Automated design checks for the notebook (handover rules 2 and 7): every notebook page, as the preview build
// (try.html) shows it, at each screen size below. Run: node scripts/check-design.mjs   (add --shots for pictures)
//
// What fails:
//  - text under 18pt as drawn (CSS px = iOS points, measured after any scaling or zoom), thin or all-capital type,
//    more than two typefaces, and text under 7:1 contrast wherever the backdrop is a flat colour
//  - a tap target under 44 by 44 as drawn, with no words, with its words cut off, or covered by something else
//  - two controls that overlap, or text that overlaps a control or other text
//  - anything pushed off the side of the screen, or off the bottom of a screen that does not scroll
//  - a script error
// What it does not judge: text on pictures or painted boards (contrast is checked by eye), colour jobs, sound.
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DEVICES = {
  ipad: { width: 1180, height: 820 },
  'ipad-upright': { width: 820, height: 1180 },
  iphone: { width: 393, height: 852, mobile: true },
  'iphone-sideways': { width: 852, height: 393, mobile: true },
};
// The notebook pages are checked at the standard text size and at the largest Larger Text setting the pages follow
// (?text=larger, 1.5 times). The ringing room screens (room: true) do not follow Larger Text. On a sideways phone they
// show a note asking him to turn the phone upright, so there only the note is checked.
const TEXT_SIZES = ['standard', 'larger'];
const FLOWS = new Set(['ipad-upright', 'iphone', 'iphone-sideways']);
const PAGES = [
  { name: 'horton', hash: '#/notebook' },
  { name: 'contents', hash: '#/notebook-contents' },
  { name: 'county', hash: '#/notebook-county' },
  { name: 'listen', hash: '#/notebook-listen' },
  { name: 'boards', hash: '#/notebook-boards' },
  { name: 'church', hash: '#/notebook-church' },
  { name: 'chamber', hash: '#/notebook-chamber', room: true },
  { name: 'chamber-rope', hash: '#/notebook-chamber', room: true, deep: true, act: async (p) => { await p.locator('.nc-rope').nth(2).click(); } },
  { name: 'methods', hash: '#/notebook-chamber', room: true, deep: true, act: async (p) => { await p.locator('.nc-method').click(); } },
  { name: 'opening-board', hash: '#/notebook-chamber', room: true, deep: true, act: async (p) => { await p.locator('.nc-rope').nth(2).click(); await p.locator('.nc-ring').click(); await p.waitForTimeout(3000); } },
  { name: 'ringing', hash: '#/notebook-ringing?rope=3&piece=2&auto=1', room: true, act: async (p) => { await p.locator('.nr-cue').click(); await p.waitForTimeout(9000); } },
];
const shots = process.argv.includes('--shots');

const outDir = mkdtempSync(join(tmpdir(), 'rg-try-'));
await build({ configFile: 'vite.try.config.ts', logLevel: 'warn', build: { outDir, emptyOutDir: true } });
const server = await preview({ configFile: 'vite.try.config.ts', build: { outDir }, preview: { port: 4179, strictPort: false }, logLevel: 'silent' });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const failures = [];
let measured = 0;
let screens = 0;

function inPage() {
  const out = [];
  const label = (el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  const fail = (rule, el, detail) => out.push(`${rule}: ${detail} [${label(el)}]`);
  const shown = (el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05 && el.getClientRects().length > 0; };
  const rgb = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const backdrop = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== 'none' || cs.backdropFilter !== 'none') return null; // paper, painting or board: judged by eye
      const c = rgb(cs.backgroundColor);
      if (c.a > 0) { layers.push(c); if (c.a === 1) break; }
    }
    if (!layers.length || layers[layers.length - 1].a < 1) return null; // sits straight on a picture
    let colour = { r: 255, g: 255, b: 255, a: 1 };
    for (const l of layers.reverse()) colour = over(l, colour);
    return colour;
  };
  // The size text is drawn at, after every transform and zoom above it: a 1em line laid inside the element, measured on screen.
  const drawnEm = (el) => {
    const p = document.createElement('span');
    p.style.cssText = 'position:absolute;left:0;top:0;width:1em;height:0;padding:0;border:0;margin:0;font-size:1em;pointer-events:none;visibility:hidden';
    el.appendChild(p);
    const r = p.getBoundingClientRect();
    p.remove();
    return Math.hypot(r.width, r.height);
  };
  // The part of an element that can be seen: clipped by every ancestor that hides or scrolls its overflow.
  const seen = (el) => {
    const r = el.getBoundingClientRect();
    let box = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = e.getBoundingClientRect();
      box = { l: Math.max(box.l, c.left), t: Math.max(box.t, c.top), r: Math.min(box.r, c.right), b: Math.min(box.b, c.bottom) };
    }
    return box;
  };
  const area = (b) => Math.max(0, b.r - b.l) * Math.max(0, b.b - b.t);
  const meet = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
  const scrolls = document.scrollingElement.scrollHeight > innerHeight + 1;
  // While a board or list is open over the page, only what is on it counts: the page behind is covered on purpose.
  const modals = [...document.querySelectorAll('[role="dialog"]')].filter(shown);
  const scope = modals.length ? modals[modals.length - 1] : document.body;
  // Words that spill out of their button, measured on the text itself (a drawn underline or doodle may run wider).
  // Sideways the words must stay inside. Up and down, a line's box includes the typeface's own room above and below
  // the letters (tall in a handwriting face), so it may stand out by up to a third of the type size.
  const spills = (el) => {
    const b = el.getBoundingClientRect();
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.trim()) continue;
      const v = drawnEm(n.parentElement) / 3 + 2;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const t of rg.getClientRects()) {
        if (t.right > b.right + 2) return `its words run ${Math.round(t.right - b.right)}px past its right edge`;
        if (t.left < b.left - 2) return `its words run ${Math.round(b.left - t.left)}px past its left edge`;
        if (t.top < b.top - v || t.bottom > b.bottom + v) return 'its words stand out of its top or bottom';
      }
    }
    return null;
  };

  // Tap targets.
  const isRope = (el) => el.classList.contains('nc-rope');
  const taps = [...scope.querySelectorAll('button, a[href], [role="button"], [role="radio"]')].filter(shown);
  for (const el of taps) {
    const r = el.getBoundingClientRect();
    let w = r.width;
    if (isRope(el)) { // the rope's tap strip is its ::after, wider than the drawn rope
      const after = parseFloat(getComputedStyle(el, '::after').width) || 0;
      w = Math.max(w, after * (r.width / (el.offsetWidth || r.width)));
    }
    if (w < 44 - 0.5 || r.height < 44 - 0.5) fail('tap', el, `${w.toFixed(0)} by ${r.height.toFixed(0)} as drawn, under 44 by 44`);
    if (label(el).replace(/[←→]/g, '').trim().length < 1) fail('tap', el, 'no words');
    const spill = isRope(el) ? null : spills(el);
    if (spill) fail('overflow', el, spill);
    const mx = r.left + r.width / 2, my = r.top + r.height / 2;
    if (!isRope(el) && mx >= 0 && mx < innerWidth && my >= 0 && my < innerHeight) {
      const hit = document.elementFromPoint(mx, my);
      if (hit && !el.contains(hit) && !hit.contains(el)) fail('overlap', el, `covered by ${hit.className || hit.tagName}`);
    }
  }
  const controls = taps.filter((el) => !isRope(el));
  for (let i = 0; i < controls.length; i++) for (let j = i + 1; j < controls.length; j++) {
    const a = controls[i], b = controls[j];
    if (a.contains(b) || b.contains(a)) continue;
    const m = meet(seen(a), seen(b));
    if (m.r - m.l > 4 && m.b - m.t > 4) fail('overlap', a, `overlaps the control "${label(b)}"`);
  }

  // Text: size as drawn, weight, case, typefaces, contrast, and where it sits.
  const families = new Set();
  let smallest = Infinity;
  const texts = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || el.closest('svg') || !shown(el)) continue;
    if (!texts.includes(el)) texts.push(el);
  }
  for (const el of texts) {
    const cs = getComputedStyle(el);
    families.add(cs.fontFamily.split(',')[0].replace(/"/g, '').replace(' Variable', '').trim());
    const size = drawnEm(el);
    smallest = Math.min(smallest, size);
    if (size < 18 - 0.05) fail('text', el, `${size.toFixed(1)}pt as drawn, under 18`);
    if (cs.textTransform === 'uppercase') fail('type', el, 'all capitals');
    if (parseInt(cs.fontWeight) < 400) fail('type', el, `weight ${cs.fontWeight}`);
    const bg = backdrop(el);
    if (bg) {
      const fg = over(rgb(cs.color), bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const ratio = Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
      if (ratio < 7) fail('contrast', el, `${ratio} to 1, needs 7`);
    }
    const r = el.getBoundingClientRect(), s = seen(el);
    const full = r.width * r.height;
    if (full > 0 && area(s) > 0 && area(s) < full * 0.9) fail('overflow', el, 'part of the text is hidden by its box');
    if (area(s) > 0 && (r.left < -1 || r.right > innerWidth + 1)) fail('overflow', el, `runs off the side (${r.left.toFixed(0)} to ${r.right.toFixed(0)} in ${innerWidth})`);
    if (!scrolls && area(s) > 0 && (r.top < -1 || r.bottom > innerHeight + 1)) fail('overflow', el, `runs off a screen that does not scroll (${r.top.toFixed(0)} to ${r.bottom.toFixed(0)} in ${innerHeight})`);
  }
  if (families.size > 2) out.push(`type: ${families.size} typefaces (${[...families].join(', ')}), limit 2`);
  // Text over a control, or over other text. Nested text and text inside the control itself are not overlaps.
  const inControl = (el) => controls.find((c) => c.contains(el));
  for (let i = 0; i < texts.length; i++) {
    const a = texts[i], sa = seen(a), ca = inControl(a);
    for (const c of controls) {
      if (c === ca || c.contains(a) || a.contains(c)) continue;
      const m = meet(sa, seen(c));
      if (m.r - m.l > 4 && m.b - m.t > 4) fail('overlap', a, `text overlaps the control "${label(c)}"`);
    }
    for (let j = i + 1; j < texts.length; j++) {
      const b = texts[j];
      if (a.contains(b) || b.contains(a) || (ca && ca === inControl(b))) continue;
      const sb = seen(b), m = meet(sa, sb);
      if (area(m) > 0.15 * Math.min(area(sa), area(sb)) && m.r - m.l > 4 && m.b - m.t > 4) fail('overlap', a, `overlaps the text "${label(b)}"`);
    }
  }

  if (document.scrollingElement.scrollWidth > innerWidth + 1) out.push(`overflow: the page is ${document.scrollingElement.scrollWidth} wide in a ${innerWidth} screen`);
  return { out, count: taps.length, smallest, texts: texts.length };
}

for (const [device, d] of Object.entries(DEVICES)) {
  const context = await browser.newContext({ viewport: { width: d.width, height: d.height }, isMobile: !!d.mobile, hasTouch: !!d.mobile, deviceScaleFactor: 1 });
  const sideways = device === 'iphone-sideways';
  const runs = [];
  for (const pg of PAGES) {
    if (sideways && pg.deep) continue;
    const sizes = pg.room || !FLOWS.has(device) ? ['standard'] : TEXT_SIZES;
    for (const text of sizes) runs.push({ ...pg, text, act: sideways && pg.room ? undefined : pg.act });
  }
  for (const pg of runs) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}try.html${pg.hash}${pg.hash.includes('?') ? '&' : '?'}text=${pg.text}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    try {
      if (pg.act) await pg.act(page);
    } catch (e) { errors.push(`could not reach this screen: ${e.message.split('\n')[0]}`); }
    await page.waitForTimeout(1200); // let entrances and animations settle
    const res = await page.evaluate(inPage);
    measured += res.count; screens++;
    const where = `${device} / ${pg.name}${pg.text === 'standard' ? '' : ` (text ${pg.text})`}`;
    console.log(`${where}: ${res.count} tap targets, ${res.texts} pieces of text, smallest text ${res.smallest.toFixed(1)}pt as drawn`);
    for (const f of [...new Set(res.out)]) failures.push(`${where}: ${f}`);
    for (const e of errors) failures.push(`${where}: script error: ${e}`);
    if (shots) { mkdirSync('design-shots', { recursive: true }); await page.screenshot({ path: `design-shots/${device}-${pg.name}-${pg.text}.png`, fullPage: true }); }
    await page.close();
  }
  await context.close();
}

await browser.close();
await new Promise((r) => server.httpServer.close(r));
if (failures.length) {
  console.error(`Design checks: ${failures.length} failure(s)\n` + failures.map((f) => ' - ' + f).join('\n'));
  process.exit(1);
}
console.log(`Design checks passed: ${Object.keys(DEVICES).length} screen sizes, ${PAGES.length} screens, two text sizes on the notebook pages (${screens} in all), ${measured} tap targets measured.`);
