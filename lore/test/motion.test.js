// Motion: short, once, where something changed, and gone entirely under reduced motion.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let server, base, browser, context, page;
const animation = sel => page.$eval(sel, el => getComputedStyle(el).animationName);
const seconds = (sel, prop) => page.$eval(sel, (el, p) => parseFloat(getComputedStyle(el)[p]), prop);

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
  context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(you => localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify(you)), { adults: false, crew: 'friends' });
  page = await context.newPage();
  await page.goto(base + 'mobile.html');
});

test.after(async () => {
  await browser?.close();
  await new Promise(r => server.close(r));
});

test('a rolled quest comes in rather than appearing', async () => {
  await page.click('#roll');
  assert.notEqual(await animation('#quest'), 'none', 'the card itself animates');
  assert.notEqual(await animation('#quest .qhead'), 'none', 'and its lines come in behind it');
  // Act: roll again. The card is never replaced, so the animation has to be restarted by hand.
  const first = await page.$eval('#quest h2', h => h.textContent);
  for (let i = 0; i < 6 && (await page.$eval('#quest h2', h => h.textContent)) === first; i++) await page.click('#roll');
  assert.notEqual(await animation('#quest'), 'none', 'it plays again on the next roll');
});

test('buttons answer to a press', async () => {
  assert.ok(await seconds('#roll', 'transitionDuration') > 0, 'the roll button has a transition');
  assert.ok(await seconds('.chips button', 'transitionDuration') > 0, 'so do the chips');
});

test('the tab panes slide in and a searched spot pulses', async () => {
  await page.click('.tabs button[data-tab="album"]');
  assert.notEqual(await animation('#pane-album'), 'none', 'the pane animates in');
  await page.fill('#q', 'kanjikada');
  assert.notEqual(await animation('#results li'), 'none', 'results come in');
  await page.click('#results li');
  assert.notEqual(await animation('.spotcard.found'), 'none', 'and the card it lands on pulses');
});

test('reduced motion turns the lot off', async () => {
  const quiet = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await quiet.addInitScript(you => localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify(you)), { adults: false, crew: 'friends' });
  const p = await quiet.newPage();
  await p.goto(base + 'mobile.html');
  await p.click('#roll');
  const ms = await p.$eval('#quest', el => parseFloat(getComputedStyle(el).animationDuration) * 1000);
  assert.ok(ms < 1, `the quest card does not animate, got ${ms}ms`);
  const t = await p.$eval('#roll', el => parseFloat(getComputedStyle(el).transitionDuration) * 1000);
  assert.ok(t < 1, `and the buttons do not either, got ${t}ms`);
  await quiet.close();
});
