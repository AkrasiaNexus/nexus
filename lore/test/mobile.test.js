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

test('the phone build opens on the quest, under a bar of six icons', async () => {
  // Arrange: the bar as the build leaves it.
  const tabs = await page.$$eval('#tabs button', bs => bs.map(b => [b.dataset.tab, b.getAttribute('aria-selected')]));

  // Assert: six ways in, the quest first, and every icon drawn.
  assert.deepEqual(tabs.map(t => t[0]), ['quest', 'spots', 'album', 'heat', 'uae', 'set']);
  assert.equal(tabs[0][1], 'true');
  assert.equal(await page.$$eval('#tabs button svg', s => s.length), 6);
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

const search = async term => {
  await page.fill('#q', term);
  await page.waitForTimeout(60);
  return page.$$eval('#results [role="option"]', rs => rs.map(r => r.innerText));
};

test('the search bar sits above every tab', async () => {
  // Arrange + act: walk the whole bar.
  const seen = [];
  for (const id of ['quest', 'album', 'heat', 'uae']) {
    await tab(id);
    seen.push(await page.isVisible('#q'));
  }

  // Assert: one search field, on all four.
  assert.deepEqual(seen, [true, true, true, true]);
  assert.equal(await page.$$eval('#q', qs => qs.length), 1);
});

test('searching a spot lands you on that spot', async () => {
  // Act: look for the skate park from another tab.
  await tab('uae');
  const hits = await search('circuit');
  await page.click('#results [role="option"]');

  // Assert: the spot list is up, the card is on screen, and the field is clear again.
  assert.ok(hits[0].includes('Circuit X'), `first hit was ${hits[0]}`);
  assert.ok(await page.isVisible('#pane-spots'));
  const card = await page.$('#spotgrid [data-plan="circuitx"]');
  assert.ok(await card.isVisible());
  assert.ok(await page.evaluate(() => !!document.querySelector('.spotcard.found')), 'the card it found is marked');
  assert.equal(await page.inputValue('#q'), '');
});

test('searching a region switches the map to it', async () => {
  // Act: ask for Al Ain by name.
  await search('al ain');
  await page.click('#results [role="option"]');

  // Assert: the app's own region chip did the work.
  assert.deepEqual(await page.evaluate(() => state.regions), ['alain'], 'searching an area picks it on its own');
  assert.equal(await page.getAttribute('#regions button[data-r="alain"]', 'aria-pressed'), 'true');
  await page.evaluate(() => pickRegion('ad', true));
});

test('searching a page name opens that tab', async () => {
  // Act: type the name of a tab rather than a place.
  const hits = await search('emirates');
  await page.click('#results [role="option"]');

  // Assert: you are on it.
  assert.ok(hits.some(h => /emirates/i.test(h)));
  assert.ok(await page.isVisible('#pane-uae'));
  await tab('quest');
});

test('a search that matches nothing says so instead of guessing', async () => {
  // Act: type something that is nowhere in the app.
  const hits = await search('qwertyuiop');

  // Assert: no options to tap, and a line saying why.
  assert.equal(hits.length, 0);
  assert.match(await page.innerText('#results'), /nothing/i);
  await page.fill('#q', '');
});

test('the quest icon brings the whole night back', async () => {
  // Act: go away and come back.
  await tab('uae');
  await tab('quest');

  // Assert: the controls, the quest it rolled and the footer are all still on it.
  assert.ok(await page.isVisible('#roll'));
  assert.ok(await page.isVisible('#quest'));
  assert.ok(await page.isVisible('.foot'));
  assert.ok(await page.isHidden('#spotgrid'), 'and the spot list has a screen of its own now');
});

test('the search bar covers the width it sticks over, and never the first-run questions', async () => {
  // Arrange: a first visit, so the intro is the only thing you should be able to touch.
  const fresh = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const first = await fresh.newPage();
  await first.goto(base + 'mobile.html');
  await first.waitForSelector('#intro:not([hidden])');

  // Assert: whatever is drawn where the search bar sits belongs to the intro, not the bar.
  const over = await first.evaluate(() => {
    const box = document.getElementById('nav').getBoundingClientRect();
    const el = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return !!el.closest('#intro');
  });
  assert.ok(over, 'the first-run dialog is in front of the search bar');
  await fresh.close();

  // Assert: once you are in, the bar's background reaches both edges of the screen.
  const width = await page.$eval('#nav', el => el.getBoundingClientRect().width);
  assert.equal(width, 390, 'the bar spans the full width, so nothing shows past it');
});
