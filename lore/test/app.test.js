const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const TAGS = new Set(['sunset', 'chaos', 'chill', 'edge', 'food', 'family', 'themepark', 'pricey', 'romance']);

let server, base, browser, page;

// Every page except the first-visit test starts as a returning visitor, so the intro stays out of the way.
const RETURNING = { adults: false, crew: 'friends' };
// Each page is its own screen now, so a test that works the Lore Book has to open it first.
const screen = (pg, id) => pg.evaluate(i => goTo(i), id);
const asReturning = c => c.addInitScript(you => localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify(you)), RETURNING);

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
  const shared = await browser.newContext();
  await asReturning(shared);
  page = await shared.newPage();
  await page.goto(base);
  await page.waitForSelector('#quest h2');
});

test.after(async () => {
  await browser.close();
  server.close();
});

test('every spot has complete, sane data', async () => {
  const { spots, bosses, regions } = await page.evaluate(() => ({ spots: SPOTS, bosses: BOSSES, regions: REGIONS }));
  assert.ok(spots.length >= 10);
  assert.equal(new Set(spots.map(s => s.id)).size, spots.length, 'ids are unique');
  for (const s of spots) {
    const where = `spot ${s.id}`;
    for (const key of ['name', 'short', 'why', 'hunt', 'cover']) assert.ok(typeof s[key] === 'string' && s[key].trim(), `${where}: ${key}`);
    const r = regions[s.region || 'ad'];
    assert.ok(r, `${where}: names a region that exists`);
    const bounds = r.map;
    assert.ok(s.lat >= bounds.s && s.lat <= bounds.n && s.lng >= bounds.w && s.lng <= bounds.e, `${where}: inside the ${r.label} map`);
    assert.ok(s.km >= 0 && s.dur > 0 && s.walk >= 0, `${where}: route numbers`);
    assert.ok(s.entry >= 0 && s.spend >= 0, `${where}: costs`);
    // Reachable by bus, by a cab when no bus goes there, or on foot from the station.
    const onFoot = !s.legs.length && !s.taxi;
    assert.ok(s.legs.length > 0 ? s.km > 0 : s.taxi || (onFoot && s.km === 0 && s.walk > 0), `${where}: a way to get there`);
    for (const leg of s.legs) for (const key of ['line', 'toward', 'from', 'to']) assert.ok(leg[key], `${where}: leg ${key}`);
    assert.ok(s.tags.length && s.tags.every(t => TAGS.has(t)), `${where}: tags`);
    if (s.taxi) assert.ok(s.taxi.min > 0 && s.taxi.km > 0 && s.taxi.from, `${where}: taxi`);
  }
  const ids = new Set(spots.map(s => s.id));
  for (const b of bosses) assert.ok(ids.has(b.a) && ids.has(b.b), `boss ${b.id} uses real spots`);
});

test('every region has a hub inside its own map, spots of its own, and a readable grid', async () => {
  // Arrange: the regions as the app defines them.
  const { regions, counts, grids, maxLines } = await page.evaluate(() => ({
    regions: REGIONS,
    maxLines: GRID_LINES,
    counts: Object.fromEntries(Object.keys(REGIONS).map(r => [r, SPOTS.filter(s => (s.region || 'ad') === r).length])),
    grids: Object.fromEntries(Object.entries(REGIONS).map(([r, v]) =>
      [r, [(v.map.e - v.map.w) / gridStep(v.map.e - v.map.w), (v.map.n - v.map.s) / gridStep(v.map.n - v.map.s)]])),
  }));

  // Assert: you can always start from the hub, there is always somewhere to go, and the grid stays legible.
  for (const [id, r] of Object.entries(regions)) {
    assert.ok(r.lat >= r.map.s && r.lat <= r.map.n && r.lng >= r.map.w && r.lng <= r.map.e, `region ${id}: hub is on its own map`);
    assert.ok(counts[id] >= 3, `region ${id}: has spots of its own`);
    for (const lines of grids[id]) assert.ok(lines <= maxLines, `region ${id}: grid draws at most ${maxLines} lines an axis`);
  }
});

test('bus and taxi fares follow the published Abu Dhabi rules', async () => {
  const r = await page.evaluate(() => [fare(10), fare(0), fare(200), taxiFare(1), taxiFare(9.7)]);
  assert.deepEqual(r.map(x => +x.toFixed(2)), [2.5, 2, 5, 12, 22.65]);
});

test('day-limited spots name their own days', async () => {
  const r = await page.evaluate(() => [spotFit({ ...SPOTS[0], days: [(day.weekday + 1) % 7] }), spotFit({ ...SPOTS[0], days: [(day.weekday + 1) % 7, (day.weekday + 3) % 7] })]);
  assert.match(r[0], /^[A-Z][a-z]+days only$/);
  assert.match(r[1], /^[A-Z][a-z]+days and [A-Z][a-z]+days only$/);
});

