import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analyse, logbook, suggest, type AtlasGame } from './analyse.ts';
import { exampleHistory, exampleLibrary } from './example.ts';
import type { Game, Library } from './types.ts';

const dir = new URL('../../data/research/', import.meta.url);
const worlds: AtlasGame[] = readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).map((file, i) => {
  const d = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
  return {
    id: d.id, title: d.title, short: d.shortTitle ?? d.title, appIds: d.steam.appIds, sea: i % 2 ? 'nord' : 'sued',
    released: d.released, hours: d.hours, worldKm2: d.worldKm2,
    compass: { tension: ((i % 5) - 2) / 2, story: ((i % 3) - 1) }, company: i % 7 === 0 ? 'solo+koop' : 'solo',
  };
});
const NOW = new Date(2026, 11, 22, 12).getTime() / 1000;
const lib = (games: Game[]): Library => ({ source: 'datei', at: '', player: null, games });
const clean = (text: string): void => assert.doesNotMatch(text, /[!–—]|undefined|NaN|null|\.\./);

test('example covers every atlas game', () => {
  const ids = new Set(exampleLibrary(NOW).games.map((g) => g.appId));
  // the main edition of each; nobody owns every remaster and VR version
  for (const w of worlds) assert.ok(ids.has(w.appIds[0]!), w.id);
  const known = new Set(worlds.flatMap((w) => w.appIds));
  const others = [...ids].filter((id) => !known.has(id)).length;
  assert.ok(others >= 22);
  assert.equal(exampleLibrary(NOW).player!.name, 'Beispielspieler');
});

test('analysis of the example', () => {
  const a = analyse(worlds, exampleLibrary(NOW), NOW);
  assert.ok(a.insights.length >= 8 && a.insights.length <= 14, String(a.insights.length));
  assert.equal(new Set(a.insights.map((i) => i.id)).size, a.insights.length);
  for (const [i, insight] of a.insights.entries()) {
    clean(insight.text);
    if (i) assert.ok(insight.weight <= a.insights[i - 1]!.weight);
  }
  const skyrim = a.worlds['skyrim']!;
  assert.equal(skyrim.versions.length, 2);
  assert.equal(skyrim.minutes, skyrim.versions[0]!.minutes + skyrim.versions[1]!.minutes);
  assert.equal(skyrim.appId, 489830);
  assert.equal(skyrim.known, 1);
  assert.equal(a.worlds['ronin']!.known, 0);
  assert.equal(a.ranking[0], 'satisfactory');
  assert.equal(a.seas.reduce((n, s) => n + s.worlds, 0), worlds.length);
  assert.ok(a.others.every((g) => g.appId !== 489830));
});

test('release years, last years, forgotten', () => {
  const world = (id: string, appId: number, released: string): AtlasGame => ({ id, title: id, short: id, appIds: [appId], sea: 's', released, compass: { tension: 0, story: 0 }, company: 'solo' });
  const list = [world('new', 1, '2022-05-01'), world('old', 2, '2011-01-01'), world('never', 3, '2015-01-01'), world('dateless', 4, '2022-01-01')];
  const a = analyse(list, lib([
    { appId: 1, name: 'n', minutes: 100, last: NOW - 500 * 86400, owned: true },
    { appId: 2, name: 'o', minutes: 50, last: NOW - 86400, owned: true },
    { appId: 4, name: 'd', minutes: 7, owned: true },
  ]), NOW);
  assert.deepEqual(a.years, [
    { year: 2011, minutes: 50, ids: ['old'] },
    { year: 2015, minutes: 0, ids: ['never'] },
    { year: 2022, minutes: 107, ids: ['new', 'dateless'] },
  ]);
  assert.deepEqual(a.lastYears.map((y) => y.minutes), [100, 50]);
  assert.deepEqual(a.forgotten, ['new', 'old']);
  assert.equal(analyse(worlds, exampleLibrary(NOW), NOW).forgotten.length, 12);
});

