import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from './app.mjs';
import { createStore } from './store.mjs';
import { fakeSteam, KEY, ME, startApi } from './testing.mjs';

const base = mkdtempSync(join(tmpdir(), 'atlas-'));
const steam = fakeSteam(join(base, 'steam'));
const dist = join(base, 'dist');
mkdirSync(join(dist, 'assets'), { recursive: true });
mkdirSync(join(dist, 'fonts'));
writeFileSync(join(dist, 'index.html'), '<title>Atlas</title>');
writeFileSync(join(dist, 'assets', 'a.wasm'), 'x');
writeFileSync(join(dist, 'fonts', 'a.woff2'), 'x');
writeFileSync(join(base, 'geheim.txt'), 'geheim');

const launched = [];
const bodies = [];
const servers = [];
let api;

async function start(name, env = {}, options = {}) {
  const userDir = join(base, name);
  const server = createApp({
    env: { STEAM_PATH: steam, STEAM_API: api.url, ...env }, userDir, dist,
    launch: async (url) => void launched.push(url), ...options,
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  servers.push(server);
  const port = server.address().port;
  const call = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
    const own = method === 'GET' ? {} : { 'sec-fetch-site': 'same-origin', origin: `http://127.0.0.1:${port}` };
    const req = request({ host: '127.0.0.1', port, path, method, headers: { ...own, ...headers } }, (res) => {
      const parts = [];
      res.on('data', (p) => parts.push(p));
      res.on('end', () => {
        const text = Buffer.concat(parts).toString();
        bodies.push(text + JSON.stringify(res.headers));
        let json = null;
        try {
          json = JSON.parse(text);
        } catch {}
        resolve({ status: res.statusCode, headers: res.headers, text, json });
      });
    });
    req.on('error', reject);
    req.end(typeof body === 'object' ? JSON.stringify(body) : body);
  });
  const post = (path, body) => call(path, { method: 'POST', body });
  return { call, post, userDir };
}

before(async () => {
  api = await startApi();
});
after(() => {
  for (const s of servers) s.close();
  api.close();
  rmSync(base, { recursive: true, force: true });
});

test('a whole run over the Steam folder', async () => {
  const { call, userDir } = await start('folder');
  const status = (await call('/api/status')).json;
  assert.equal(status.steam.found, true);
  assert.equal(status.account, ME);
  assert.deepEqual(status.steam.accounts.map((a) => a.name), ['Jürgen', 'Gast']);
  const lib = (await call('/api/library')).json;
  assert.equal(lib.source, 'steam-ordner');
  assert.equal(lib.player.name, 'Jürgen');
  assert.deepEqual(lib.games.map((g) => g.appId), [526870, 814380, 620, 4000]);
  const [factory, sekiro, portal, extern] = lib.games;
  assert.deepEqual(factory.genres, ['Simulation', 'Strategie']);
  assert.equal(factory.installed, true);
  assert.equal(factory.bytes, 21000000000);
  assert.deepEqual(factory.achievements, { done: 30, total: 49 });
  assert.equal(factory.name, 'Satisfactory');
  assert.deepEqual(sekiro.achievements, { done: 30, total: 34 });
  assert.equal(portal.name, 'Portal Zwei äöü');
  assert.equal(portal.installed, false);
  assert.equal(extern.installed, true);
  assert.ok(readFileSync(join(userDir, 'cache', 'appinfo.json'), 'utf8').includes('Satisfactory'));
  const history = (await call('/api/history')).json;
  assert.equal(history.length, 1);
  assert.equal(history[0].minutes['526870'], 24720);
  assert.equal((await call('/api/refresh', { method: 'POST' })).json.games.length, 4);
  assert.equal((await call('/api/history')).json.length, 1);
  for (const kind of ['header', 'capsule', 'hero', 'logo', 'icon']) {
    assert.equal((await call(`/api/art/526870/${kind}`)).status, 200, `new layout ${kind}`);
  }
  assert.equal((await call('/api/art/620/header')).headers['content-type'], 'image/jpeg');
  assert.equal((await call('/api/art/620/hero')).status, 404);
  assert.equal((await call('/api/art/620/passwd')).status, 404);
  const game = (await call('/api/game/526870')).json;
  assert.deepEqual(game, { appId: 526870, players: 1234, achievements: null });
});