test('taxi-only spots split the cab, walk-only spots cost nothing to reach', async () => {
  const r = await page.evaluate(() => {
    const cab = { legs: [], taxi: { km: 9.7, min: 15, from: 'x' }, km: 9.7 };
    const foot = { legs: [], km: 0, walk: 300 };
    const bus = { legs: [{}], km: 10 };
    state.n = 4; const four = tripCost(cab);
    state.n = 5; const five = tripCost(cab);
    return [four, five, tripCost(foot), tripCost(bus), tripMode(cab), tripMode(foot), tripMode(bus)];
  });
  assert.equal(+r[0].toFixed(2), 5.66, 'one cab shared by four');
  assert.equal(+r[1].toFixed(2), 9.06, 'five people need two cabs');
  assert.deepEqual(r.slice(2), [0, 2.5, 'by taxi', 'on foot', 'by bus']);
});

test('picking one region on its own rolls only that region\'s spots', async () => {
  const r = await page.evaluate(() => {
    const out = {};
    for (const id of Object.keys(REGIONS)) {
      state.regions = [id];
      const allowed = SPOTS.filter(allowedToday);
      out[id] = { hub: hub().hub, spots: allowed.length, strays: allowed.filter(s => (s.region || 'ad') !== id).length };
    }
    state.regions = ['ad'];
    return out;
  });
  assert.ok(r.ad.spots > 20 && r.alain.spots >= 5, `both regions have spots: ${JSON.stringify(r)}`);
  for (const [id, v] of Object.entries(r)) assert.equal(v.strays, 0, `${id} rolls only its own spots`);
  assert.notEqual(r.ad.hub, r.alain.hub, 'each region starts at its own bus station');
});

test('a region with no combo of its own says so instead of crashing', async () => {
  const r = await page.evaluate(() => {
    REGIONS.nowhere = { label: 'Nowhere', hub: 'Nowhere Station', lat: 24.4, lng: 54.4, map: { w: 54, e: 55, s: 24, n: 25 }, reach: '' };
    state.regions = ['nowhere'];
    rollBoss();
    const kind = state.quest.kind, why = state.quest.why;
    delete REGIONS.nowhere; state.regions = ['ad']; rollQuest();
    return { kind, why };
  });
  assert.equal(r.kind, 'none');
  assert.match(r.why, /combo/i);
});

test('a theme park day is reachable by bus and still fits the budget slider', async () => {
  const r = await page.evaluate(() => {
    const parks = SPOTS.filter(s => s.tags.includes('themepark'));
    const cap = +document.getElementById('budget').max;
    state.n = 4;
    return parks.map(s => ({ id: s.id, lines: s.legs.map(l => l.line), pricey: s.tags.includes('pricey'),
      each: 2 * tripCost(s) + s.entry + s.spend, cap }));
  });
  assert.ok(r.length >= 3, 'the theme parks are in the list');
  for (const p of r) {
    assert.ok(p.lines.length >= 1, `${p.id}: a real bus, not a taxi`);
    assert.ok(p.each <= p.cap, `${p.id}: AED ${p.each} each has to fit under the slider's ${p.cap}`);
  }
  // The Yas parks are the expensive ones and the only ones that need a second leg.
  const yas = r.filter(p => p.lines[0] === '190');
  assert.ok(yas.length >= 3, 'the Yas parks are reached by the 190');
  for (const p of yas) {
    assert.ok(p.lines.length >= 2, `${p.id}: the free Yas Express leg`);
    assert.ok(p.pricey && p.each > 100, `${p.id}: a big-spend day, tagged as one`);
  }
});

test('sunset times match Abu Dhabi within a few minutes', async () => {
  const [june, nov, dec] = await page.evaluate(() => [
    sunsetMinutes(new Date(Date.UTC(2026, 5, 21))),
    sunsetMinutes(new Date(Date.UTC(2026, 10, 10))),
    sunsetMinutes(new Date(Date.UTC(2026, 11, 21)))
  ]);
  const near = (got, h, m) => Math.abs(got - (h * 60 + m)) <= 5;
  assert.ok(near(june, 19, 12), `June ${june}`);
  assert.ok(near(nov, 17, 35), `Nov ${nov}`);
  assert.ok(near(dec, 17, 36), `Dec ${dec}`);
});

test('sunrise times match Abu Dhabi within a few minutes', async () => {
  const [june, nov, dec] = await page.evaluate(() => [
    sunsetMinutes(new Date(Date.UTC(2026, 5, 21)), 24.45, 54.38, true),
    sunsetMinutes(new Date(Date.UTC(2026, 10, 10)), 24.45, 54.38, true),
    sunsetMinutes(new Date(Date.UTC(2026, 11, 21)), 24.45, 54.38, true)
  ]);
  const near = (got, h, m) => Math.abs(got - (h * 60 + m)) <= 5;
  assert.ok(near(june, 5, 31), `June ${june}`);
  assert.ok(near(nov, 6, 36), `Nov ${nov}`);
  assert.ok(near(dec, 7, 2), `Dec ${dec}`);
});

