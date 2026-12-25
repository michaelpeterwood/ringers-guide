// Screen checks for the notebook app. For every page at five screen sizes it confirms: no text under 18 points,
// no tap target under 48 points, no page wider than the screen, nothing that scrolls, no two controls overlapping, and no words or buttons cut off
// by the page, the cloth edge of the notebook or the board they sit on. Phones and the
// upright iPad are also checked at the largest text setting.
// Run after `vite build`: node scripts/check-screens.mjs
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const SIZES = [[1180, 820, 'iPad'], [1024, 768, 'older iPad'], [1366, 1024, 'large iPad'], [820, 1180, 'upright iPad'], [390, 844, 'iPhone'], [844, 390, 'sideways iPhone'],
  [390, 844, 'iPhone at the largest text', 1.3], [820, 1180, 'upright iPad at the largest text', 1.3]];
const ROUTES = ['notebook', 'notebook-near', 'notebook-near?id=11585', 'notebook-listen?id=16198', 'notebook-listen?id=15785', 'notebook-contents', 'notebook-county', 'notebook-tower?id=12033', 'notebook-tower?id=11585', 'notebook-find?q=Lee', 'notebook-rang', 'notebook-counties', 'notebook-churches?county=Devon', 'notebook-tower?id=14929', 'notebook-tower?id=15151', 'notebook-tower?id=11221', 'notebook-tower?id=15151&new=1', 'notebook-church?id=15151', 'notebook-listen', 'notebook-listen?id=11585', 'notebook-church?id=11585', 'notebook-boards', 'notebook-boards?p=P1124889', 'notebook-boards?p=P1798912', 'notebook-records', 'notebook-records?id=11221', 'notebook-records?id=13635', 'notebook-records?id=15792', 'notebook-boards?p=P1625260&from=13635', 'notebook-church', 'notebook-tower?id=11278', 'notebook-chamber?tower=11278', 'notebook-chamber?tower=12033', 'notebook-chamber?tower=11585', 'notebook-chamber?tower=14240', 'notebook-chamber'];

const server = await preview({ preview: { port: 4180, strictPort: false }, logLevel: 'silent' });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--autoplay-policy=no-user-gesture-required'] });
const failures = [];
let measured = 0;

