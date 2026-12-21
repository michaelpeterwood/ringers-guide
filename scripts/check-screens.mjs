// Screen checks for the notebook app. For every page at five screen sizes it confirms: no text under 18 points,
// no tap target under 44 points, no page wider than the screen, and no two controls overlapping. Phones and the
// upright iPad are also checked at the largest text setting.
// Run after `vite build`: node scripts/check-screens.mjs
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const SIZES = [[1180, 820, 'iPad'], [1024, 768, 'older iPad'], [1366, 1024, 'large iPad'], [820, 1180, 'upright iPad'], [390, 844, 'iPhone'], [844, 390, 'sideways iPhone'],
  [390, 844, 'iPhone at the largest text', 1.3], [820, 1180, 'upright iPad at the largest text', 1.3]];
const ROUTES = ['notebook', 'notebook-contents', 'notebook-county', 'notebook-tower?id=12033', 'notebook-tower?id=11585', 'notebook-find?q=Lee', 'notebook-rang', 'notebook-counties', 'notebook-churches?county=Devon', 'notebook-tower?id=14929', 'notebook-listen', 'notebook-listen?id=11585', 'notebook-church?id=11585', 'notebook-boards', 'notebook-boards?p=P1124889', 'notebook-boards?p=P1798912', 'notebook-records', 'notebook-records?id=11221', 'notebook-records?id=13635', 'notebook-records?id=15792', 'notebook-boards?p=P1625260&from=13635', 'notebook-church', 'notebook-tower?id=11278', 'notebook-chamber?tower=11278', 'notebook-chamber?tower=12033', 'notebook-chamber?tower=11585', 'notebook-chamber?tower=14240', 'notebook-chamber'];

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
    if (r.width < 43.5 || r.height < 43.5) out.push(`tap ${r.width.toFixed(0)}x${r.height.toFixed(0)}: "${name(e)}"`);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`page is ${document.documentElement.scrollWidth} wide on a ${innerWidth} screen`);
  // Controls (buttons and the boards of the ringing room) must not sit on top of one another.
  const modal = document.querySelector('.rl, .nc-pick');
  const ctl = [...(modal ?? nb).querySelectorAll('button, a[href], .nr-cue, .nr-line, .nr-call, .nc-prompt')].filter(shown).filter((e) => !e.classList.contains('nc-rope') && !e.classList.contains('rl'));
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
    const a = ctl[i], b = ctl[j];
    if (a.contains(b) || b.contains(a)) continue;
    const A = a.getBoundingClientRect(), B = b.getBoundingClientRect();
    const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
    if (w > 2 && h > 2) out.push(`overlap: "${name(a)}" and "${name(b)}"`);
  }
  return { out, n };
}

for (const [width, height, device, text] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height } });
  const check = async (what) => {
    const { out, n } = await page.evaluate(inPage);
    measured += n;
    for (const f of out) failures.push(`${device} ${width}x${height}, ${what}: ${f}`);
  };
  for (const route of ROUTES) {
    await page.goto(`${base}#/${route}${text ? `${route.includes('?') ? '&' : '?'}text=${text}` : ''}`);
    await page.reload();
    await page.waitForSelector('.nb');
    await page.waitForTimeout(400);
    await check(route);
    if (!route.startsWith('notebook-chamber')) continue;
    // The ringing room: choose a rope, open the board, take hold, and ring a little.
    await page.click('.nc-rope >> nth=2', { force: true });
    await check('chamber, rope chosen');
    await page.click('.nc-ring');
    await page.waitForTimeout(2600);   // the board swings in and the bells greet in turn
    await check('opening board');
    await page.click('.rl-go');
    await page.waitForTimeout(300);
    await check('ringing, before the first pull');
    await page.click('.nr-auto');
    await page.mouse.click(width / 2, height / 3);
    await page.waitForTimeout(7000);
    await check('ringing');
  }
  await page.close();
}
await browser.close();
await server.close();
if (failures.length) { console.error(`${failures.length} screen check failures (${measured} things measured):\n` + [...new Set(failures)].join('\n')); process.exit(1); }
console.log(`Screen checks pass: ${measured} things measured on ${ROUTES.length} pages at ${SIZES.length} sizes.`);
