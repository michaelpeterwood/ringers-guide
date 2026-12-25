// The journeys he will really make, walked by tapping only what is on screen, on four screen shapes.
// Each one counts its taps and says where Back leads. Run after `vite build`: node scripts/check-journeys.mjs
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const SHAPES = { 'sideways iPad': [1180, 820], 'upright iPad': [820, 1180], 'upright iPhone': [390, 844], 'sideways iPhone': [844, 390] };
const server = await preview({ preview: { port: 4190, strictPort: false }, logLevel: 'silent' });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ['--autoplay-policy=no-user-gesture-required'] });
const failures = [], counts = {};
// Photographs live on Wikimedia; a one-pixel stand-in keeps the check independent of the network.
const DOT = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

async function start(shape, hash = 'notebook') {
  const [width, height] = SHAPES[shape];
  const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
  await context.route(/wikimedia\.org|wikipedia\.org/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/gif', body: DOT }) : r.abort()));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let taps = 0, turns = 0;
  const visible = (at) => at.evaluate((e) => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return x > 0 && x < innerWidth && r.top >= -1 && r.bottom <= innerHeight + 1 && e.contains(document.elementFromPoint(x, y)); });
  const me = {
    page, width, height,
    get taps() { return taps; }, get turns() { return turns; },
    async tap(selector, text) {
      const at = (text ? page.locator(selector).filter({ hasText: text }) : page.locator(selector)).first();
      await at.waitFor();
      await page.waitForTimeout(350);   // the page has settled
      // Not on this page: turn the page, as he would, until it is.
      while (!(await visible(at))) { const next = page.locator('.nb [data-turn="1"]').last(); if (!(await next.count())) throw new Error(`cannot be reached: ${selector} ${text ?? ''}`); await next.click(); turns++; await page.waitForTimeout(700); }
      const r = await at.boundingBox();
      await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
      taps++;
      await page.waitForTimeout(250);
    },
    async tapScreen() { await page.mouse.click(width / 2, height * 0.45); taps++; await page.waitForTimeout(150); },
    back: () => me.tap('.nb-back, .nc-back'),
    title: () => page.locator('h1').first().evaluate((e) => (e.getAttribute('aria-label') || e.textContent).trim()),
    sees: (selector) => page.locator(selector).first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }),
    turn: async () => { const v = page.viewportSize(); await page.setViewportSize({ width: v.height, height: v.width }); await page.waitForTimeout(400); },
    is: (got, want, what) => { if (got !== want) throw new Error(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); },
    end: async () => { await context.close(); if (errors.length) throw new Error(`page error: ${errors[0]}`); },
  };
  await page.goto(`${base}#/${hash}`);
  await page.waitForSelector('.nb');
  return me;
}

