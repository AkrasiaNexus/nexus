// Romance is a different deck, not a bigger one: a date never gets a four-player team war.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let server, base, browser, page;

// Set the party size and vibe the way the buttons do, then roll.
const plan = (n, vibe) => page.evaluate(([n, vibe]) => { state.n = n; state.vibe = vibe; rollQuest(); }, [n, vibe]);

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
  await context.addInitScript(you => localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify(you)), { adults: true, crew: 'friends' });
  page = await context.newPage();
  await page.goto(base + 'index.html');
});

test.after(async () => {
  await browser?.close();
  await new Promise(r => server.close(r));
});

test('the romance vibe is on the list and finds real places', async () => {
  const [onList, spots] = await page.evaluate(() => [
    [...document.querySelectorAll('#vibes button')].some(b => b.dataset.v === 'romance'),
    SPOTS.filter(s => s.tags.includes('romance')).length,
  ]);
  assert.ok(onList, 'the vibe row offers Romance');
  assert.ok(spots >= 20, `and enough places carry the tag, got ${spots}`);
});

test('a date gets date games and date dares, and nothing from the group deck', async () => {
  await plan(2, 'romance');
  const q = await page.evaluate(() => ({
    main: state.quest.main.date === true,
    filler: state.quest.filler.date === true,
    dares: state.quest.dares,
    deck: DATE_DARES,
    mains: mainsFor(2).every(g => g.date === true),
    fillers: fillersFor(2).every(f => f.date === true),
  }));
  assert.ok(q.main && q.filler, 'both games come from the date deck');
  assert.ok(q.mains && q.fillers, 'and the whole deck it drew from is date games');
  for (const d of q.dares) assert.ok(q.deck.includes(d), `the dare "${d}" comes from the date deck`);
});

test('a group night never gets a date game', async () => {
  await plan(4, 'chill');
  const grouped = await page.evaluate(() => ({
    main: !state.quest.main.date,
    mains: mainsFor(4).every(g => !g.date),
    fillers: fillersFor(4).every(f => !f.date),
    dares: state.quest.dares.every(d => DARES.includes(d)),
  }));
  assert.deepEqual(grouped, { main: true, mains: true, fillers: true, dares: true });
});

test('romance on your own falls back to the normal deck', async () => {
  await plan(1, 'romance');
  const solo = await page.evaluate(() => ({ date: dateMode(), main: !!state.quest.main.date }));
  assert.deepEqual(solo, { date: false, main: false }, 'the 36 questions need someone to ask');
});

test('every game explains itself instead of borrowing another game rules', async () => {
  const rules = await page.evaluate(() => {
    const spot = byId('bateen'), q = { dares: ['one', 'two'] };
    state.n = 4;
    return MAIN.map(g => [g.id, g.name, mainHTML(g, spot, q)]);
  });
  const seen = new Map();
  for (const [id, name, html] of rules) {
    assert.ok(html.includes(name), `${id} is headed with its own name`);
    const body = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    assert.ok(body.length > 60, `${id} says what to do, got "${body}"`);
    assert.ok(!seen.has(body), `${id} has its own rules, not ${seen.get(body)}'s`);
    seen.set(body, id);
  }
  assert.ok(rules.length >= 18, `and all of them are in play, got ${rules.length}`);
});