test('a home time before the out time is refused with a clear reason', async () => {
  const why = await page.evaluate(() => {
    const keep = [state.start, state.curfew];
    state.start = 22 * 60; state.curfew = 7 * 60;
    rollQuest();
    const q = state.quest;
    [state.start, state.curfew] = keep; rollQuest();
    return q.kind === 'none' ? q.why : 'planned anyway';
  });
  assert.match(why, /home time is before your out time/);
});

test('family mode drops 18+ and edgy spots but keeps family-tagged markets', async () => {
  const r = await page.evaluate(() => {
    const keep = state.crew;
    state.crew = 'family';
    const allowed = SPOTS.filter(allowedToday).map(s => s.id);
    state.crew = keep;
    return {
      turf: allowed.includes('turf'),
      ledge: allowed.includes('breakwater'),
      mina: allowed.includes('mina'),
      gold: allowed.includes('gold'),
      park: allowed.includes('khalifa')
    };
  });
  assert.equal(r.turf, false, '18+ race night is out');
  assert.equal(r.ledge, false, 'unfenced rock ledge is out');
  assert.ok(r.mina, 'family-tagged market stays');
  assert.ok(r.gold, 'family-tagged gold centre stays');
  assert.ok(r.park, 'plain chill park stays');
});

test('a private spot never reaches the sync code, a public one does', async () => {
  const r = await page.evaluate(async () => {
    const pub = newId('spot'), prv = newId('spot');
    book = Campfire.addEntry(book, replica, pub, { title: 'Public roof', meta: 'Mina', created: Date.now() });
    book = Campfire.addEntry(book, replica, prv, { title: 'Private stairwell', meta: 'Khalidiya', created: Date.now() });
    privateIds.add(prv);
    const text = JSON.stringify(await Campfire.decode(await Campfire.encode(shareable(book))));
    return { pub: text.includes('Public roof'), priv: text.includes('Private stairwell') };
  });
  assert.ok(r.pub, 'public spot travels');
  assert.equal(r.priv, false, 'private spot is stripped before encoding');
});

test('a public submission is refused when it reads like somebody\'s home', async () => {
  const hit = await page.evaluate(() => [
    RESIDENTIAL.test('We chill at my friends villa on the roof'),
    RESIDENTIAL.test('Round the back of his house'),
    RESIDENTIAL.test('Empty top floor of the car park behind the fish market')
  ]);
  assert.deepEqual(hit, [true, true, false]);
});

test('a quest never sends you home after the last bus of the night', async () => {
  // Arrange: every hour the pickers offer, against every spot that names a last bus, plus one spot
  // stripped of its closing time so only the bus can hold it back.
  const { late, capped, wantCap, combos } = await page.evaluate(() => {
    const keep = [state.regions, state.start, state.curfew];
    const timed = SPOTS.filter(s => s.lastBus);
    const late = [];
    for (const s of timed) {
      state.regions = [s.region || 'ad'];
      for (let start = 5 * 60; start <= 22 * 60; start += 30) {
        for (let curfew = 6 * 60; curfew <= 23 * 60 + 30; curfew += 30) {
          state.start = start; state.curfew = curfew;
          const q = planQuest(s, MAIN[0]);
          const atStop = q.leave + walkMin(s.walk / 1000);
          if (!q.fail && atStop > s.lastBus) late.push(`${s.id} ${hhmm(start)}-${hhmm(curfew)} reaches the stop at ${hhmm(atStop)}`);
        }
      }
    }
    state.regions = [timed[0] && timed[0].region || 'ad'];
    state.start = 16 * 60; state.curfew = 23 * 60;
    const open = planQuest({ ...timed[0], arriveBy: null, maxStay: null }, MAIN[0]);
    [state.regions, state.start, state.curfew] = keep;
    const ids = new Set(timed.map(s => s.id));
    const first = timed[0];
    return { late, capped: open.leave, wantCap: first.lastBus - walkMin(first.walk / 1000),
      combos: BOSSES.filter(b => ids.has(b.a) || ids.has(b.b)).map(b => b.id) };
  });

  // Assert: nothing is ever planned past the bus, the cap is what holds it, and no combo plans these
  // spots behind the planner's back.
  assert.deepEqual(late, [], 'a quest sent you to the stop after the last bus');
  assert.equal(capped, wantCap, 'with no closing time of its own, the last bus minus the walk is the deadline');
  assert.deepEqual(combos, [], 'combos do not cap the last bus, so none may use a spot that has one');
});

test('the planner respects closing times and the curfew', async () => {
  const r = await page.evaluate(() => {
    const mina = byId('mina');
    state.start = 17 * 60; state.curfew = 22 * 60 + 30;
    const early = planQuest(mina, MAIN[0]);
    state.start = 18 * 60 + 30;
    const late = planQuest(mina, MAIN[0]);
    state.start = 21 * 60 + 30; state.curfew = 22 * 60;
    const tooShort = planQuest(byId('raha'), MAIN[0]);
    state.start = 17 * 60; state.curfew = 22 * 60 + 30;
    return { early, late, tooShort };
  });
  assert.equal(r.early.fail, undefined);
  assert.ok(r.early.stay <= 120, 'markets cap the stay at 2 hours');
  assert.match(r.late.fail, /Get there by 18:30/);
  assert.match(r.tooShort.fail, /Under 45 minutes/);
});

