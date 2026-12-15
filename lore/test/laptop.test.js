// The laptop build is not the phone build stretched: it keeps its two columns and gets its own way around.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let server, base, browser, page;

const search = async term => {
  await page.fill('#q', term);
  await page.waitForSelector('#results li');
  await page.press('#q', 'Enter');
  await page.waitForTimeout(250);
};
const onScreen = sel => page.evaluate(s => {
  const r = document.querySelector(s).getBoundingClientRect();
  return r.top < innerHeight && r.bottom > 0;
}, sel);

test.before(async () => {
  build();
  server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html');
    const file = path.join(DIST, path.normalize(rel));
    if (!file.startsWith(DIST) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(you => localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify(you)), { adults: true, crew: 'friends' });
  page = await context.newPage();
  await page.goto(base + 'index.html');
});

test.after(async () => {
  await browser?.close();
  await new Promise(r => server.close(r));
});

test('the laptop keeps the quest and the map side by side', async () => {
  const tracks = await page.evaluate(() => getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length);
  assert.equal(tracks, 2, 'two columns, not the phone single file');
});

test('the bar stays at the top of the window however far you scroll', async () => {
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(200);
  const top = await page.evaluate(() => document.getElementById('nav').getBoundingClientRect().top);
  assert.ok(top >= -1 && top < 90, `the bar is still in reach, got top ${top}`);
  await page.evaluate(() => window.scrollTo(0, 0));
});

test('settings is one click away instead of twenty thousand pixels down', async () => {
  await page.click('#jump button[data-go="set"]');
  await page.waitForTimeout(400);
  assert.ok(await onScreen('#settings'), 'the settings panel is on screen');
  await page.evaluate(() => window.scrollTo(0, 0));
});

test('search on the laptop finds a spot and takes you to it', async () => {
  await search('qaryat');
  assert.ok(await page.isVisible('.spotcard.found'), 'the card it found is marked');
  assert.ok(await onScreen('.spotcard.found'), 'and it is on screen');
  const name = await page.textContent('.spotcard.found h4, .spotcard.found h5, .spotcard.found strong');
  assert.match(name, /Qaryat/, `the right card, got "${name}"`);
});

test('search on the laptop changes the look', async () => {
  await search('comic');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.look), 'comic', 'the look is on');
  await page.click('#looks button[data-look=""]');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.look || ''), '', 'and back off again');
});

test('every page in the jump bar is a place the laptop can actually go', async () => {
  const gone = await page.evaluate(() => [...document.querySelectorAll('#jump button')]
    .map(b => [b.dataset.go, !!document.getElementById(SECTIONS[b.dataset.go]?.slice(1))]));
  for (const [id, found] of gone) assert.ok(found, `${id} has a section to jump to`);
  assert.ok(gone.length >= 5, `and the bar lists them all, got ${gone.length}`);
});
