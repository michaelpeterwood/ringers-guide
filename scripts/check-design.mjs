// Automated design checks (build specification, D-12): tap targets, text sizes, contrast, type style,
// colour jobs, overflow and the Home pill's place, at iPad and iPhone sizes and all three text settings.
// Run after `vite build`: node scripts/check-design.mjs
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const DEVICES = {
  ipad: { width: 1180, height: 820, main: 72, control: 60, row: 64, pill: [32, 28], rope: 60 },
  iphone: { width: 393, height: 852, main: 66, control: 56, row: 56, pill: [16, 54], rope: 59 },
};
const SETTINGS = ['standard', 'large', 'larger'];
const shots = process.argv.includes('--shots');

const server = await preview({ preview: { port: 4179, strictPort: false }, logLevel: 'silent' });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const failures = [];
let measured = 0;

function inPage(d) {
  const out = [];
  const fail = (rule, el, detail) => out.push(`${rule}: ${detail} [${(el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40)}]`);
  const rgb = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  // The colour actually behind an element: its nearest painted backgrounds, composited down to the page.
  const backdrop = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== 'none') return null; // gradient or picture: judged by eye, not by this check
      const c = rgb(cs.backgroundColor);
      if (c.a > 0) { layers.push(c); if (c.a === 1) break; }
    }
    let colour = { r: 255, g: 255, b: 255, a: 1 };
    for (const l of layers.reverse()) colour = over(l, colour);
    return colour;
  };

  // Tap targets.
  const taps = [...document.querySelectorAll('button, a[href], [role="button"]')];
  const min = { main: d.main, control: d.control, row: d.row, small: 44, rope: 44 };
  for (const el of taps) {
    const kind = el.dataset.tap;
    const r = el.getBoundingClientRect();
    if (!kind || !(kind in min)) { fail('tap', el, 'no data-tap kind'); continue; }
    if (r.height < min[kind] - 0.5) fail('tap', el, `${kind} is ${r.height.toFixed(1)} high, needs ${min[kind]}`);
    if (r.width < 44 - 0.5 || r.height < 44 - 0.5) fail('tap', el, `${r.width.toFixed(0)} by ${r.height.toFixed(0)}, under 44 by 44`);
    if (kind === 'rope' && r.width < d.rope - 0.5) fail('rope', el, `strip ${r.width.toFixed(1)} wide, needs ${d.rope}`);
    if (kind !== 'rope' && el.scrollWidth > el.clientWidth + 1) fail('overflow', el, 'text is cut off');
  }
  const mains = taps.filter((e) => e.dataset.tap === 'main').map((e) => e.getBoundingClientRect().height);
  const others = taps.filter((e) => e.dataset.tap === 'control').map((e) => e.getBoundingClientRect().height);
  // Small targets need 12 points clear of any other target.
  for (const el of taps.filter((e) => e.dataset.tap === 'small')) {
    const a = el.getBoundingClientRect();
    for (const o of taps) {
      if (o === el || o.contains(el) || el.contains(o)) continue;
      const b = o.getBoundingClientRect();
      const dx = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
      const dy = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
      if (Math.hypot(dx, dy) < 12 - 0.5) fail('tap', el, `only ${Math.hypot(dx, dy).toFixed(1)} clear of another target`);
    }
  }

  // Text: size, style, contrast.
  const sizes = new Set(); const families = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const size = parseFloat(cs.fontSize);
    sizes.add(Math.round(size * 100) / 100); families.add(cs.fontFamily.split(',')[0].replace(/"/g, '').replace(' Variable', ''));
    if (size < 18) fail('text', el, `${size}px is under 18`);
    if (cs.fontStyle !== 'normal') fail('type', el, 'italic');
    if (cs.textTransform === 'uppercase') fail('type', el, 'all capitals');
    if (parseInt(cs.fontWeight) < 400) fail('type', el, `weight ${cs.fontWeight}`);
    const bg = backdrop(el);
    if (bg) {
      const fg = over(rgb(cs.color), bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const ratio = Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
      if (ratio < 7) fail('contrast', el, `${ratio} to 1, needs 7`);
    }
  }
  if (sizes.size > 3) out.push(`text: ${sizes.size} sizes on one screen (${[...sizes].join(', ')}), limit 3`);
  if (families.size > 2) out.push(`type: ${families.size} families (${[...families].join(', ')}), limit 2`);

  // Colour jobs: red only on ringing controls, blue only on sound, gold only with words.
  const same = (c, hex) => { const h = hex.match(/\w\w/g).map((x) => parseInt(x, 16)); return c.r === h[0] && c.g === h[1] && c.b === h[2] && c.a > 0; };
  for (const el of document.querySelectorAll('body *')) {
    const c = rgb(getComputedStyle(el).backgroundColor);
    const job = el.closest('[data-job]')?.dataset.job;
    if (same(c, '9e1f2b') && job !== 'ringing') fail('colour', el, 'red outside a ringing control');
    if (same(c, '2a4778') && job !== 'sound') fail('colour', el, 'blue outside a sound control');
  }
  for (const el of document.querySelectorAll('.his, .seal')) {
    const holder = el.classList.contains('seal') ? el.parentElement : el;
    const words = (holder.getAttribute('aria-label') || holder.textContent).trim();
    if (words.length < 3) fail('colour', el, 'gold without words');
  }

  // Overflow and the Home pill.
  if (document.documentElement.scrollWidth > innerWidth + 1) {
    const wide = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && ![...e.children].some((c) => c.getBoundingClientRect().right > innerWidth + 1));
    out.push(`overflow: page is ${document.documentElement.scrollWidth} wide in a ${innerWidth} screen; past the edge: ${wide.slice(0, 4).map((e) => `${e.className || e.tagName} "${e.textContent.trim().slice(0, 24)}"`).join('; ')}`);
  }
  const home = document.querySelector('.topbar .pill');
  const hr = home?.getBoundingClientRect();
  if (!home) out.push('pill: no Home pill');
  else if (Math.abs(hr.left - d.pill[0]) > 0.5 || Math.abs(hr.top + scrollY - d.pill[1]) > 0.5) out.push(`pill: Home at ${hr.left}, ${hr.top + scrollY}; belongs at ${d.pill.join(', ')}`);

  return { out, count: taps.length, mainMin: Math.min(...mains, Infinity), otherMax: Math.max(...others, 0) };
}