test('two phones share a Lore Book by swapping a code', async () => {
  const phoneA = await browser.newContext();
  await asReturning(phoneA);
  const a = await phoneA.newPage();
  await a.goto(base);
  await a.waitForSelector('#done');
  await a.click('#done');
  await screen(a, 'album');
  await a.click('#share summary');
  await a.waitForFunction(() => document.getElementById('myCode').value.startsWith('CF1.'));
  const code = await a.inputValue('#myCode');

  const phoneB = await browser.newContext();
  await asReturning(phoneB);
  const b = await phoneB.newPage();
  await b.goto(base);
  await b.waitForSelector('#quest h2');
  await screen(b, 'album');
  await b.click('#share summary');
  await b.fill('#theirCode', code);
  await b.click('#mergeCode');
  await b.waitForFunction(() => /^Merged/.test(document.getElementById('syncStatus').textContent));
  assert.equal(await b.textContent('#loreCount'), '1 entry');
  assert.match(await b.textContent('#explored'), /^1 of \d+ explored$/);
  assert.match(await b.textContent('#syncStatus'), /1 new entry, 1 new place/);
  assert.equal(await b.textContent('#lore .lt'), await a.textContent('#lore .lt'));

  await b.fill('#theirCode', 'CF1.not-a-real-code.00000000');
  await b.click('#mergeCode');
  await b.waitForFunction(() => /damaged/.test(document.getElementById('syncStatus').textContent));
  assert.equal(await b.textContent('#loreCount'), '1 entry', 'a bad code changes nothing');
  await phoneA.close();
  await phoneB.close();
});

test('a code that would overflow the Lore Book is refused and changes nothing', async () => {
  const context = await browser.newContext();
  await asReturning(context);
  const p = await context.newPage();
  await p.goto(base);
  await p.waitForSelector('#done');
  await p.click('#done');
  const hostile = await p.evaluate(async () => {
    let junk = Campfire.emptyState();
    for (let i = 0; i < 500; i++) junk = Campfire.addEntry(junk, 'zz', `zz-${i}`, { title: 'junk', meta: 'junk', created: i });
    return Campfire.encode(junk);
  });
  const before = await p.evaluate(() => localStorage.getItem('lore-abudhabi.v2'));
  await screen(p, 'album');
  await p.click('#share summary');
  await p.fill('#theirCode', hostile);
  await p.click('#mergeCode');
  await p.waitForFunction(() => /too many entries/.test(document.getElementById('syncStatus').textContent));
  assert.equal(await p.textContent('#loreCount'), '1 entry');
  await p.reload();
  await p.waitForSelector('#quest h2');
  await screen(p, 'album');
  await p.waitForSelector('#lore .lt');
  assert.equal(await p.evaluate(() => localStorage.getItem('lore-abudhabi.v2')), before, 'saved book untouched');
  await context.close();
});

test('a saved Lore Book that cannot be read is never overwritten', async () => {
  const context = await browser.newContext();
  await asReturning(context);
  const corrupt = JSON.stringify({ replica: 'ali', book: { v: 1, clock: -5, entries: {}, explored: [] } });
  await context.addInitScript(raw => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('lore-abudhabi.v2', raw); sessionStorage.setItem('seeded', '1'); } }, corrupt);
  const p = await context.newPage();
  await p.goto(base);
  await p.waitForSelector('#done');
  assert.match(await p.textContent('#syncStatus'), /left untouched/);
  await p.click('#done');
  assert.equal(await p.evaluate(() => localStorage.getItem('lore-abudhabi.v2')), corrupt);
  await context.close();
});

test('an old v1 Lore Book is migrated, notes and map included', async () => {
  const context = await browser.newContext();
  await asReturning(context);
  await context.addInitScript(() => {
    if (!localStorage.getItem('lore-abudhabi.v2')) {
      localStorage.setItem('lore-abudhabi.v1', JSON.stringify({ explored: ['mina'], lore: [{ id: 'x', title: 'The Mina Draft', meta: 'Nov 10 · 4 out · Mina', note: 'Omar bought a cactus' }] }));
    }
  });
  const p = await context.newPage();
  await p.goto(base);
  await p.waitForSelector('#quest h2');
  await screen(p, 'album');
  await p.waitForSelector('#lore .lt');
  assert.equal(await p.textContent('#lore .lt'), 'The Mina Draft');
  assert.equal(await p.inputValue('#lore input'), 'Omar bought a cactus');
  assert.match(await p.textContent('#explored'), /^1 of/);
  await context.close();
});