function inPage() {
  const out = [];
  const nb = document.querySelector('.nb');
  if (!nb) return { out: ['page did not draw'], n: 0 };
  const shown = (e) => { const cs = getComputedStyle(e); return e.getClientRects().length > 0 && cs.visibility !== 'hidden' && +cs.opacity > 0; };
  const name = (e) => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 32);
  // Sizes on screen: the stage is scaled to fit wide screens and zoomed on an upright iPad, so measure real boxes.
  const scale = (e) => { const r = e.getBoundingClientRect(); return e.offsetHeight ? r.height / e.offsetHeight : 1; };
  const k = scale(nb);
  let n = 0;
  for (const e of nb.querySelectorAll('*')) {
    if (!shown(e) || e.closest('svg') || e.closest('[aria-hidden="true"]')) continue;
    if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
    n++;
    const size = parseFloat(getComputedStyle(e).fontSize) * k;
    if (size < 17.5) out.push(`text ${size.toFixed(1)}px: "${name(e)}"`);
  }
  const taps = [...nb.querySelectorAll('button, a[href]')].filter(shown);
  for (const e of taps) {
    n++;
    const r = e.getBoundingClientRect();
    // A rope is a thin strip with a wider invisible tap area (its ::after), and any tap on the ringing screen pulls.
    if (e.dataset.tap === 'rope' || e.classList.contains('nc-rope')) continue;
    if (r.width < 47.5 || r.height < 47.5) out.push(`tap ${r.width.toFixed(0)}x${r.height.toFixed(0)}: "${name(e)}"`);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page is ${document.documentElement.scrollWidth} wide on a ${innerWidth} screen`);
  // Controls (buttons and the boards of the ringing room) must not sit on top of one another.
  const modal = document.querySelector('.rl, .nc-pick');
  const ctl = [...(modal ?? nb).querySelectorAll('button, a[href], .nr-cue, .nr-line, .nr-call, .nc-prompt')].filter(shown).filter((e) => !e.classList.contains('nc-rope') && !e.classList.contains('rl'));
  // A control on a page not yet turned to covers nothing: only the part in view counts.
  const inView = (e) => {
    const r = e.getBoundingClientRect(), l = e.closest('.tp-win')?.getBoundingClientRect();
    return l ? { left: Math.max(r.left, l.left), right: Math.min(r.right, l.right), top: Math.max(r.top, l.top), bottom: Math.min(r.bottom, l.bottom) } : r;
  };
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
    const a = ctl[i], b = ctl[j];
    if (a.contains(b) || b.contains(a)) continue;
    const A = inView(a), B = inView(b);
    const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
    if (w > 2 && h > 2) out.push(`overlap: "${name(a)}" and "${name(b)}"`);
  }
  // The way into the ringing is always in view, never below the fold of its board.
  const hold = nb.querySelector('.rl-go');
  if (hold && hold.getBoundingClientRect().bottom > Math.min(innerHeight, hold.closest('.rl-board').getBoundingClientRect().bottom)) out.push('"Take hold" is out of view');
  // Words and buttons must lie on the paper: not off the screen, on the blue cloth, or cut off by the board they sit on.
  // Ropes and pictures are left out, and so is what lies on pages not turned to yet: those are turned to and checked in their turn.
  const box = nb.getBoundingClientRect();
  let edge = { left: 0, right: innerWidth, top: -Infinity, bottom: Infinity };
  if (nb.classList.contains('nc')) edge = { left: 0, right: innerWidth, top: 0, bottom: innerHeight };
  else {
    const [bw] = getComputedStyle(nb).backgroundSize.split(' ').map(parseFloat);
    const flat = getComputedStyle(nb).backgroundImage !== 'none', whole = bw === 100, book = box.height <= innerHeight + 1 && whole;
    // How much of the picture is cloth, measured from paper.jpg. An upright screen shows only its left-hand page.
    const w = box.width * bw / 100;
    if (flat) edge = { left: box.left + w * 0.026, right: whole ? box.left + w * 0.97 : innerWidth, top: box.top + box.height * 0.025, bottom: book ? box.top + box.height * 0.945 : box.bottom };
    else edge = { left: 0, right: innerWidth, top: box.top, bottom: box.bottom };
  }
  // Nothing scrolls, anywhere: what does not fit is turned to.
  if (document.documentElement.scrollHeight > innerHeight + 1) out.push(`the page scrolls: ${document.documentElement.scrollHeight} tall on a ${innerHeight} screen`);
  for (const e of nb.querySelectorAll('*')) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) out.push(`.${e.className} can scroll`);
  for (const e of nb.querySelectorAll('.nc-pick, .nc-pick-list, .nc-set-list, .rl-board, .np-mini')) if (shown(e) && e.scrollHeight > e.clientHeight + 4) out.push(`.${e.className} is ${e.scrollHeight - e.clientHeight}px too full: "${name(e)}"`);
  const away = (e) => { const w = e.closest('.tp-win')?.getBoundingClientRect(); if (!w) return false; const r = e.getBoundingClientRect(); return r.left >= w.right - 2 || r.right <= w.left + 2; };
  const words = [];
  for (const e of nb.querySelectorAll('*')) {
    if (!shown(e) || e.closest('svg, [aria-hidden="true"], .nb-sr, .nc-rope, .nb-gone') ) continue;
    if (e.matches('button, a[href]') && !away(e)) words.push([e, e.getBoundingClientRect()]);
    for (const c of e.childNodes) if (c.nodeType === 3 && c.textContent.trim()) { const r = document.createRange(); r.selectNodeContents(c); const w = e.closest('.tp-win')?.getBoundingClientRect(); for (const line of r.getClientRects()) if (!w || (line.left < w.right - 2 && line.right > w.left + 2)) words.push([e, line]); }
  }
  for (const [e, r] of words) {
    n++;
    if (!r.width) continue;
    let a = { ...edge }, by = 'page or cloth';
    for (let up = e; up && up !== nb.parentElement; up = up.parentElement) {
      const cs = getComputedStyle(up);
      if (cs.overflowX === 'hidden' && up !== nb) { const b = up.getBoundingClientRect(); if (b.left > a.left || b.right < a.right) by = `.${up.className || up.tagName}`; a = { left: Math.max(a.left, b.left), right: Math.min(a.right, b.right), top: Math.max(a.top, b.top - 6), bottom: Math.min(a.bottom, b.bottom + 6) }; }
    }
    const cut = Math.max(a.left - r.left, r.right - a.right, a.top - r.top, r.bottom - a.bottom);
    if (cut > 2) out.push(`cut off ${cut.toFixed(0)}px by the ${by}: "${name(e)}"`);
  }
  return { out, n };
}

async function walk([width, height, device, text], routes) {
  const page = await browser.newPage({ viewport: { width, height } });
  const check = async (what) => {
    const { out, n } = await page.evaluate(inPage);
    measured += n;
    for (const f of out) failures.push(`${device} ${width}x${height}, ${what}: ${f}`);
  };
  for (const route of routes) {
    await page.goto(`${base}#/${route}${text ? `${route.includes('?') ? '&' : '?'}text=${text}` : ''}`);
    await page.reload();
    await page.waitForSelector('.nb');
    await page.waitForTimeout(500);
    await check(route);
    // Turn through the pages: the first few, and on to the last of a short one.
    for (let n = 2; n <= 9 && await page.locator('.nb [data-turn="1"]').count(); n++) {
      await page.locator('.nb [data-turn="1"]').last().click();
      await page.waitForTimeout(720);
      await check(`${route}, page ${n}`);
    }
    if (!route.startsWith('notebook-chamber')) continue;
    // The ringing room: its two boards, then a rope, the starting board, taking hold, ringing a little, and standing.
    const at = route.split('=')[1] ?? 'Horton';
    await page.click('.nc-set'); await page.waitForTimeout(250);
    await check(`Settings board, ${at}`);
    await page.click('.nc-pick-done');
    await page.click('.nc-method'); await page.waitForTimeout(250);
    await check(`method board, ${at}`);
    await page.click('.nc-pick-done'); await page.waitForTimeout(100);
    await page.click('.nc-rope >> nth=2', { force: true });
    await page.waitForTimeout(700);   // the board drops onto its nail
    await check(`starting board, ${at}`);
    await page.click('.rl-go');
    await page.waitForTimeout(300);
    await check(`ringing, before the first pull, ${at}`);
    await page.click('.nr-auto');
    await page.mouse.click(width / 2, height / 3);
    await page.waitForTimeout(7000);
    await check(`ringing, ${at}`);
    if (at !== 'Horton') continue;
    await page.click('.nr-stop');
    await page.waitForSelector('.nr-retry', { timeout: 30000 });
    await check('stood');
  }
  await page.close();
}
// The rooms are slow, because they ring; so each size's pages and rooms are walked side by side.
const only = (process.env.ONLY ?? '').split(',').filter(Boolean);   // ONLY="iPhone,iPad" walks just those sizes while fixing
const pages = ROUTES.filter((r) => !r.startsWith('notebook-chamber')), rooms = ROUTES.filter((r) => r.startsWith('notebook-chamber'));
const jobs = SIZES.filter(([, , name]) => !only.length || only.includes(name)).flatMap((size) => [...rooms.map((r) => [size, [r]]), [size, pages.slice(0, pages.length / 2)], [size, pages.slice(pages.length / 2)]]);
await Promise.all(Array.from({ length: 10 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await walk(...job); }));
await browser.close();
await server.close();
if (failures.length) { console.error(`${failures.length} screen check failures (${measured} things measured):\n` + [...new Set(failures)].join('\n')); process.exit(1); }
console.log(`Screen checks pass: ${measured} things measured on ${ROUTES.length} pages at ${SIZES.length} sizes.`);
