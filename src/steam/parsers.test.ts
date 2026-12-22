import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAppInfo } from './appinfo.ts';
import { libraryFromVdf } from './file.ts';
import { buildAppInfo } from './fixtures.ts';
import { dauerInWorten, datum, groesse, seit, stunden, zahl } from './format.ts';
import { readAppProgress, readLibraryFolders, readLocalConfig, readLoginUsers, readProgressCache } from './local.ts';
import { child, decodeText, parseVdf, str } from './vdf.ts';

test('vdf: escapes, comments, conditions, case, duplicates', () => {
  const root = parseVdf(`
    // Kommentar
    "Root" {
      "Path" "C:\\\\Program Files\\\\Steam"   // dahinter
      "Say" "a \\"b\\"\\n\\t"
      "Only" "1" [$WIN32]
      "Apps" { "1" { "x" "y" } }
      bare value
      "apps" { "2" { } }
      "__proto__" { "p" "1" }
    }`);
  const node = child(root, 'ROOT')!;
  assert.equal(str(node, 'path'), 'C:\\Program Files\\Steam');
  assert.equal(str(node, 'say'), 'a "b"\n\t');
  assert.equal(str(node, 'ONLY'), '1');
  assert.equal(str(node, 'bare'), 'value');
  assert.deepEqual(Object.keys(child(node, 'Apps')!), ['1', '2']);
  assert.equal(({} as Record<string, unknown>)['p'], undefined);
});

test('vdf: cut off files and several megabytes', () => {
  for (const text of ['"a" { "b" "c', '"a" { "b" {', '}}}{{{', '"a" "\\', '[', '"', '//']) parseVdf(text);
  assert.equal(str(child(parseVdf('"a" { "b" "1" "c" "12'), 'a'), 'c'), undefined);
  const big = `"a"\n{\n${Array.from({ length: 60000 }, (_, i) => `"${i}" { "Playtime" "${i}" "name" "Spiel Nummer ${i} äöü" }`).join('\n')}\n}`;
  assert.ok(big.length > 3e6);
  const start = performance.now();
  assert.equal(Object.keys(child(parseVdf(big), 'a')!).length, 60000);
  assert.ok(performance.now() - start < 2000);
});

test('encodings', () => {
  assert.equal(decodeText(new TextEncoder().encode('Jürgen ß')), 'Jürgen ß');
  assert.equal(decodeText(Uint8Array.from([0x4a, 0xfc, 0x72, 0x67, 0x65, 0x6e, 0x20, 0xdf])), 'Jürgen ß');
  assert.equal(decodeText(Uint8Array.from([0xff, 0xfe, 0xe4, 0])), 'ä');
});

test('local files', () => {
  const config = readLocalConfig(`"UserLocalConfigStore" { "friends" { "PersonaName" "Jörg" "123" { "name" "Jörg" } }
    "software" { "valve" { "STEAM" { "Apps" {
      "620" { "lastPlayed" "1700000000" "playtime" "90" "Playtime2wks" "5" }
      "400" { "LastPlayed" "86400" } "x" { } } } } } }`)!;
  assert.equal(config.name, 'Jörg');
  assert.equal(config.id, '76561197960265851');
  assert.deepEqual(config.apps, [
    { appId: 400, minutes: 0, minutes2w: 0 },
    { appId: 620, minutes: 90, minutes2w: 5, last: 1700000000 },
  ]);
  assert.equal(readLocalConfig('"AppState" {}'), null);
  assert.equal(readLoginUsers('"users" { "76561197960265851" { "PersonaName" "A" "mostrecent" "1" } }')[0]!.recent, true);
  assert.deepEqual(readLibraryFolders('"libraryfolders" { "0" { "path" "/a" } "1" "/b" "contentid" "7" }'), ['/a', '/b']);
  const cache = readProgressCache({ mapCache: [[620, { unlocked: 3, total: 5 }], [1, null], 'x', [2, { unlocked: 9, total: 2 }]] });
  assert.deepEqual([...cache], [[620, { done: 3, total: 5 }]]);
  assert.equal(readProgressCache(null).size, 0);
  assert.deepEqual(readAppProgress([['achievements', { data: { nAchieved: 1, nTotal: 4 } }]]), { done: 1, total: 4 });
  assert.equal(readAppProgress('quatsch'), null);
});

test('appinfo in all three versions, also cut off', () => {
  for (const version of [27, 28, 29] as const) {
    const bytes = buildAppInfo(version, [
      { appId: 10, name: 'Skipped' },
      { appId: 20, name: 'Mountain', german: 'Gebirge über alles', genres: [3, 999, 25], released: 1500000000, metacritic: 90 },
      { appId: 30, name: 'Proton', type: 'Tool' },
    ]);
    const found = parseAppInfo(bytes, new Set([20, 30]));
    assert.equal(found.size, 2);
    assert.deepEqual(found.get(20), {
      name: 'Gebirge über alles', type: 'Game', genres: ['Rollenspiel', 'Abenteuer'], released: 1500000000, metacritic: 90,
    });
    assert.equal(found.get(30)!.type, 'Tool');
    for (let cut = 0; cut < bytes.length; cut += 7) {
      try {
        parseAppInfo(bytes.subarray(0, cut), new Set([10, 20, 30]));
      } catch (error) {
        assert.ok(error instanceof Error);
      }
    }
  }
  assert.throws(() => parseAppInfo(new TextEncoder().encode('nicht das richtige'), new Set([1])));
});

test('dropped file', () => {
  const lib = libraryFromVdf(`"UserLocalConfigStore" { "Software" { "Valve" { "Steam" { "apps" {
    "620" { "Playtime" "90" } "999" { "Playtime" "0" } "228980" { "Playtime" "3" } "555" { "Playtime" "7" } } } } } }`,
    new Map([[620, 'Portal 2']]));
  assert.deepEqual(lib.games.map((g) => g.name), ['Portal 2', 'Steam-Spiel 555']);
  assert.equal(lib.source, 'datei');
  assert.throws(() => libraryFromVdf('"libraryfolders" {}'), /localconfig\.vdf/);
  assert.throws(() => libraryFromVdf('\u0000\u0001PNG'), /richtige Datei/);
});

test('German formats', () => {
  assert.equal(stunden(45), '45 Min.');
  assert.equal(stunden(127 * 60), '127 Std.');
  assert.equal(stunden(1234 * 60), '1.234 Std.');
  assert.equal(dauerInWorten(53 * 1440 + 5), '53 Tage am Stück');
  assert.equal(dauerInWorten(61), 'eine Stunde am Stück');
  const now = new Date(2026, 11, 22, 12).getTime() / 1000;
  assert.equal(seit(undefined, now), 'nie gestartet');
  assert.equal(seit(now - 3600, now), 'heute');
  assert.equal(seit(now - 86400, now * 1000), 'gestern');
  assert.equal(seit(now - 22 * 86400, now), 'vor 3 Wochen');
  assert.equal(seit(now - 800 * 86400, now), 'vor 2 Jahren');
  assert.equal(datum(new Date(2024, 2, 3, 12).getTime() / 1000), '3. März 2024');
  assert.equal(zahl(1234567.25), '1.234.567,3');
  assert.equal(groesse(812 * 1024 ** 3), '812 GB');
  assert.equal(groesse(12.34 * 1024 ** 3), '12,3 GB');
});