test('installs as a PWA and still works offline', async () => {
  const context = await browser.newContext();
  await asReturning(context);
  const p = await context.newPage();
  await p.goto(base);
  const manifest = await p.evaluate(async () => {
    const href = document.querySelector('link[rel=manifest]').href;
    return (await fetch(href)).json();
  });
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some(i => i.sizes === '192x192') && manifest.icons.some(i => i.sizes === '512x512'));

  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  assert.ok(await p.evaluate(() => !!navigator.serviceWorker.controller), 'service worker controls the page');

  await context.setOffline(true);
  await p.reload();
  await p.waitForSelector('#quest h2');
  assert.equal(await p.title(), 'Lore Abu Dhabi');
  await context.close();
});

test('first visit plays the walkthrough, asks about age and crew, then never asks again', async () => {
  // Arrange: a brand new visitor, so nothing is saved yet.
  const context = await browser.newContext();
  const p = await context.newPage();
  await p.goto(base);

  // Act: watch the walkthrough, then answer both questions, one tap each.
  await p.waitForSelector('#intro:not([hidden])');
  assert.ok(await p.isVisible('#introTour'), 'the walkthrough opens the first visit');
  await p.click('#introPick button[data-v="go"]');
  assert.equal(await p.isVisible('#introTour'), false, 'it gets out of the way once watched');
  assert.match(await p.textContent('#introQ'), /18/);
  await p.click('#introPick button[data-v="no"]');
  assert.match(await p.textContent('#introQ'), /out with/i);
  await p.click('#introPick button[data-v="family"]');

  // Assert: it closes, the answers stick, and the 18+ box agrees with them.
  await p.waitForSelector('#intro[hidden]', { state: 'attached' });
  assert.deepEqual(await p.evaluate(() => [state.adults, state.crew]), [false, 'family']);
  assert.equal(await p.isChecked('#adults'), false);

  // Assert: a second visit skips it and restores what was answered.
  await p.reload();
  await p.waitForSelector('#quest h2');
  assert.equal(await p.getAttribute('#intro', 'hidden'), '');
  assert.deepEqual(await p.evaluate(() => [state.adults, state.crew]), [false, 'family']);
  await context.close();
});

test('the landing page quotes numbers the app can back up', async () => {
  // Arrange: what the site claims in print, against what the app actually holds.
  const site = fs.readFileSync(path.join(__dirname, '..', 'site', 'index.html'), 'utf8');
  const real = await page.evaluate(() => {
    const count = r => SPOTS.filter(s => (s.region || 'ad') === r).length;
    return { spots: SPOTS.length,
      regions: Object.fromEntries(Object.entries(REGIONS).map(([r, v]) => [v.label, count(r)])),
      lines: new Set(SPOTS.flatMap(s => s.legs.map(l => l.line))).size, combos: BOSSES.length, fillers: FILLERS.length };
  });
  real.tests = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js'))
    .reduce((n, f) => n + (fs.readFileSync(path.join(__dirname, f), 'utf8').match(/^test\(/gm) || []).length, 0);

  // Assert: every figure on the page is the live one, so the pitch cannot drift from the build.
  const claims = [
    [/<b>(\d+)<\/b> spots/, real.spots], [/<b>(\d+)<\/b> bus lines/, real.lines],
    [/<h2>(\d+) places/, real.spots],
    // Every region the app offers has to be on the page, with its own count.
    ...Object.entries(real.regions).map(([label, n]) =>
      [new RegExp(label.replace(/&/g, '&amp;').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' · (\\d+)'), n]),
    [/<h3>(\d+) combos<\/h3>/, real.combos], [/<h3>(\d+) fillers<\/h3>/, real.fillers],
    [/<dd>(\d+) bus lines/, real.lines], [/<dt>(\d+) automated tests<\/dt>/, real.tests],
  ];
  for (const [pattern, actual] of claims) {
    const hit = site.match(pattern);
    assert.ok(hit, `the site no longer states the number this test checks: ${pattern}`);
    assert.equal(+hit[1], actual, `the site says ${hit[1]} where the app has ${actual} (${pattern})`);
  }
});

test('the demo link opens a lived-in app and never writes to this browser', async () => {
  // Arrange: a fresh browser, straight to the demo link.
  const context = await browser.newContext();
  await context.addInitScript(() => {
    localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify({ adults: true, crew: 'friends' }));
    localStorage.setItem('lore-abudhabi.v2', JSON.stringify({ replica: 'realone', book: { v: 1, clock: 1, explored: ['brutal'],
      entries: { 'realone-a': { data: { title: 'A real night of mine', meta: 'private', author: 'realone', created: 1 },
        note: { v: '', t: 1, r: 'realone' }, gone: { v: false, t: 1, r: 'realone' } } } } }));
  });
  const p = await context.newPage();
  await p.goto(base + '#demo');
  await p.waitForSelector('#quest h2');

  // Assert: the viewer's own saved night is nowhere on the pitch screen.
  assert.doesNotMatch(await p.textContent('#lore'), /A real night of mine/);

  // Assert: it opens explored, with a Lore Book, and skips the first-visit questions.
  assert.equal(await p.getAttribute('#intro', 'hidden'), '');
  assert.ok(await p.evaluate(() => state.explored.length) >= 3, 'demo starts with spots already explored');
  assert.ok(await p.evaluate(() => document.querySelectorAll('#lore li').length) >= 2, 'demo starts with a Lore Book');
  assert.match(await p.textContent('#demoNote'), /demo/i);
  assert.equal(await p.inputValue('#budget'), '60', 'the slider agrees with the budget the demo set');

  // Act: do the things that normally save.
  const dump = () => Object.keys(localStorage).sort().map(k => k + '=' + localStorage.getItem(k));
  const before = await p.evaluate(dump);
  await p.click('#roll');
  await p.click('#crew button[data-c="family"]');

  // Assert: the demo left this browser's storage exactly as it found it.
  assert.deepEqual(await p.evaluate(dump), before);
  await context.close();
});

