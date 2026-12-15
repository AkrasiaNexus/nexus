// The city map used to write names on top of each other. Now a name that will not fit is simply not written.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let server, base, browser, page;

// Record what drawMap writes, by listening in on the canvas rather than changing the app.
const labels = () => page.evaluate(() => {
  const proto = CanvasRenderingContext2D.prototype;
  const real = proto.fillText;
  const out = [];
  proto.fillText = function (text, x, y) {
    out.push({ text, x, y, w: this.measureText(text).width, font: this.font });
    return real.apply(this, arguments);
  };
  try { drawMap(); } finally { proto.fillText = real; }
  const cv = document.getElementById('map');
  return { out, w: cv.clientWidth, h: cv.clientHeight };
});
// The gridline figures are the only mono text on the map; everything else is a place.
const places = l => l.out.filter(t => !/mono|Menlo|Consolas/i.test(t.font) || t.text === 'BUS STN');
const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y - 11 < b.y && b.y - 11 < a.y;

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
  await page.evaluate(() => goTo('heat'));
});

test.after(async () => {
  await browser?.close();
  await new Promise(r => server.close(r));
});

test('no two names land on each other, even with half the city explored', async () => {
  await page.evaluate(() => { state.explored = SPOTS.filter(s => spotRegion(s) === 'ad').slice(0, 26).map(s => s.id); });
  const named = places(await labels());
  assert.ok(named.length > 8, `the map still names plenty of places, got ${named.length}`);
  for (let i = 0; i < named.length; i++) {
    for (let j = i + 1; j < named.length; j++) {
      assert.ok(!hits(named[i], named[j]), `"${named[i].text}" and "${named[j].text}" are written over each other`);
    }
  }
});

test('no name runs off the edge of the map', async () => {
  const l = await labels();
  for (const t of places(l)) {
    assert.ok(t.x >= 0, `"${t.text}" starts off the left edge at ${t.x}`);
    assert.ok(t.x + t.w <= l.w, `"${t.text}" runs ${Math.round(t.x + t.w - l.w)}px off the right edge`);
  }
});

test('the place you are sent to tonight gets its name before anywhere else', async () => {
  await page.evaluate(() => { state.explored = SPOTS.map(s => s.id); state.budget = 60; rollQuest(); });
  const { out } = await labels();
  const tonight = await page.evaluate(() => state.quest.kind === 'quest' ? state.quest.spot.short : null);
  if (tonight) assert.ok(out.some(t => t.text === tonight), `tonight's spot "${tonight}" is named on the map`);
  await page.evaluate(() => { state.explored = []; });
});

test('somewhere off the edge of the window is left off the map', async () => {
  // Al Ain is 150 km inland: on the island map it used to be squashed against the frame.
  const strays = await page.evaluate(() => {
    state.regions = ['ad'];
    const B = REGIONS.ad.map;
    return SPOTS.filter(s => spotRegion(s) === 'alain' && (s.lng > B.e || s.lng < B.w)).length;
  });
  assert.ok(strays > 5, `there are spots outside the island window to leave off, got ${strays}`);
  const { out } = await labels();
  assert.ok(!out.some(t => t.text === 'Al Ain Oasis'), 'an Al Ain spot is not drawn on the island map');
});
