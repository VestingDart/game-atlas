/**
 * Photographs a world without the interface:
 *   npm run shot -- tsushima                      opening view -> tools/out/shot-tsushima.png
 *   npm run shot -- tsushima --mood=1 --place=3   second mood, close-up of the fourth place
 *   npm run shot -- tsushima --view=dist:60,yaw:20,pitch:25,x:-5,z:12
 *   npm run shot -- tsushima --sheet              opening, back, top and a close-up on one contact sheet
 *   npm run shot -- tsushima --orte               all places, second mood and back view on one numbered sheet
 *   npm run shot -- map --view=dist:700           overview map with all worlds
 *   npm run shot -- tsushima --far                how the world looks on the overview map
 * Uses its own dev server on port 5199 and starts it when needed.
 */
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, rmSync, statSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const require = createRequire('/opt/node22/lib/node_modules/');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
}
const root = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; }));
const id = args.find((a) => !a.startsWith('--')) ?? 'map';
const port = Number(opt.port ?? 5199);
const url = `http://127.0.0.1:${port}`;
const W = Number(opt.w ?? 1200);
const H = Number(opt.h ?? 750);

const alive = async () => { try { return (await fetch(`${url}/lab.html`)).ok; } catch { return false; } };
if (!(await alive())) {
  spawn('npx', ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: root, detached: true, stdio: 'ignore', env: { ...process.env, ATLAS_SHOT: '1' } }).unref();
  for (let i = 0; i < 60 && !(await alive()); i++) await new Promise((r) => setTimeout(r, 500));
}

// The software renderer uses all cores: one picture at a time across all callers.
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

const parseView = (s) => (s && s !== true ? Object.fromEntries(s.split(',').map((p) => { const [k, v] = p.split(':'); return [k, Number(v)]; })) : undefined);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall due to ReadPixels')) errors.push(m.text().slice(0, 700)); });
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 700)));
  const isMap = id === 'map';
  const built = () => readdirSync(join(root, 'src/worlds'), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(root, 'src/worlds', d.name, 'scene.ts')) && existsSync(join(root, 'public/worlds', d.name, 'main.far.bin'))).map((d) => d.name);
  const only = `&only=${opt.only ?? (isMap ? built().join(',') : id)}`;
  const t0 = Date.now();
  await page.goto(`${url}/lab.html?q=${opt.q ?? 'high'}${only}${opt.surround ? `&surround=${opt.surround}` : ''}`);
  try {
    await page.waitForFunction('window.ready === true', null, { timeout: isMap ? 60000 : 25000 });
  } catch {
    throw new Error(`Seite wurde nicht fertig.\n${[...new Set(errors)].join('\n')}`);
  }
  const list = [];
  const base = { world: isMap || opt.far ? undefined : id, mood: opt.mood !== undefined ? Number(opt.mood) : undefined, place: opt.place !== undefined ? Number(opt.place) : undefined, view: parseView(opt.view), time: opt.time ? Number(opt.time) : undefined };
  if (opt.ink) base.known = {};
  // --hours=skyrim:127,witcher3:88 shows the chart with somebody's play time
  if (opt.hours) {
    base.hours = Object.fromEntries(String(opt.hours).split(',').map((p) => [p.split(':')[0], Number(p.split(':')[1])]));
    base.known = Object.fromEntries(Object.entries(base.hours).map(([k, v]) => [k, v > 0 ? Math.min(1, 0.35 + v / 40) : 0]));
  }
  const spot = opt.far ? await page.evaluate(async (w) => (await import('/src/worlds/layout.ts')).SPOTS[w], id) : undefined;
  if (isMap || opt.far) base.view = { dist: opt.far ? 190 : 620, yaw: 0, pitch: opt.far ? 40 : 58, ...(spot && { x: spot.x, z: spot.z }), ...base.view };
  if (opt.sheet) {
    list.push(base, { ...base, view: { ...base.view, yaw: 150 } }, { ...base, view: { dist: 175, pitch: 80, yaw: 0, x: 0, z: 0 } }, { ...base, place: Number(opt.place ?? 0) });
  } else if (opt.orte) {
    const { default: meta } = await import(join(root, 'src/worlds', id, 'meta.ts'));
    const which = opt.orte === true ? meta.places.map((_, i) => i) : String(opt.orte).split(',').map(Number);
    for (const i of which) list.push({ ...base, place: i });
    if (opt.orte === true) list.push({ ...base, mood: 1 }, { ...base, view: { ...base.view, yaw: 160 } });
  } else list.push(base);
  const shots = [];
  for (const p of list) {
    await page.evaluate((o) => window.atlas.pose(o), p);
    shots.push(await page.screenshot({ type: 'png' }));
  }
  await mkdir(join(root, 'tools/out'), { recursive: true });
  const out = join(root, 'tools/out', opt.out ? `${opt.out}.png` : `shot-${id}${opt.mood !== undefined ? `-m${opt.mood}` : ''}${opt.place !== undefined && !opt.sheet ? `-p${opt.place}` : ''}${opt.far ? '-far' : ''}${opt.sheet ? '-sheet' : ''}${opt.orte ? '-orte' : ''}.png`);
  if (opt.orte) {
    const cols = Math.min(4, shots.length);
    const w = 480;
    const h = Math.round((w * H) / W);
    const small = await Promise.all(shots.map((s, i) => sharp(s).resize(w, h).composite([{ input: Buffer.from(`<svg width="70" height="34"><rect width="70" height="34" fill="#000"/><text x="8" y="25" font-size="24" fill="#fff" font-family="sans-serif">${list[i].place ?? (list[i].mood ? 'm1' : 'hin')}</text></svg>`), left: 0, top: 0 }]).toBuffer()));
    const file = out.replace(/\.png$/, '.jpg');
    await sharp({ create: { width: cols * (w + 4), height: Math.ceil(small.length / cols) * (h + 4), channels: 3, background: '#000' } }).composite(small.map((input, i) => ({ input, left: (i % cols) * (w + 4), top: Math.floor(i / cols) * (h + 4) }))).jpeg({ quality: 86 }).toFile(file);
    console.log(file);
  } else if (shots.length === 1) await sharp(shots[0]).toFile(out);
  else {
    const hw = Math.round(W * 0.7);
    const hh = Math.round(H * 0.7);
    const small = await Promise.all(shots.map((s) => sharp(s).resize(hw, hh).toBuffer()));
    await sharp({ create: { width: hw * 2 + 6, height: hh * 2 + 6, channels: 3, background: '#000' } }).composite(small.map((input, i) => ({ input, left: (i % 2) * (hw + 6), top: (i >> 1) * (hh + 6) }))).png().toFile(out);
  }
  const info = await page.evaluate(() => ({ tris: window.atlas.renderer.info.render.triangles, calls: window.atlas.renderer.info.render.calls }));
  let scene = 0;
  scene = await page.evaluate(() => { let n = 0; window.atlas.scene.traverseVisible((o) => { if (!o.isMesh) return; const g = o.geometry; const t = (g.index ? g.index.count : g.attributes.position.count) / 3; n += t * (o.isInstancedMesh ? o.count : (g.instanceCount !== undefined && g.instanceCount !== Infinity ? g.instanceCount : 1)); }); return Math.round(n); });
  console.log(`${out}  (${((Date.now() - t0) / 1000).toFixed(1)} s, ${(scene / 1000).toFixed(0)}k Dreiecke sichtbar)`);
  void info;
  if (errors.length) console.log(`MELDUNGEN:\n${[...new Set(errors)].join('\n').slice(0, 3000)}`);
} finally {
  await browser.close();
  unlock();
}