test('an entry keeps twenty photos, shows three, and hides the rest behind a drop-down', async () => {
  // Arrange: a demo book with one entry carrying a full album of twenty photos.
  const context = await browser.newContext();
  const p = await context.newPage();
  await p.goto(base + '#demo');
  await p.waitForSelector('#quest h2');
  await screen(p, 'album');
  const fill = n => p.evaluate(count => {
    const dot = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    const id = state.lore[0].id;
    album = { [id]: Array.from({ length: count }, (_, i) => ({ src: dot, cap: 'shot ' + i })) };
    renderLore();
    return { id, cap: SHOTS_PER_ENTRY, shown: SHOTS_SHOWN };
  }, n);

  // Act: twenty photos on one entry.
  const { id, ...limits } = await fill(20);
  const entry = `#lore > li:has(#note-${id})`;

  // Assert: three on screen, the other seventeen folded away, and no room to add a twenty-first.
  assert.deepEqual(limits, { cap: 20, shown: 3 }, 'twenty per entry, three on screen');
  assert.equal(await p.locator(`${entry} .album img:visible`).count(), 3, 'only the first three are on screen');
  assert.match(await p.textContent(`${entry} details summary`), /17 more photos/);
  assert.equal(await p.locator(`${entry} .addshot`).count(), 0, 'a full entry offers no add button');

  // Act: open the drop-down.
  await p.click(`${entry} details summary`);

  // Assert: every photo is reachable, captions and all.
  assert.equal(await p.locator(`${entry} .album img:visible`).count(), 20, 'all twenty are reachable');
  assert.equal(await p.inputValue(`${entry} details .album .cap`), 'shot 3', 'the fourth photo is the first one folded away');

  // Act: back down to two photos.
  await fill(2);

  // Assert: a short album is a plain row with somewhere to add more.
  assert.equal(await p.locator(`${entry} details`).count(), 0, 'nothing to fold away');
  assert.equal(await p.locator(`${entry} .addshot`).count(), 1, 'room for more');
  await context.close();
});

test('the time pickers drop a short scrollable list, not a full-height one', async () => {
  // Arrange: the app as it opens, with the out-time picker shut.
  const before = await page.evaluate(() => state.start);
  assert.equal(await page.locator('#startList').count(), 1, 'the picker has a list of its own');
  assert.ok(await page.locator('#startList').isHidden(), 'it starts shut');

  // Act: open it.
  await page.click('#start');

  // Assert: a short box you scroll, holding every half hour from 05:00 to 22:00.
  const box = await page.evaluate(() => {
    const el = document.getElementById('startList');
    return { h: el.clientHeight, scroll: el.scrollHeight, n: el.children.length, top: el.scrollTop };
  });
  assert.ok(box.h > 0 && box.h <= 240, `the list is ${box.h}px tall, which has to stay under 240`);
  assert.ok(box.scroll > box.h, 'there is more in it than fits, so it scrolls');
  assert.equal(box.n, 35, 'every half hour from 05:00 to 22:00');
  assert.ok(box.top > 0, 'it opens scrolled to the time already chosen');

  // Act: pick 18:00.
  await page.click('#startList [data-min="1080"]');

  // Assert: the choice lands in the app and the list shuts.
  assert.equal(await page.evaluate(() => state.start), 18 * 60);
  assert.equal(await page.textContent('#start'), '18:00');
  assert.ok(await page.locator('#startList').isHidden(), 'picking shuts it');

  // Act: open it again and press Escape.
  await page.click('#start');
  await page.keyboard.press('Escape');

  // Assert: Escape shuts it and changes nothing.
  assert.ok(await page.locator('#startList').isHidden(), 'Escape shuts it');
  assert.equal(await page.evaluate(() => state.start), 18 * 60);
  await page.evaluate(m => { state.start = m; renderControls(); }, before);
});

