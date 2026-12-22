/**
 * Photographs the finished atlas with its interface:
 *   npm run ui -- karte                          overview              -> tools/out/ui-karte.png
 *   npm run ui -- karte --hover=skyrim --beispiel  pointer over Skyrim, made up play times
 *   npm run ui -- skyrim --beispiel              a world, everything in its place
 *   npm run ui -- skyrim --ankunft               the moment of arrival
 *   npm run ui -- skyrim/0 --mood=1              first place, second mood
 *   npm run ui -- register | auswertung | kompass | steam
 * Options: --w --h --out --view=dist:900,x:0,z:0,pitch:60 --only=skyrim,hzd (fewer worlds, faster) --voll (whole page height of
 * a scrolling panel) --touch --tu="JavaScript, runs before the picture" --warte=300
 * Uses the dev server of tools/shot.mjs.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

let chromium;
try {
  ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'));
} catch {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
}
const root = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; }));
const what = args.find((a) => !a.startsWith('--')) ?? 'karte';
const port = Number(opt.port ?? 5199);
const url = `http://127.0.0.1:${port}`;

const alive = async () => { try { return (await fetch(`${url}/lab.html`)).ok; } catch { return false; } };
if (!(await alive())) {
  spawn('npx', ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: root, detached: true, stdio: 'ignore', env: { ...process.env, ATLAS_SHOT: '1' } }).unref();
  for (let i = 0; i < 60 && !(await alive()); i++) await new Promise((r) => setTimeout(r, 500));
}

const lock = '/tmp/game-atlas-shot.lock';
for (let i = 0; ; i++) {
  try { mkdirSync(lock); break; } catch {
    try { if (Date.now() - statSync(lock).mtimeMs > 150000) rmSync(lock, { recursive: true, force: true }); } catch { /* gone */ }
    if (i > 1500) throw new Error('Kamera seit Minuten belegt');
    await new Promise((r) => setTimeout(r, 400));
  }
}
const unlock = () => existsSync(lock) && rmSync(lock, { recursive: true, force: true });
process.on('exit', unlock);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { unlock(); process.exit(1); });

const view = opt.view ? Object.fromEntries(String(opt.view).split(',').map((p) => { const [k, v] = p.split(':'); return [k, Number(v)]; })) : null;
const areas = { karte: 'map', register: 'index', auswertung: 'report', kompass: 'compass', steam: 'steam' };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: Number(opt.w ?? 1440), height: Number(opt.h ?? 900) }, hasTouch: !!opt.touch, isMobile: !!opt.touch });
  const errors = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall|api\/status/.test(m.text())) errors.push(m.text().slice(0, 500)); });
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 700)));
  const t0 = Date.now();
  await page.goto(`${url}/?still=1${opt.only ? `&only=${opt.only}` : ''}${opt.q ? `&q=${opt.q}` : ''}`);
  try {
    await page.waitForFunction('window.ready === true && !document.getElementById("boot")', null, { timeout: 55000 });
  } catch {
    throw new Error(`Seite wurde nicht fertig.\n${[...new Set(errors)].join('\n')}`);
  }
  await page.evaluate(async ({ what, area, o, view }) => {
    const s = window.atlasState;
    if (o.beispiel) s.example();
    const [id, place] = what.split('/');
    if (area) {
      await s.engine.pose({ view: view ?? { x: -10, z: -40, dist: Math.min(1050, s.engine.farthest()), yaw: 0, pitch: 64 } });
      if (area !== 'map') s.go(area);
      if (o.hover) s.point(o.hover, false);
    } else {
      s.open(id, place === undefined ? null : Number(place));
      if (!o.ankunft) s.settle(0);
      if (o.mood) s.mood = Number(o.mood);
      await new Promise((r) => setTimeout(r, 60));
      await s.engine.pose({ world: id, place: place === undefined ? undefined : Number(place), mood: Number(o.mood ?? 0), ...(view && { view }) });
    }
  }, { what, area: areas[what], o: opt, view });
  if (opt.tu) await page.evaluate((js) => (0, eval)(`(async()=>{${js}})()`), String(opt.tu));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(Number(opt.warte ?? 700));
  await page.evaluate(() => { window.atlasState.engine.step(0); window.atlasState.engine.draw(); });
  mkdirSync(join(root, 'tools/out'), { recursive: true });
  const out = join(root, 'tools/out', `${opt.out ?? `ui-${what.replace('/', '-')}`}.png`);
  if (opt.voll) {
    // let the scrolling panel grow to its full height
    const h = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#ui *')].map((e) => (/(auto|scroll)/.test(getComputedStyle(e).overflowY) ? e.scrollHeight : 0)), innerHeight));
    await page.setViewportSize({ width: Number(opt.w ?? 1440), height: Math.min(9000, h) });
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: out });
  console.log(`${out}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  if (errors.length) console.log(`MELDUNGEN:\n${[...new Set(errors)].join('\n').slice(0, 3000)}`);
} finally {
  await browser.close();
  unlock();
}