const row = (name) => [`[data-row]`, new RegExp(`^\\W*${name}\\b`)];
const JOURNEYS = {
  'Turning pages: on, back, the keys, and the page kept': async (me) => {
    const { page } = me;
    await page.goto(`${base}#/notebook-churches?county=Devon`);
    await page.waitForSelector('.tp-n');
    await page.evaluate(() => document.fonts.ready);
    const at = async () => { await page.waitForTimeout(700); return +(await page.locator('.tp-n').first().textContent()).match(/\d+/)[0]; };
    const n = await at();
    await me.tap('.np-turn.is-next'); await me.tap('.np-turn.is-next');
    me.is(await at(), n + 2, 'after two turns');
    await me.tap('.np-turn.is-prev');
    me.is(await at(), n + 1, 'after one back');
    await page.keyboard.press('ArrowRight');
    me.is(await at(), n + 2, 'after the arrow key');
    await page.mouse.wheel(0, 900);
    me.is(await page.evaluate(() => scrollY), 0, 'scrolled');
    // Every row is on some page, whole: none is split between two or lost past the last.
    const lost = await page.evaluate(() => { const s = document.querySelector('.tp.is-on .tp-sheet').getBoundingClientRect(); return [...document.querySelectorAll('[data-row]')].filter((e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length !== 1 || r.top < s.top - 1 || r.bottom > s.bottom + 1; }).length; });
    me.is(lost, 0, 'rows split or lost');
    const last = +(await page.locator('.tp-n').first().textContent()).match(/of (\d+)/)[1];
    const end = await page.evaluate(() => { const s = document.querySelector('.tp.is-on .tp-sheet').getBoundingClientRect(); return Math.floor(([...document.querySelectorAll('[data-row]')].pop().getBoundingClientRect().left - s.left) / s.width) + 1; });
    me.is(end, last, 'the last church is on the last page');
    return `${last} pages`;
  },
  "Leek's history shows without asking Wikipedia": async (me) => {
    await me.tap('.nb-link', 'Contents');
    await me.tap('.np-entry', 'Find a church');
    await me.page.fill('.np-find input', 'Leek');
    await me.tap(...row('Leek'));
    await me.tap('.nb-row', 'See the church');
    const text = me.page.locator('.np-flow .np-text p').first();
    await text.waitFor({ timeout: 5000 });
    if (!(await text.textContent()).startsWith('St Edward the Confessor')) throw new Error(`the wrong words: ${await text.textContent()}`);
    // The town's part follows the church's, over the page on an iPad and further down on a phone.
    const town = me.page.locator('.np-spread:not(.is-ghost) .np-text, .np-text-all, .np-text-start, .np-text-next').filter({ hasText: 'market town' });
    for (let n = 0; n < 6 && !(await town.count()); n++) { await me.tap('.np-turn.is-next'); await me.page.waitForTimeout(900); }
    me.is(await town.count() > 0, true, "the town's history");
    return 'yes';
  },
  'A history that cannot be had says so, and can be tried again': async (me) => {
    await me.page.route(/\/stories\//, (r) => r.fulfill({ status: 404 }));
    await me.page.goto(`${base}#/notebook-church?id=15151`);
    await me.page.locator('.np-untold').waitFor({ timeout: 5000 });
    await me.page.unroute(/\/stories\//);
    await me.page.route(/wikipedia\.org\/api\/rest_v1/, (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { title: 'Truro', extract: 'Stand-in words, long enough to be shown on the page.' } }));
    await me.tap('.np-untold button');
    await me.page.locator('.np-flow .np-text p').first().waitFor({ timeout: 5000 });
    return 'yes';
  },
  'Find Truro, open it, go back': async (me) => {
    await me.tap('.nb-link', 'Contents');
    await me.tap('.np-entry', 'Find a church');
    await me.page.fill('.np-find input', 'Truro');
    await me.tap(...row('Truro'));
    me.is(await me.title(), 'Truro', 'page opened');
    const n = me.taps;
    await me.back();
    me.is(await me.title(), 'Find a church', 'Back leads to');
    me.is(await me.page.inputValue('.np-find input'), 'Truro', 'his search');
    await me.back();
    me.is(await me.title(), 'Contents', 'Back again leads to');
    return `${n} taps`;
  },
  'Madron from low in Cornwall, go back': async (me) => cornwall(me, false),
  'The same, turning the device before Back': async (me) => cornwall(me, true),
  'The board for his first peal': async (me) => {
    await me.tap('.nb-link', 'Contents');
    await me.tap('.np-entry', 'All your record boards');
    await me.tap('.np-first');
    await me.page.waitForSelector('.np-board');
    if (!/1959/.test(await me.page.textContent('.np-board'))) throw new Error('not the 1959 board');
    me.is(me.taps, 3, 'taps'); me.is(me.turns, 0, 'pages turned');
    return '3 taps, no turning';
  },
  'The first pull at Leek': async (me) => {
    await me.tap('.nb-back');
    await me.tap(...row('Leek'));
    await me.tap('.nb-go');
    await me.page.waitForSelector('.nc-rope');
    await me.tap('.nc-rope >> nth=4');
    await me.tap('.rl-go');
    await me.tapScreen();
    if (await me.page.locator('.nr-cue', { hasText: 'Tap when you are ready' }).count()) throw new Error('the pull did nothing');
    me.is(me.taps, 6, 'taps');
    // Back stops the ringing, then leaves the room, then returns to the county.
    await me.page.goBack(); await me.page.waitForTimeout(300);
    me.is(await me.page.locator('.nc-rope').count(), 10, 'Back from ringing shows the ropes');
    await me.back();
    me.is(await me.title(), 'Leek', 'Back from the room leads to');
    await me.back();
    me.is(await me.title(), 'Staffordshire', 'Back from Leek leads to');
    return '6 taps';
  },
  'The real church at Madron': async (me) => {
    await me.tap('.nb-link', 'Contents');
    await me.tap('.np-entry', 'Find a church');
    await me.tap('.np-letter', /^M$/);
    await me.tap(...row('Madron'));
    await me.page.waitForSelector('img.nb-plate-photo');
    if (me.taps > 4) throw new Error(`${me.taps} taps`);
    return `${me.taps} taps`;
  },
  '"Look to" is in view at Horton and at Leek': async (me) => {
    for (const hash of ['notebook', 'notebook-tower?id=11585']) {
      await me.page.goto(`${base}#/${hash}`);
      await me.page.waitForSelector('.nb-go');
      await me.page.waitForTimeout(400);
      const r = await me.page.locator('.nb-go').boundingBox();
      if (r.y + r.height > me.height) throw new Error(`${hash}: ends ${Math.round(r.y + r.height - me.height)}px below the screen`);
    }
    return 'yes';
  },
  'Boards in the room close on Back, and his settings are kept but not his rope': async (me) => {
    const { page } = me;
    await me.tap('.nb-go');
    await me.tap('.nc-set');
    await me.tap('.nc-set-row .nc-pick-i', 'Brisk');
    await page.goBack(); await page.waitForTimeout(300);
    me.is(await page.locator('.nc-pick').count(), 0, 'Settings after Back');
    await me.tap('.nc-method');
    await me.tap('.nc-pick-list .nc-pick-i', 'Plain Hunt');
    me.is(await page.locator('.nc-pick').count(), 1, 'the method board stays open');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    me.is(await page.locator('.nc-pick').count(), 0, 'the method board after Escape');
    await me.tap('.nc-rope >> nth=2');
    await me.tap('.rl-method');
    await page.goBack(); await page.waitForTimeout(300);
    me.is(`${await page.locator('.nc-pick').count()}/${await page.locator('.rl').count()}`, '0/1', 'Back closes only the top board');
    await page.goBack(); await page.waitForTimeout(300);
    me.is(await page.locator('.rl').count(), 0, 'the starting board after Back');
    await page.reload(); await page.waitForSelector('.nc-rope');
    me.is(await page.locator('.nc-rope.is-mine').count(), 0, 'no rope is chosen for him');
    if (!/Plain Hunt/.test(await page.textContent('.nc-method'))) throw new Error('the method was forgotten');
    await me.tap('.nc-set');
    me.is(await page.locator('.nc-pick-i.is-on', { hasText: 'Brisk' }).count(), 1, 'the speed was kept');
    await me.tap('.nc-pick-done');
    await me.back();
    me.is(await me.title(), 'Horton', 'Back from the room leads to');
    return 'yes';
  },
  'Turning the device while ringing keeps the ringing': async (me) => {
    await me.tap('.nb-go');
    await me.tap('.nc-rope >> nth=2');
    await me.tap('.rl-go');
    await me.tap('.nr-auto');
    await me.tapScreen();
    await me.page.waitForTimeout(3500);
    await me.turn();
    me.is(await me.page.locator('.nr-stop').textContent(), 'Stand', 'the button');
    me.is(await me.page.locator('.nc-rope.is-mine .nc-num').textContent(), '3', 'his rope');
    return 'yes';
  },
  'First lesson starts from Contents': async (me) => {
    await me.tap('.nb-link', 'Contents');
    await me.tap('.np-entry', 'First lesson');
    await me.page.waitForSelector('.nr-coach');
    me.is(await me.page.locator('.nc-rope.is-mine .nc-num').textContent(), '2', 'the lesson rope');
    await me.page.goBack(); await me.page.waitForTimeout(300);
    await me.back();
    me.is(await me.title(), 'Contents', 'Back leads to');
    return `${me.taps - 1} taps`;
  },
  'Stepping along the boards does not lengthen the way back': async (me) => {
    await me.tap('.nb-link', 'Contents');
    await me.tap('.np-entry', 'All your record boards');
    await me.tap('.np-first');
    await me.tap('button', 'Later');
    await me.tap('button', 'Later');
    if (/1959/.test(await me.page.textContent('.np-board'))) throw new Error('Later did not move on');
    await me.back();
    me.is(await me.title(), 'Record boards', 'Back leads to');
    return 'yes';
  },
  'Somewhere new, and a page opened with no earlier page': async (me) => {
    await me.tap('.nb-link', 'Contents');
    await me.tap('.np-entry', 'Somewhere new');
    await me.page.waitForSelector('.nt .nb-foot');
    const first = await me.title();
    await me.tap('.nb-foot', 'Another church');
    await me.page.waitForFunction((t) => { const h = document.querySelector('h1'); return h && (h.getAttribute('aria-label') || h.textContent).trim() !== t; }, first);
    await me.back();
    me.is(await me.title(), first, 'Back leads to');
    const cold = await start(Object.keys(SHAPES).find((k) => SHAPES[k][0] === me.width), 'notebook-tower?id=11585');
    await cold.back();
    cold.is(await cold.title(), 'Staffordshire', 'with no earlier page, Back leads to');
    await cold.end();
    return 'yes';
  },
};

async function cornwall(me, turning) {
  const { page } = me;
  await me.tap('.nb-link', 'Contents');
  await me.tap('.np-entry', 'Every county');
  await me.tap('[data-row]', /^\W*Cornwall/);
  await me.tap('.np-letter', /^M$/);   // straight to the letter
  await me.tap(...row('Madron'));
  me.is(await me.title(), 'Madron', 'page opened');
  const n = me.taps;
  if (turning) await me.turn();
  await me.back();
  me.is(await me.title(), 'Cornwall', 'Back leads to');
  const seen = await page.locator('[data-row]').filter({ hasText: /^\W*Madron\b/ }).first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top > 0 && r.bottom < innerHeight; });
  me.is(seen, true, 'Madron is in view again');
  return `${n} taps${turning ? ', turned' : ''}`;
}

const jobs = Object.keys(JOURNEYS).flatMap((name) => Object.keys(SHAPES).map((shape) => ({ name, shape })));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    let me;
    try {
      me = await start(job.shape);
      const said = await JOURNEYS[job.name](me);
      await me.end();
      (counts[job.name] ??= {})[job.shape] = said;
    } catch (e) {
      failures.push(`${job.shape}, ${job.name}: ${String(e.message).split('\n')[0]}`);
      if (process.env.SHOTS && me) await me.page.screenshot({ path: `${process.env.SHOTS}/${job.name.replace(/\W+/g, '-')}-${job.shape.replace(' ', '-')}.png` }).catch(() => {});
    }
  }
}));
await browser.close();
await server.close();
for (const [name, by] of Object.entries(counts)) console.log(`${name}: ${[...new Set(Object.values(by))].join(' / ')} (${Object.keys(by).length} of 4 shapes)`);
if (failures.length) { console.error(`${failures.length} journeys failed:\n${failures.join('\n')}`); process.exit(1); }
console.log('Every journey works on every shape.');