test('everywhere off the island rolls as its own region, not inside Abu Dhabi City', async () => {
  // Arrange: the districts and what belongs to each, as the picker should offer them.
  const TOWNS = {
    mussafah: ['shabiya', 'paknemat', 'surour', 'mazyad', 'makani', 'kanjikada', 'layali', 'royalgujrat',
      'payyannur', 'panoor', 'hamro', 'teacave', 'crane', 'sugarsalt', 'capitalmall'],
    khalifa: ['khalifasouq', 'kcpark', 'airportpark', 'masdar', 'raha', 'shahama', 'bahiapark'],
    baniyas: ['baniyas', 'bawabat', 'shamkha', 'royalcity', 'shamkhapark'],
    yas: ['ferrari', 'trainyas', 'yasbay', 'wbworld', 'waterworld'],
    saadiyat: ['saadiyat', 'mamsha', 'nyuad', 'jubail'],
    maqta: ['mosque', 'maqta', 'qana', 'aquarium', 'adrenark'],
    hudayriyat: ['hud', 'circuitx', 'marsana'],
  };
  const { regions, where, cityEast } = await page.evaluate(() => ({
    regions: Object.fromEntries(Object.entries(REGIONS).map(([r, v]) => [r, v.label])),
    where: Object.fromEntries(SPOTS.map(s => [s.id, s.region || 'ad'])),
    cityEast: Math.max(...SPOTS.filter(s => (s.region || 'ad') === 'ad').map(s => s.lng)),
  }));

  // Assert: each town is a region of its own, holding its own spots.
  for (const [region, ids] of Object.entries(TOWNS)) {
    assert.ok(regions[region], `${region} is a region you can pick`);
    for (const id of ids) assert.equal(where[id], region, `${id} rolls in ${region}`);
  }

  // Assert: the city region stops at the island and the bridges off it.
  assert.ok(cityEast <= 54.48, `Abu Dhabi City still reaches east to ${cityEast}`);

  // Act: pick one of them.
  const rolled = await page.evaluate(async () => {
    pickRegion('mussafah', true);
    return { hub: hub().label, ids: SPOTS.filter(allowedToday).map(s => s.id) };
  });

  // Assert: rolling there only offers that town.
  assert.deepEqual(rolled.ids.sort(), TOWNS.mussafah.slice().sort());
  assert.equal(rolled.hub, regions.mussafah);
  await page.evaluate(() => pickRegion('ad', true));
});

test('the two buttons say what they actually do', async () => {
  // Arrange: "Roll a quest" and "Run a Combo" mean nothing to someone who just opened the app.
  const said = await page.evaluate(() => [...document.querySelectorAll('.actions .btn')].map(b => ({
    button: b.textContent.trim(),
    under: b.parentElement.querySelector('.what')?.textContent.trim() || '',
  })));

  // Assert: each one carries its own plain line underneath.
  assert.equal(said.length, 2);
  for (const { button, under } of said) {
    assert.ok(under.length > 25, `"${button}" has a line explaining it, got "${under}"`);
    assert.ok(/^[A-Z]/.test(under) && under.endsWith('.'), `"${under}" reads as a sentence`);
  }
  assert.notEqual(said[0].under, said[1].under, 'and they do not say the same thing');
});

test('the landing page carries a walkthrough that will actually play', async () => {
  // Arrange: the page as it ships, in a browser.
  const site = await browser.newContext();
  const p = await site.newPage();
  await p.goto(base + 'site/index.html');

  // Assert: a real video element, a poster so it is not a black box, and both files served.
  const v = await p.evaluate(() => {
    const el = document.querySelector('.tour video');
    return el && { src: el.querySelector('source')?.getAttribute('src'), poster: el.getAttribute('poster'),
      controls: el.hasAttribute('controls'), autoplay: el.hasAttribute('autoplay'), label: el.getAttribute('aria-label') || '' };
  });
  assert.ok(v, 'the walkthrough is on the page');
  assert.ok(v.controls && !v.autoplay, 'it waits to be played rather than starting on its own');
  assert.ok(v.label.length > 40, 'and it says what is in it, for anyone who cannot watch it');
  for (const file of [v.src, v.poster]) {
    const res = await p.request.get(new URL(file, base + 'site/').href);
    assert.equal(res.status(), 200, `${file} is served`);
    assert.ok((await res.body()).length > 10000, `${file} is a real file, not an empty placeholder`);
  }
  await site.close();
});

test('the walkthrough replays from Settings without re-asking or rerolling', async () => {
  // Arrange: a returning visitor with a quest already on screen.
  const context = await browser.newContext();
  await asReturning(context);
  const p = await context.newPage();
  await p.goto(base);
  await p.waitForSelector('#quest h2');
  const quest = await p.textContent('#quest h2');

  // Act: replay it from Settings and close it again.
  await screen(p, 'set');
  await p.click('#replayTour');
  await p.waitForSelector('#introTour:not([hidden])');
  await p.click('#introPick button[data-v="go"]');

  // Assert: it closed on the walkthrough rather than walking into the age question again.
  assert.equal(await p.getAttribute('#intro', 'hidden'), '');

  // Assert: back where you were, same quest, nothing asked twice.
  await p.waitForSelector('#intro[hidden]', { state: 'attached' });
  assert.equal(await p.textContent('#quest h2'), quest, 'the night you were on survives a replay');
  assert.deepEqual(await p.evaluate(() => [state.adults, state.crew]), [false, 'friends']);
  await context.close();
});

