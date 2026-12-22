import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { SteamClient, SteamProblem } from './client.ts';

const seen: string[] = [];
const server = createServer((req, res) => {
  const [, mode, ...rest] = req.url!.split('/');
  const path = rest.join('/');
  seen.push(`${req.method} ${path}`);
  if (mode === 'silent') return;
  // what a static host does: the page itself, or its 404 page
  if (mode === 'page') return void res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>');
  if (mode === 'missing') return void res.writeHead(404).end('<h1>404</h1>');
  if (path === 'api/library') return void res.writeHead(409).end('{"problem":"Noch nichts verbunden."}');
  if (path.startsWith('api/play/')) return void res.writeHead(204).end();
  res.end(JSON.stringify(path === 'api/status' ? { version: '1.0.0', steam: {} } : []));
});
let base = '';

before(async () => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
after(() => {
  server.closeAllConnections();
  server.close();
});

test('client: calls, addresses and errors', async () => {
  const client = new SteamClient(`${base}/ok/index.html`);
  assert.equal(await client.available(), true);
  await client.history();
  await client.refresh();
  await client.game(620);
  await client.configure({ profile: 'x' });
  await client.removeKey();
  await client.play(620);
  assert.deepEqual(seen, [
    'GET api/status', 'GET api/history', 'POST api/refresh', 'GET api/game/620', 'POST api/config',
    'DELETE api/config/key', 'POST api/play/620',
  ]);
  assert.equal(client.artUrl(620, 'hero'), `${base}/ok/api/art/620/hero`);
  await assert.rejects(client.library(), (e) => e instanceof SteamProblem && e.status === 409 && e.message === 'Noch nichts verbunden.');
  await assert.rejects(new SteamClient(`${base}/page/`).status(), SteamProblem);
});

test('client: no server is noticed quietly and quickly', async () => {
  assert.equal(await new SteamClient(`${base}/page/`).available(), false);
  assert.equal(await new SteamClient(`${base}/missing/`).available(), false);
  assert.equal(await new SteamClient('file:///atlas/index.html').available(), false);
  const start = performance.now();
  assert.equal(await new SteamClient(`${base}/silent/`).available(), false);
  assert.ok(performance.now() - start < 2500);
});