test('launch app and known', () => {
  const w: AtlasGame = { id: 'x', title: 'X', short: 'X', appIds: [1, 2, 3], sea: 's', released: '2020-01-01', compass: { tension: 0, story: 0 }, company: 'solo' };
  const g = (appId: number, minutes: number, extra: Partial<Game> = {}): Game => ({ appId, name: 'X', minutes, owned: true, ...extra });
  const of = (...games: Game[]) => analyse([w], lib(games), NOW).worlds['x']!;
  assert.equal(of(g(1, 500), g(2, 1, { installed: true })).appId, 2);
  assert.equal(of(g(2, 1), g(3, 9)).appId, 3);
  assert.equal(of(g(2, 0)).appId, 2);
  assert.equal(of().appId, 1);
  assert.ok(of(g(1, 1)).known >= 0.35);
  assert.equal(of(g(1, 30 * 60)).known, 1);
  assert.equal(of(g(1, 5, { achievements: { done: 9, total: 10 } })).known, 1);
});

test('edge cases: empty, nothing played, one game', () => {
  for (const games of [[], [{ appId: 620, name: 'Portal 2', minutes: 0, owned: true }], [{ appId: 814380, name: 'Sekiro', minutes: 1, owned: true }]]) {
    const a = analyse(worlds, lib(games), NOW);
    for (const i of a.insights) clean(i.text);
    assert.equal(a.totals.games, games.length);
    for (const s of suggest(worlds, a, { tension: 0, story: 0, mode: 'weiter' }, NOW)) clean(s.why);
  }
  assert.deepEqual(analyse([], lib([]), NOW).insights, []);
  assert.deepEqual(suggest([], null, { tension: 0, story: 0, mode: 'egal' }), []);
  assert.deepEqual(logbook([], lib([])), []);
});

test('suggestions', () => {
  const a = analyse(worlds, exampleLibrary(NOW), NOW);
  const wish = { tension: 0.5, story: 0, mode: 'neu' as const, seed: 3 };
  const fresh = suggest(worlds, a, wish, NOW);
  assert.deepEqual(fresh, suggest(worlds, a, wish, NOW));
  assert.ok(!a.worlds[fresh[0]!.id]!.started);
  const on = suggest(worlds, a, { ...wish, mode: 'weiter' }, NOW);
  assert.ok(a.worlds[on[0]!.id]!.started && a.worlds[on[0]!.id]!.known < 1);
  for (const s of [...fresh, ...on, ...suggest(worlds, null, wish, NOW)]) clean(s.why);
  assert.ok(suggest(worlds, a, { ...wish, company: 'koop' }, NOW).every((s) => worlds.find((w) => w.id === s.id)!.company !== 'solo'));
  const near = suggest(worlds, null, { tension: -1, story: 1, mode: 'egal' }, NOW)[0]!;
  assert.deepEqual(worlds.find((w) => w.id === near.id)!.compass, { tension: -1, story: 1 });
});

test('logbook', () => {
  const history = exampleHistory(NOW);
  const library = exampleLibrary(NOW);
  assert.equal(history.length, 60);
  assert.equal(new Set(history.map((s) => s.day)).size, 60);
  assert.equal(history.at(-1)!.minutes['526870'], library.games.find((g) => g.appId === 526870)!.minutes);
  const book = logbook(history, library);
  assert.ok(book.length > 20);
  for (const day of book) assert.ok(day.minutes > 0 && day.minutes <= 1440, `${day.day} ${day.minutes}`);
  const snap = (day: string, minutes: Record<string, number>) => ({ day, minutes });
  const gap = logbook([snap('2026-01-01', { 1: 10, 2: 90000 }), snap('2026-01-02', { 1: 40 }), snap('2026-01-03', { 1: 40, 2: 90060, 3: 50000 })], lib([]));
  assert.deepEqual(gap.map((d) => [d.day, d.minutes]), [['2026-01-02', 30], ['2026-01-03', 60]]);
});
