// Settings: the look picker and the basics that sit with it.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const LOOKS = ['card', 'map', 'pixel', 'scrap', 'scratch', 'vend', 'comic', 'riso', 'quest'];
const CUT = ['tape', 'sticker', 'plate'];

let server, base, browser, context, page;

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

// On a phone the panel lives behind the Settings tab, so every test opens it first.
const openSettings = () => page.click('.tabs button[data-tab="set"]');

test.after(async () => {
  await browser?.close();
  await new Promise(r => server.close(r));
});

test('the look list offers the nine that survived and none of the three that got cut', async () => {
  await openSettings();
  const offered = await page.$$eval('#looks button', bs => bs.map(b => b.dataset.look));
  assert.deepEqual(offered, ['', ...LOOKS], 'Lore first, then the nine looks');
  for (const dead of CUT) assert.ok(!offered.includes(dead), `${dead} was cut`);
});

test('every look on the list has styling behind it', async () => {
  const css = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  for (const look of LOOKS) assert.match(css, new RegExp(`\\[data-look="${look}"\\]`), `${look} has a block`);
  for (const dead of CUT) assert.ok(!css.includes(`[data-look="${dead}"]`), `${dead} has no block`);
});

test('picking a look repaints the app and survives a reload', async () => {
  await openSettings();
  const before = await page.$eval('body', b => getComputedStyle(b).backgroundColor);
  await page.click('#looks button[data-look="quest"]');
  const after = await page.$eval('body', b => getComputedStyle(b).backgroundColor);
  assert.notEqual(after, before, 'the page colour changed');
  assert.equal(await page.getAttribute('html', 'data-look'), 'quest');
  await page.reload();
  assert.equal(await page.getAttribute('html', 'data-look'), 'quest', 'still set after a reload');
  await openSettings();
  await page.click('#looks button[data-look=""]');
  assert.equal(await page.getAttribute('html', 'data-look'), '', 'back to Lore');
});

test('text size scales the whole app', async () => {
  await openSettings();
  const zoom = () => page.$eval('body', b => parseFloat(getComputedStyle(b).zoom) || 1);
  assert.equal(await zoom(), 1, 'normal is life size');
  await page.click('#textsize button[data-size="xl"]');
  assert.ok(await zoom() > 1.2, 'largest scales the whole page up');
  await page.click('#textsize button[data-size="s"]');
  assert.ok(await zoom() < 1, 'and small scales it down');
  await page.click('#textsize button[data-size=""]');
});

test('appearance can be pinned against what the phone wants', async () => {
  await openSettings();
  await page.click('#appearance button[data-theme="dark"]');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
  await page.click('#appearance button[data-theme="light"]');
  assert.equal(await page.getAttribute('html', 'data-theme'), 'light');
  await page.click('#appearance button[data-theme=""]');
  assert.equal(await page.getAttribute('html', 'data-theme'), null, 'auto leaves it to the phone');
});

test('spot names can carry their Arabic', async () => {
  // The cards are on the Spots screen, so each change is checked back over there.
  const spots = () => page.click('.tabs button[data-tab="spots"]');
  const showing = async () => { await spots(); return page.$$eval('#spotgrid .ar', els => els.filter(e => e.offsetParent !== null).length); };
  assert.ok(await showing() > 20, 'both is the default, so the Arabic is already there');
  await openSettings();
  await page.click('#langpick button[data-lang="en"]');
  assert.equal(await showing(), 0, 'English only hides them');
  await openSettings();
  await page.click('#langpick button[data-lang="both"]');
  assert.ok(await showing() > 20, 'and they come back');
});

test('the name you give yourself is kept', async () => {
  await openSettings();
  await page.fill('#yourName', 'Vish');
  await page.dispatchEvent('#yourName', 'change');
  await page.reload();
  await openSettings();
  assert.equal(await page.inputValue('#yourName'), 'Vish');
});

test('forgetting everything takes two taps and then clears the phone', async () => {
  await openSettings();
  const keys = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('lore-abudhabi.')).length);
  assert.ok(await keys() > 0, 'there is something to forget');
  await page.click('#forget');
  await page.click('#forgetYes');
  assert.equal(await keys(), 0, 'nothing of ours is left');
});

test('settings is a tab of its own and the search bar finds the looks', async () => {
  await page.goto(base + 'mobile.html');
  const tabs = await page.$$eval('.tabs button', bs => bs.map(b => b.dataset.tab));
  assert.deepEqual(tabs, ['quest', 'spots', 'album', 'heat', 'uae', 'set']);
  await page.fill('#q', 'comic');
  const hit = await page.$$eval('#results li', ls => ls.map(l => l.textContent));
  assert.ok(hit.some(t => /Comic/i.test(t)), `search finds the look, got ${JSON.stringify(hit)}`);
  await page.click('#results li');
  assert.equal(await page.getAttribute('html', 'data-look'), 'comic', 'and picking it from search applies it');
});

test('the name you set signs the quests you log', async () => {
  await page.goto(base + 'mobile.html');
  await openSettings();
  await page.fill('#yourName', 'Vish');
  await page.dispatchEvent('#yourName', 'change');
  await page.click('.tabs button[data-tab="quest"]');
  await page.click('#done');
  await page.click('.tabs button[data-tab="album"]');
  const meta = await page.$eval('#lore li .meta, #lore li', el => el.textContent);
  assert.match(meta, /· Vish/, `the entry carries the name, got ${meta}`);
});
