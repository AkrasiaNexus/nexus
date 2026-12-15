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

test('the laptop opens on the quest and nothing else', async () => {
  const open = await page.$$eval('.pane:not([hidden])', els => els.map(e => e.id));
  assert.deepEqual(open, ['pane-quest'], 'one screen is up, and it is the quest');
  const tracks = await page.evaluate(() => getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length);
  assert.equal(tracks, 2, 'laid out in two columns, not the phone single file');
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
  await page.click('#jump button[data-go="quest"]');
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
  await page.click('#jump button[data-go="quest"]');
});

test('every page in the jump bar is a place the laptop can actually go', async () => {
  const gone = await page.evaluate(() => [...document.querySelectorAll('#jump button')]
    .map(b => [b.dataset.go, !!document.getElementById(SECTIONS[b.dataset.go]?.slice(1))]));
  for (const [id, found] of gone) assert.ok(found, `${id} has a section to jump to`);
  assert.ok(gone.length >= 5, `and the bar lists them all, got ${gone.length}`);
});

test('each page is a screen of its own, with one on screen at a time', async () => {
  const open = () => page.$$eval('.pane:not([hidden])', els => els.map(e => e.id));
  assert.deepEqual(await open(), ['pane-quest'], 'one screen is up, and it is the one you asked for');
  await page.click('#jump button[data-go="heat"]');
  assert.deepEqual(await open(), ['pane-heat'], 'and the map takes over the screen');
  await page.click('#jump button[data-go="quest"]');
});

test('the button for the screen you are on is the one marked', async () => {
  await page.click('#jump button[data-go="album"]');
  const on = await page.$$eval('#jump button[aria-current="page"]', els => els.map(e => e.dataset.go));
  assert.deepEqual(on, ['album'], 'exactly one button says you are here');
  await page.click('#jump button[data-go="quest"]');
});

test('the quest screen puts the builder and the card beside each other', async () => {
  const side = await page.evaluate(() => {
    const cols = [...document.querySelectorAll('#pane-quest .col')].filter(c => c.children.length);
    return { cols: cols.length, quest: !!document.querySelector('#pane-quest #quest'), tops: cols.map(c => Math.round(c.getBoundingClientRect().top)) };
  });
  assert.equal(side.cols, 2, 'two columns of content');
  assert.ok(side.quest, 'the quest card is one of them');
  assert.equal(new Set(side.tops).size, 1, 'and they start on the same line rather than stacked');
});

test('the map screen gets the whole width instead of a third of it', async () => {
  const narrow = await page.$eval('#map', el => el.getBoundingClientRect().width);
  await page.click('#jump button[data-go="heat"]');
  await page.waitForTimeout(250);
  const wide = await page.$eval('#map', el => el.getBoundingClientRect().width);
  assert.ok(wide > narrow * 1.5, `the map grows on its own screen, ${Math.round(narrow)}px to ${Math.round(wide)}px`);
  await page.click('#jump button[data-go="quest"]');
});

test('the laptop navigation is a rail down the side, not a bar you scroll past', async () => {
  const rail = await page.evaluate(() => {
    const n = document.getElementById('nav').getBoundingClientRect();
    return { left: Math.round(n.left), tall: n.height > innerHeight * 0.8, narrow: n.width < 300 };
  });
  assert.deepEqual(rail, { left: 0, tall: true, narrow: true }, 'it runs the full height down the left');
});

test('a screen opens at its top, not where the last one was scrolled to', async () => {
  await page.click('#jump button[data-go="spots"]');
  await page.evaluate(() => window.scrollTo(0, 2500));
  await page.click('#jump button[data-go="set"]');
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => Math.round(window.scrollY)), 0, 'the new screen starts at the top');
  await page.click('#jump button[data-go="quest"]');
});

test('nothing on the page hides behind the rail', async () => {
  const fit = await page.evaluate(() => {
    const nav = document.getElementById('nav').getBoundingClientRect();
    const wrap = document.querySelector('.wrap').getBoundingClientRect();
    const sun = document.getElementById('sunline').getBoundingClientRect();
    return { navRight: Math.round(nav.right), wrapLeft: Math.round(wrap.left), sunLeft: Math.round(sun.left) };
  });
  assert.ok(fit.wrapLeft >= fit.navRight, `the page starts after the rail ends, got ${fit.wrapLeft} against ${fit.navRight}`);
  assert.ok(fit.sunLeft >= fit.navRight, `and so does the line under the masthead, got ${fit.sunLeft}`);
});
