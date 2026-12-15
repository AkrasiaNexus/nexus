// The day you are planning for: a real calendar date, not just tonight.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('../tools/build.js');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let server, base, browser, page;

// The next date that falls on a given weekday, in the Gulf, as the input wants it.
const nextDay = (weekday, from = new Date(Date.now() + 240 * 60000)) => {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() + ((weekday - d.getUTCDay() + 7) % 7 || 7));
  return d.toISOString().slice(0, 10);
};
const setDate = async iso => {
  await page.fill('#day', iso);
  await page.dispatchEvent('#day', 'change');
};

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

test('the picker opens on today and will not take a night that has gone', async () => {
  const today = new Date(Date.now() + 240 * 60000).toISOString().slice(0, 10);
  assert.equal(await page.inputValue('#day'), today, 'it starts on today');
  assert.equal(await page.getAttribute('#day', 'min'), today, 'and yesterday is out of reach');
});

test('a Thursday-only spot opens when you plan for a Thursday', async () => {
  const fit = () => page.evaluate(() => spotFit(byId('turf')));
  await setDate(nextDay(1));
  assert.match(await fit(), /Thursdays only/, 'a Monday keeps the race night shut');
  await setDate(nextDay(4));
  assert.doesNotMatch(await fit(), /Thursdays/, `a Thursday opens it, got ${await fit()}`);
});

test('sunset follows the date, and the line above says which day it is', async () => {
  const sun = () => page.evaluate(() => [day.sunset, document.getElementById('sunline').textContent]);
  const [winter, winterLine] = (await setDate('2027-01-10'), await sun());
  const [summer, summerLine] = (await setDate('2027-06-20'), await sun());
  assert.ok(summer - winter > 45, `midsummer sets far later than midwinter, got ${winter} vs ${summer}`);
  assert.match(winterLine, /Sunday/, 'the line names the day you picked');
  assert.match(summerLine, /20 Jun/, 'and the date itself once it is not today');
});

test('the day you picked is still there when you come back', async () => {
  const thursday = nextDay(4);
  await setDate(thursday);
  await page.reload();
  assert.equal(await page.inputValue('#day'), thursday);
});
