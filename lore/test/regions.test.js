// You can be up for more than one part of the emirate at once, and the quest tells you which station it starts from.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let server, base, browser, page;

const tapRegion = id => page.click(`#regions button[data-r="${id}"]`);
const picked = () => page.evaluate(() => state.regions.slice());
const onlyCity = () => page.evaluate(() => { state.regions = ['ad']; renderControls(); rollCurrent(); drawMap(); });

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

test('tapping a second area adds it instead of replacing the first', async () => {
  await tapRegion('mussafah');
  assert.deepEqual(await picked(), ['ad', 'mussafah'], 'both are on');
  const pressed = await page.$$eval('#regions button[aria-pressed="true"]', els => els.map(e => e.dataset.r));
  assert.deepEqual(pressed.sort(), ['ad', 'mussafah'], 'and both chips show it');
});

test('tapping an area again turns it off, but the last one will not go', async () => {
  await tapRegion('mussafah');
  assert.deepEqual(await picked(), ['ad'], 'the second one came off');
  await tapRegion('ad');
  assert.deepEqual(await picked(), ['ad'], 'the last one stays, or there is nothing to plan');
});

test('the spot list spans every area you picked', async () => {
  await onlyCity();
  const alone = await page.evaluate(() => SPOTS.filter(allowedToday).length);
  await tapRegion('yas');
  const both = await page.evaluate(() => ({
    total: SPOTS.filter(allowedToday).length,
    regions: new Set(SPOTS.filter(allowedToday).map(spotRegion)).size,
  }));
  assert.ok(both.total > alone, `more places to choose from, got ${both.total} against ${alone}`);
  assert.equal(both.regions, 2, 'drawn from both areas');
});

test('a quest in an area with its own station says so', async () => {
  // Eight of the ten areas are reached from Abu Dhabi Bus Station; Al Ain and Al Dhafra start from their own.
  await tapRegion('alain');
  await page.evaluate(() => { state.budget = 90; state.curfew = 23 * 60; planSpot('mubazzarah'); });
  const sched = await page.evaluate(() => state.quest.plan.sched.map(r => r[1]).join(' | '));
  assert.match(sched, /Leave Al Ain Bus Station/, `the schedule names the Al Ain station, got "${sched}"`);
  await page.evaluate(() => planSpot('bateen'));
  const island = await page.evaluate(() => state.quest.plan.sched.map(r => r[1]).join(' | '));
  assert.match(island, /Leave Abu Dhabi Bus Station/, `and an island quest in the same pool still starts on the island, got "${island}"`);
  await tapRegion('alain');
});

test('the map and the counter cover everything you picked', async () => {
  const shown = await page.evaluate(() => ({
    title: document.getElementById('mapTitle').textContent,
    count: document.getElementById('explored').textContent,
    of: SPOTS.filter(s => ['ad', 'yas'].includes(spotRegion(s))).length,
  }));
  assert.match(shown.title, /2 areas/, `the map says how many areas it covers, got "${shown.title}"`);
  assert.match(shown.count, new RegExp(`of ${shown.of} explored`), `and the counter adds them up, got "${shown.count}"`);
});

test('searching an area name picks that one on its own', async () => {
  await page.fill('#q', 'Al Ain');
  await page.waitForSelector('#results li');
  await page.press('#q', 'Enter');
  await page.waitForTimeout(250);
  assert.deepEqual(await picked(), ['alain'], 'the search puts you in one area, not three');
  await onlyCity();
});
