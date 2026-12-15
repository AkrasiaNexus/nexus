// The phone build: the same app, split across a bottom bar.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let server, base, browser, page;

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
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  // A returning visitor, so the intro stays out of the way.
  await context.addInitScript(you => localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify(you)), { adults: false, crew: 'friends' });
  page = await context.newPage();
  await page.goto(base + 'mobile.html');
  await page.waitForSelector('#tabs button');
});

test.after(async () => { await browser?.close(); await new Promise(r => server.close(r)); });

const tab = id => page.click(`#tabs button[data-tab="${id}"]`);

test('the phone build opens on the quest, under a bar of four icons', async () => {
  // Arrange: the bar as the build leaves it.
  const tabs = await page.$$eval('#tabs button', bs => bs.map(b => [b.dataset.tab, b.getAttribute('aria-selected')]));

  // Assert: four ways in, the quest first, and every icon drawn.
  assert.deepEqual(tabs.map(t => t[0]), ['quest', 'album', 'heat', 'uae']);
  assert.equal(tabs[0][1], 'true');
  assert.equal(await page.$$eval('#tabs button svg', s => s.length), 4);
  assert.ok(await page.isVisible('#roll'), 'the quest controls are on the first tab');
  assert.ok(await page.isHidden('#lore'), 'the Lore Book is not on the quest tab');
});

test('the album icon opens the Lore Book and leaves the quest behind', async () => {
  // Act: tap the album.
  await tab('album');

  // Assert: the book is up, the quest is gone, and the bar says where you are.
  assert.ok(await page.isVisible('#lore'));
  assert.ok(await page.isHidden('#roll'));
  assert.equal(await page.getAttribute('#tabs button[data-tab="album"]', 'aria-selected'), 'true');
  assert.equal(await page.getAttribute('#tabs button[data-tab="quest"]', 'aria-selected'), 'false');
});

test('the heat map icon opens the map of the city on its own', async () => {
  // Act: tap the map.
  await tab('heat');

  // Assert: the canvas has the screen to itself.
  assert.ok(await page.isVisible('#map'));
  assert.ok(await page.isHidden('#lore'));
  assert.ok(await page.evaluate(() => document.getElementById('map').getBoundingClientRect().width > 0));
});

test('the emirates icon opens an empty tab, on purpose', async () => {
  // Act: tap the emirates.
  await tab('uae');

  // Assert: a stated gap, not a broken screen, and no spots pretending to be there.
  const pane = await page.$('#pane-uae');
  assert.match(await pane.innerText(), /nothing here yet/i);
  assert.equal(await page.$$eval('#pane-uae .card, #pane-uae .quest', els => els.length), 0);
});

test('the quest icon brings the whole night back', async () => {
  // Act: go away and come back.
  await tab('uae');
  await tab('quest');

  // Assert: the controls, the spot list and the footer are all still on it.
  assert.ok(await page.isVisible('#roll'));
  assert.ok(await page.isVisible('#spotgrid'));
  assert.ok(await page.isVisible('.foot'));
});
