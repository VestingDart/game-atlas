import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { needsBuild, needsParts, tooOld } from './ready.mjs';

const base = mkdtempSync(join(tmpdir(), 'atlas-start-'));
after(() => rmSync(base, { recursive: true, force: true }));

test('old Node versions are turned away, new ones are not', () => {
  for (const v of ['16.20.2', '20.19.0', '22.17.1', '23.5.0']) assert.equal(tooOld(v), true, v);
  for (const v of ['22.18.0', '23.6.0', '24.0.0', '26.1.0']) assert.equal(tooOld(v), false, v);
});

const write = (path, seconds) => {
  mkdirSync(join(base, path, '..'), { recursive: true });
  writeFileSync(join(base, path), 'x');
  const at = new Date(Date.now() + seconds * 1000);
  utimesSync(join(base, path), at, at);
};

test('the interface is built when it is missing or older than its sources', () => {
  write('src/ui/a.svelte', 0);
  assert.equal(needsBuild(base), true);
  write('dist/index.html', 10);
  assert.equal(needsBuild(base), false);
  write('src/ui/a.svelte', 20);
  assert.equal(needsBuild(base), true);
});

test('the parts are fetched once, and again when the list has changed', () => {
  write('package-lock.json', 0);
  assert.equal(needsParts(base), true);
  write('node_modules/.package-lock.json', 10);
  assert.equal(needsParts(base), false);
  write('package-lock.json', 20);
  assert.equal(needsParts(base), true);
});

test('the Windows start file is plain ASCII with Windows line ends', () => {
  const text = readFileSync(fileURLToPath(new URL('../start.bat', import.meta.url)), 'latin1');
  assert.match(text, /^[\x09\x0a\x0d\x20-\x7e]*$/);
  assert.equal(text.replaceAll('\r\n', '').includes('\n'), false);
});

function run(port) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('./index.mjs', import.meta.url)), '--no-open', '--port', String(port)], { env: { ...process.env, ATLAS_DATA: join(base, 'daten') } });
    let text = '';
    child.stdout.on('data', (d) => (text += d));
    child.stderr.on('data', (d) => (text += d));
    child.on('exit', (code) => resolve({ code, text }));
  });
}
const busy = (answer) => new Promise((resolve) => {
  const s = createServer((_, res) => res.end(answer));
  s.listen(0, '127.0.0.1', () => resolve(s));
});

test('a second start finds the running atlas, a foreign program on the port is named', async () => {
  const atlas = await busy('{"version":"1","steam":{"found":false}}');
  const other = await busy('hallo');
  const [again, foreign] = await Promise.all([run(atlas.address().port), run(other.address().port)]);
  atlas.close();
  other.close();
  assert.equal(again.code, 0);
  assert.match(again.text, /läuft schon/);
  assert.equal(foreign.code, 1);
  assert.match(foreign.text, /anderen Programm belegt/);
});