test('a first visit that cannot load the walkthrough goes straight to the questions', async () => {
  // Arrange: a brand new visitor on a connection that never delivers the video.
  const context = await browser.newContext();
  const p = await context.newPage();
  await p.route('**/tour*.mp4', route => route.abort());
  await p.goto(base);

  // Assert: the step drops itself rather than showing a dead player.
  await p.waitForSelector('#intro:not([hidden])');
  await p.waitForFunction(() => /18/.test(document.getElementById('introQ').textContent));
  assert.equal(await p.isVisible('#introTour'), false);
  await context.close();
});

test('each first-visit question animates itself in, one piece at a time', async () => {
  // Arrange: a brand new visitor, past the walkthrough and on the first question.
  const context = await browser.newContext();
  const p = await context.newPage();
  await p.goto(base);
  await p.waitForSelector('#intro:not([hidden])');
  await p.click('#introPick button[data-v="go"]');

  // Act: read what the age question and its two answers are actually playing.
  const moving = () => p.evaluate(() => {
    const of = el => [getComputedStyle(el).animationName, getComputedStyle(el).animationDelay];
    return { q: of(document.getElementById('introQ')),
      opts: [...document.querySelectorAll('#introPick button')].map(of) };
  });
  const age = await moving();

  // Assert: the question moves, and the answers follow it rather than landing with it.
  assert.equal(age.q[0], 'lore-in');
  assert.equal(age.opts.length, 2);
  assert.ok(age.opts.every(([name]) => name === 'lore-in'), 'both answers animate');
  assert.notEqual(age.opts[0][1], age.opts[1][1], 'the second answer is staggered behind the first');

  // Assert: the crew question restarts it rather than appearing with no motion.
  await p.click('#introPick button[data-v="no"]');
  assert.match(await p.textContent('#introQ'), /out with/i);
  const crew = await moving();
  assert.equal(crew.q[0], 'lore-in');
  assert.ok(await p.evaluate(() => document.getElementById('introQ').getAnimations().length > 0),
    'the question plays again on the next step');
  await context.close();
});

test('the narration script and the recorder stay in step', async () => {
  // Arrange: the beats, and the recorder that is supposed to play every one of them.
  const beats = require('../tools/narration.js');
  const tour = fs.readFileSync(path.join(__dirname, '..', 'tools', 'tour.js'), 'utf8');

  // Assert: every beat has a caption to show and a line to read.
  assert.ok(beats.length >= 10);
  for (const [n, b] of beats.entries()) {
    assert.ok(b.cap.trim() && b.line.trim(), `beat ${n} has both a caption and a line`);
    assert.ok(b.least > 0, `beat ${n} has a floor on how long it runs`);
  }

  // Assert: the recording plays them all, in order, so a new line cannot be written and never spoken.
  const played = [...tour.matchAll(/await say\((\d+)[,)]/g)].map(m => Number(m[1]));
  assert.deepEqual(played, beats.map((b, n) => n), 'every beat is played once, in order');
});

test('both walkthrough videos ship with a voice on them', async () => {
  // Arrange: a silent recording would leave a presented video with nothing to say.
  for (const name of ['tour.mp4', 'tour-phone.mp4']) {
    const file = fs.readFileSync(path.join(__dirname, '..', 'site', 'img', name));

    // Assert: an AAC track is declared in the header the player reads first.
    assert.ok(file.includes('mp4a'), `${name} carries an audio track`);
  }
});

test('a #tour link opens the walkthrough on a phone that has already been set up', async () => {
  // Arrange: a returning visitor, who would normally never see the walkthrough again.
  const context = await browser.newContext();
  await asReturning(context);
  const p = await context.newPage();
  await p.goto(base + '#tour');
  await p.waitForSelector('#quest h2');

  // Assert: the link opens it, and closing it hands the app back with their answers intact.
  await p.waitForSelector('#introTour:not([hidden])');
  await p.click('#introPick button[data-v="go"]');
  await p.waitForSelector('#intro[hidden]', { state: 'attached' });
  assert.deepEqual(await p.evaluate(() => [state.adults, state.crew]), [false, 'friends']);
  await context.close();
});

test('the walkthrough answers a ?tour link and a hash that arrives late', async () => {
  // Arrange: a returning visitor, opened the way an embedding viewer might open it.
  const context = await browser.newContext();
  await asReturning(context);
  const p = await context.newPage();
  await p.goto(base + '?tour');
  await p.waitForSelector('#quest h2');

  // Assert: a query string works where a fragment may not survive the trip.
  await p.waitForSelector('#introTour:not([hidden])');
  await p.click('#introPick button[data-v="go"]');
  await p.waitForSelector('#intro[hidden]', { state: 'attached' });

  // Act: a viewer that sets the link only once the page is running.
  await p.evaluate(() => { location.hash = '#tour'; });

  // Assert: it opens then too, rather than only at the moment the page loads.
  await p.waitForSelector('#introTour:not([hidden])');
  await context.close();
});
