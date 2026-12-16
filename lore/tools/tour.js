// Records the walkthrough by driving the real app, so the video can never show a version of Lore
// that no longer exists. Run it again after a change: node tools/tour.js [--phone] [--voice [name]]
// --voice narrates it with tools/voice.py, and each beat then runs as long as its line takes to say.
// The landing page wants the laptop layout; the app's own first run wants the phone one, because a
// 1280px recording shrunk into a phone-width panel is unreadable.
// Needs ffmpeg on the path; Playwright records webm and the page wants h264.
const { execFileSync } = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { build, DIST } = require('./build.js');
const BEATS = require('./narration.js');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'site', 'img');
const PHONE = process.argv.includes('--phone');
const SIZE = PHONE ? { width: 420, height: 880 } : { width: 1280, height: 800 };
const POSTER_W = PHONE ? 420 : 1152;
const NAME = PHONE ? 'tour-phone' : 'tour';
const VOICED = process.argv.includes('--voice');
// The caption fades in a quarter of a second after the beat starts, so the line lands with it.
const FADE = 250;
const TAIL = 500;

// One wav per line, spoken ahead of the recording so each beat can be held for as long as its line runs.
const speak = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lore-voice-'));
  const lines = path.join(dir, 'lines.json');
  fs.writeFileSync(lines, JSON.stringify(BEATS.map(b => b.line)));
  const voice = process.argv[process.argv.indexOf('--voice') + 1];
  const args = [path.join(__dirname, 'voice.py'), lines, dir];
  if (voice && !voice.startsWith('--')) args.push(voice);
  const out = execFileSync('python3', ['-I', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  return { dir, ...JSON.parse(out) };
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

// A caption bar, a cursor and a highlight ring that only exist in the recording: the app never sees them.
// The captions ride along the top, because every player draws its own controls across the bottom.
const CHROME = `
  const bar = document.createElement('div');
  bar.id = 'tourBar';
  bar.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:9000;padding:${PHONE ? '14px 18px 22px' : '26px 40px 30px'};'
    + 'background:linear-gradient(to bottom,rgba(10,18,32,.97),rgba(10,18,32,.88) 58%,rgba(10,18,32,0));'
    + 'color:#fff;font:600 ${PHONE ? 16 : 27}px/1.3 "Instrument Sans",system-ui,sans-serif;text-align:center;'
    + 'opacity:0;transition:opacity .4s ease;pointer-events:none;text-shadow:0 2px 12px rgba(0,0,0,.5)';
  const dot = document.createElement('div');
  dot.id = 'tourDot';
  dot.style.cssText = 'position:fixed;z-index:9001;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;'
    + 'border:2px solid #F2A41F;background:rgba(242,164,31,.3);pointer-events:none;opacity:0;'
    + 'transition:left .5s cubic-bezier(.4,0,.2,1),top .5s cubic-bezier(.4,0,.2,1),opacity .3s,transform .2s';
  const halo = document.createElement('div');
  halo.id = 'tourHalo';
  // The outer shadow has no blur and a huge spread, so it dims the whole screen except what the ring holds.
  halo.style.cssText = 'position:fixed;z-index:8998;box-sizing:border-box;border:3px solid #F2A41F;border-radius:14px;'
    + 'box-shadow:0 0 0 9999px rgba(10,18,32,.34),0 0 24px rgba(242,164,31,.6);pointer-events:none;opacity:0;'
    + 'transition:left .45s cubic-bezier(.4,0,.2,1),top .45s cubic-bezier(.4,0,.2,1),'
    + 'width .45s cubic-bezier(.4,0,.2,1),height .45s cubic-bezier(.4,0,.2,1),opacity .35s';
  document.body.append(bar, dot, halo);
`;

const run = async () => {
  build();
  const voiced = VOICED ? speak() : null;
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html');
    const file = path.join(DIST, path.normalize(rel));
    if (!file.startsWith(DIST) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const browser = await chromium.launch();
  // Recording starts with the context, so every mark below is an offset into the finished video.
  const started = Date.now();
  const context = await browser.newContext({
    viewport: SIZE,
    deviceScaleFactor: 1,
    recordVideo: { dir: OUT, size: SIZE },
  });
  // Past the first-run questions, so the walkthrough starts where a returning night starts.
  await context.addInitScript(you => localStorage.setItem('lore-abudhabi.you.v1', JSON.stringify(you)), { adults: true, crew: 'friends' });
  const page = await context.newPage();
  await page.goto(base + 'index.html');
  await page.waitForSelector('#quest h2');
  await page.evaluate(CHROME);

  const wait = ms => page.waitForTimeout(ms);
  // Where each beat landed in the finished recording, so the spoken line can be laid on the same mark.
  const marks = [];
  const say = async (n, during) => {
    const beat = BEATS[n];
    const spoken = voiced ? voiced.said[n].seconds * 1000 + TAIL : 0;
    await page.evaluate(t => {
      const bar = document.getElementById('tourBar');
      bar.style.opacity = '0';
      setTimeout(() => { bar.textContent = t; bar.style.opacity = '1'; }, 250);
    }, beat.cap);
    marks[n] = Date.now() - started + FADE;
    const until = Date.now() + Math.max(beat.least, spoken);
    if (during) await during();
    await wait(Math.max(0, until - Date.now()));
  };
  const show = async sel => {
    await page.evaluate(s => (document.querySelector(s) || document.getElementById('quest'))
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' }), sel);
    await wait(700);
  };
  // Scroll to a part of the page and ring it, so a presented video points at whatever it is explaining.
  const focus = async (sel, pad = 10) => {
    await show(sel);
    const box = await page.locator(sel).first().boundingBox();
    if (!box) return;
    await page.evaluate(([x, y, w, h]) => {
      const r = document.getElementById('tourHalo');
      r.style.opacity = '1';
      r.style.left = `${x}px`; r.style.top = `${y}px`; r.style.width = `${w}px`; r.style.height = `${h}px`;
    }, [box.x - pad, box.y - pad, box.width + pad * 2, box.height + pad * 2]);
  };
  const unfocus = () => page.evaluate(() => { document.getElementById('tourHalo').style.opacity = '0'; });
  const point = async sel => {
    const box = await page.locator(sel).first().boundingBox();
    if (!box) return null;
    await page.evaluate(([x, y]) => {
      const d = document.getElementById('tourDot');
      d.style.opacity = '1'; d.style.left = x + 'px'; d.style.top = y + 'px';
    }, [box.x + box.width / 2, box.y + box.height / 2]);
    await wait(650);
    return box;
  };
  const tap = async sel => {
    await point(sel);
    await page.evaluate(() => { const d = document.getElementById('tourDot'); d.style.transform = 'scale(.6)'; });
    await wait(130);
    await page.locator(sel).first().click({ force: true });
    await page.evaluate(() => { const d = document.getElementById('tourDot'); d.style.transform = 'scale(1)'; });
    await wait(500);
  };

  await say(0);
  await say(1, () => tap('#people button[data-n="3"]'));
  // The cursor sets both ends of the night, because a time that changes on screen says it better than a caption.
  await say(2, async () => {
    await tap('#start');
    await tap('#startList li[data-min="990"]');
    await tap('#curfew');
    await tap('#curfewList li[data-min="1380"]');
  });
  await say(3, async () => {
    await page.evaluate(() => { state.budget = 35; renderControls(); rollCurrent(); });
    await point('#budgetOut');
  });
  await say(4, async () => {
    await tap('#vibes button[data-v="food"]');
    await tap('#regions button[data-r="mussafah"]');
  });

  // The roll is the point of the whole video, so the button is on screen before it is pressed.
  await show('#roll');
  await say(5);
  await tap('#roll');
  await wait(600);

  // Then down the quest card, one beat per part, so the place is never hidden by the next scroll.
  await focus('#quest .qhead');
  await say(6);
  await say(7, () => focus('#quest .stats'));
  await say(8, () => focus('#quest .sec:has(.legs)'));
  await say(9, () => focus('#quest .sec:has(.game)'));

  await say(10, async () => {
    await unfocus();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await wait(500);
    await tap('#done');
    await tap('#jump button[data-go="album"]');
    await focus('#albumPanel');
  });

  await say(11, async () => {
    await unfocus();
    await tap('#jump button[data-go="heat"]');
    await focus('#heatPanel');
  });
  await say(12);
  await unfocus();
  await say(13);
  await page.evaluate(() => { document.getElementById('tourBar').style.opacity = '0'; document.getElementById('tourDot').style.opacity = '0'; });
  await wait(900);

  const video = page.video();
  await context.close();
  const raw = await video.path();
  await browser.close();
  server.close();

  const mp4 = path.join(OUT, `${NAME}.mp4`);
  const poster = path.join(OUT, `${NAME}.jpg`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-vf', `scale=${POSTER_W}:-2,fps=24`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
  if (voiced) {
    // Each line is laid on the mark its own beat left, so the voice and the caption arrive together.
    const silent = mp4.replace(/\.mp4$/, '.silent.mp4');
    fs.renameSync(mp4, silent);
    const mix = voiced.said.map((line, n) => `[${n + 1}:a]adelay=${marks[n]}[v${n}]`).join(';');
    const taken = voiced.said.map((line, n) => `[v${n}]`).join('');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, ...voiced.said.flatMap(line => ['-i', line.wav]),
      '-filter_complex', `${mix};${taken}amix=inputs=${voiced.said.length}:normalize=0[a]`,
      '-map', '0:v', '-c:v', 'copy', '-map', '[a]', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', mp4]);
    fs.rmSync(silent, { force: true });
    fs.rmSync(voiced.dir, { recursive: true, force: true });
  }
  // Late enough that the first caption has finished fading in, so the still is not a ghost of it.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '4', '-i', mp4, '-frames:v', '1', '-q:v', '4', poster]);
  fs.rmSync(raw, { force: true });
  return mp4;
};

run().then(dest => console.log(`${dest} (${(fs.statSync(dest).size / 1024 / 1024).toFixed(2)} MB)`), err => { console.error(err); process.exit(1); });