for (const [name, d] of Object.entries(DEVICES)) {
  for (const setting of SETTINGS) {
    for (const route of ['design', 'design2']) {
      const page = await browser.newPage({ viewport: { width: d.width, height: d.height } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${base}#/${route}?text=${setting}`);
      await page.evaluate(() => document.fonts.ready);
      const res = await page.evaluate(inPage, d);
      measured += res.count;
      const where = `${name} / ${setting} / ${route}`;
      for (const f of res.out) failures.push(`${where}: ${f}`);
      for (const e of errors) failures.push(`${where}: script error: ${e}`);
      if (res.mainMin <= res.otherMax && res.mainMin !== Infinity) failures.push(`${where}: main action (${res.mainMin}) is not taller than other controls (${res.otherMax})`);
      if (shots) { mkdirSync('design-shots', { recursive: true }); await page.screenshot({ path: `design-shots/${name}-${setting}-${route}.png`, fullPage: true }); }
      await page.close();
    }
  }
}

await browser.close();
await new Promise((r) => server.httpServer.close(r));
if (failures.length) {
  console.error(`Design checks: ${failures.length} failure(s)\n` + failures.map((f) => ' - ' + f).join('\n'));
  process.exit(1);
}
console.log(`Design checks passed: 2 devices x 3 text settings x 2 screens, ${measured} tap targets measured.`);