test('security: host, origin, paths, body, play', async () => {
  const { call } = await start('security');
  assert.equal((await call('/api/status', { headers: { host: 'evil.example' } })).status, 403);
  assert.equal((await call('/', { headers: { host: '127.0.0.1.evil.example:4747' } })).status, 403);
  assert.equal((await call('/api/status', { headers: { host: 'localhost:4747' } })).status, 200);

  const play = (headers, path = '/api/play/620') => call(path, { method: 'POST', headers });
  assert.equal((await play({ 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await play({ 'sec-fetch-site': 'same-site', origin: 'http://localhost:3000' })).status, 403);
  assert.equal((await play({ origin: 'https://evil.example' })).status, 403);
  // the dev server's proxy: page on 5173, Host rewritten
  assert.equal((await play({ origin: 'http://localhost:5173' })).status, 204);
  assert.equal((await play({})).status, 204);
  assert.deepEqual(launched, ['steam://rungameid/620', 'steam://rungameid/620']);
  for (const bad of ['0', '-1', '6e3', '99999999999', '4294967296', '620%20x', '620/..']) {
    assert.equal((await play({}, `/api/play/${bad}`)).status, 404, bad);
  }
  assert.equal(launched.length, 2);

  for (const path of ['/../geheim.txt', '/%2e%2e/geheim.txt', '/assets/..%2f..%2fgeheim.txt', '/%5c..%5cgeheim.txt', '/%00', '/%']) {
    const res = await call(path);
    assert.ok(res.status === 400 || res.status === 404, `${path} ${res.status}`);
    assert.doesNotMatch(res.text, /geheim/);
  }
  const wasm = await call('/assets/a.wasm');
  assert.equal(wasm.headers['content-type'], 'application/wasm');
  // built files keep their names over updates, so the browser has to ask every time; the fonts never change
  assert.equal(wasm.headers['cache-control'], 'no-cache');
  assert.match((await call('/fonts/a.woff2')).headers['cache-control'], /immutable/);
  assert.equal((await call('/assets/a.wasm', { headers: { 'if-none-match': wasm.headers.etag } })).status, 304);
  assert.match((await call('/welt/skyrim')).text, /Atlas/);
  assert.equal((await call('/fehlt.js')).status, 404);

  const post = (body) => call('/api/config', { method: 'POST', body });
  assert.equal((await post('x'.repeat(70000))).status, 413);
  for (const bad of ['{kaputt', '[1]', { key: 5 }, { account: '1' }, { key: 'zu kurz' }]) {
    const res = await post(bad);
    assert.equal(res.status, 400);
    assert.ok(res.json.problem);
  }
});

test('without dist and without Steam', async () => {
  const { call } = await start('empty', { STEAM_PATH: join(base, 'nirgends') }, { dist: join(base, 'nichts') });
  const page = await call('/');
  assert.equal(page.status, 503);
  assert.match(page.text, /npm run build/);
  assert.equal((await call('/api/status')).json.steam.found, false);
  const lib = await call('/api/library');
  assert.equal(lib.status, 409);
  assert.match(lib.json.problem, /localconfig\.vdf/);
  assert.deepEqual((await call('/api/history')).json, []);
});

test('damaged folder never crashes', async () => {
  const broken = fakeSteam(join(base, 'broken'));
  writeFileSync(join(broken, 'appcache', 'appinfo.vdf'), 'kaputt');
  writeFileSync(join(broken, 'steamapps', 'appmanifest_526870.acf'), '"AppState" { "appid" "52');
  writeFileSync(join(broken, 'config', 'loginusers.vdf'), '\u0000\u0001');
  const { call } = await start('damaged', { STEAM_PATH: broken });
  const lib = await call('/api/library');
  assert.equal(lib.status, 200);
  assert.ok(lib.json.games.some((g) => g.name === 'Steam-Spiel 814380'));
  assert.match((await call('/api/status')).json.problem, /./);
});

test('web api: key, profile, merge, details', async () => {
  const { call, post, userDir } = await start('web');
  const saved = await post('/api/config', { key: KEY, profile: 'https://steamcommunity.com/id/juergen/' });
  assert.equal(saved.status, 200);
  assert.equal(saved.json.key, true);
  assert.equal(saved.json.account, ME);
  if (process.platform !== 'win32') assert.equal(statSync(join(userDir, 'config.json')).mode & 0o777, 0o600);
  const lib = (await call('/api/library')).json;
  assert.equal(lib.source, 'steam-ordner+web');
  assert.equal(lib.player.avatar, 'https://example.invalid/a.jpg');
  const by = Object.fromEntries(lib.games.map((g) => [g.appId, g]));
  assert.equal(by[526870].minutes, 30000);
  assert.equal(by[814380].minutes, 2280);
  assert.equal(by[814380].last, 1800000000);
  assert.equal(by[1245620].installed, false);
  assert.equal(by[620].owned, false);
  await new Promise((done) => setTimeout(done, 200));
  const filled = (await call('/api/library')).json.games.find((g) => g.appId === 1245620);
  assert.deepEqual(filled.achievements, { done: 1, total: 2 });
  const game = (await call('/api/game/1245620')).json;
  assert.equal(game.players, 1234);
  assert.deepEqual(game.achievements[0], {
    key: 'A', name: 'Erster Schritt', done: true, text: 'Los gehts', icon: 'i', iconGray: 'g', at: 1700000000, rarity: 55.5,
  });
  const removed = await call('/api/config/key', { method: 'DELETE' });
  assert.equal(removed.json.key, false);
  assert.doesNotMatch(readFileSync(join(userDir, 'config.json'), 'utf8'), new RegExp(KEY));
});

test('web api without a Steam folder', async () => {
  const { call, post } = await start('webonly', { STEAM_PATH: join(base, 'nirgends') });
  assert.match((await post('/api/config', { profile: 'juergen' })).json.problem, /API-Schlüssel/);
  assert.equal((await post('/api/config', { profile: ME, key: KEY })).status, 200);
  const lib = (await call('/api/library')).json;
  assert.equal(lib.source, 'web');
  assert.equal(lib.games.length, 3);
});

test('web api failures say what to do', async () => {
  const { call, post, userDir } = await start('fail', {}, { timeout: 250 });
  const cases = [
    ['private', /Spieldetails/], ['badkey', /apikey/], ['limit', /bremst/], ['down', /später/], ['slow', /rechtzeitig/],
  ];
  for (const [mode, expected] of cases) {
    api.mode = mode;
    const res = await post('/api/config', { key: KEY, profile: ME });
    assert.equal(res.status, 400, mode);
    assert.match(res.json.problem, expected);
  }
  assert.throws(() => statSync(join(userDir, 'config.json')));
  // already configured and Steam fails: the folder still works and the status says why
  api.mode = 'ok';
  await post('/api/config', { key: KEY });
  api.mode = 'limit';
  const lib = (await call('/api/refresh', { method: 'POST' })).json;
  assert.equal(lib.source, 'steam-ordner');
  assert.match((await call('/api/status')).json.problem, /bremst/);
  api.mode = 'ok';
});

test('the key never shows up in any answer', () => {
  assert.ok(bodies.length > 40);
  for (const text of bodies) assert.ok(!text.includes(KEY));
  assert.ok(api.peak <= 3, String(api.peak));
});

test('daily snapshots', () => {
  const dir = join(base, 'days');
  const store = createStore(dir);
  const games = (m) => [{ appId: 1, minutes: m }, { appId: 2, minutes: 0 }];
  for (let i = 0; i < 805; i++) store.snapshot('a', games(i + 1), new Date(2020, 0, 1 + i, 12));
  store.snapshot('a', games(9999), new Date(2020, 0, 805, 23));
  store.snapshot('b', games(3));
  const days = store.history('a');
  assert.equal(days.length, 800);
  assert.deepEqual(days.at(-1).minutes, { 1: 9999 });
  assert.equal(store.history('b').length, 1);
  assert.deepEqual(readdirSync(dir), ['history.json']);
  writeFileSync(join(dir, 'history.json'), '{"acc');
  assert.deepEqual(store.history('a'), []);
  assert.ok(readdirSync(dir).includes('history.json.defekt'));
});

