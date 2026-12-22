/**
 * Checks finished worlds: `npm run check:world -- skyrim witcher3`, or without a name all of them.
 * Types, baked files, texts and camera settings. Problems in other people's worlds are not reported.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const have = readdirSync(join(root, 'src/worlds'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : have;
let bad = 0;
const say = (id, level, text) => {
  if (level === 'Fehler') bad++;
  console.log(`${id}: ${level}: ${text}`);
};

let types = '';
try {
  execFileSync(join(root, 'node_modules/.bin/tsc'), ['--noEmit', '-p', join(root, 'tsconfig.json')], { cwd: root, encoding: 'utf8' });
} catch (e) {
  types = String(e.stdout ?? e);
}
for (const line of types.split('\n')) {
  const id = ids.find((i) => line.startsWith(`src/worlds/${i}/`) || line.startsWith(`bake/worlds/${i}.ts`));
  if (id) say(id, 'Fehler', line);
}

const BANNED = [
  [/[–—]/, 'Gedankenstrich (Punkt oder Komma nehmen)'],
  [/!/, 'Ausrufezeichen'],
  [/\b(episch|atemberaubend|legendär|unvergesslich|faszinierend|eintauchen|tauche? ein|einzigartig|beeindruckend|ikonisch|immersiv|magisch)\w*/i, 'Werbewort'],
  [/nicht nur\b[^.]*\bsondern/i, '„nicht nur … sondern“'],
  [/\bss\b|\bgross|\bstrasse|\bheiss|\bweiss\b/i, 'ss statt ß'],
  [/"/, 'gerade Anführungszeichen, im Deutschen „ “'],
];

for (const id of ids) {
  const dir = join(root, 'src/worlds', id);
  for (const f of ['meta.ts', 'scene.ts']) if (!existsSync(join(dir, f))) say(id, 'Fehler', `src/worlds/${id}/${f} fehlt`);
  if (!existsSync(join(dir, 'meta.ts'))) continue;
  let m;
  try {
    m = (await import(join(dir, 'meta.ts'))).default;
  } catch (e) {
    say(id, 'Fehler', `meta.ts lässt sich nicht laden: ${e}`);
    continue;
  }
  const texts = [['intro', m.intro], ['setting', m.setting], ...m.tonight.map((t, i) => [`tonight[${i}]`, t]), ...m.facts.map((t, i) => [`facts[${i}]`, t]), ...m.places.map((p) => [`Ort ${p.name}`, p.text]), ...m.moods.map((p) => ['Stimmung', p.name])];
  for (const [where, t] of texts) for (const [re, why] of BANNED) if (re.test(t)) say(id, 'Fehler', `${where}: ${why}: „${t}“`);
  if (m.id !== id) say(id, 'Fehler', `id ist ${m.id}`);
  if (m.intro.length < 120 || m.intro.length > 420) say(id, 'Fehler', `intro hat ${m.intro.length} Zeichen, gut sind 160 bis 380`);
  if (m.tonight.length !== 3) say(id, 'Fehler', 'tonight braucht genau drei Einträge');
  for (const t of m.tonight) if (t.length > 95) say(id, 'Hinweis', `tonight ist lang (${t.length}): ${t}`);
  if (m.facts.length < 3 || m.facts.length > 5) say(id, 'Fehler', `facts: ${m.facts.length}, gewünscht 3 bis 5`);
  if (m.places.length < 7 || m.places.length > 14) say(id, 'Fehler', `places: ${m.places.length}, gewünscht 8 bis 13`);
  if (m.moods.length !== 2) say(id, 'Fehler', `moods: ${m.moods.length}, gewünscht 2`);
  if (!m.sound?.length) say(id, 'Fehler', 'sound fehlt');
  if (!m.hours) say(id, 'Hinweis', 'hours fehlt');
  const seen = new Set();
  for (const p of m.places) {
    if (seen.has(p.name)) say(id, 'Fehler', `Ort doppelt: ${p.name}`);
    seen.add(p.name);
    if (Math.abs(p.x) > 50 || Math.abs(p.z) > 50) say(id, 'Fehler', `Ort außerhalb der Karte: ${p.name}`);
    if (!p.view) say(id, 'Hinweis', `Ort ohne view: ${p.name}`);
    if (p.text.length > 170) say(id, 'Hinweis', `Ortstext ist lang (${p.text.length}): ${p.name}`);
    if (p.patch && !(m.blocks ?? ['main']).includes(p.patch)) say(id, 'Fehler', `Ort ${p.name}: Block ${p.patch} steht nicht in blocks`);
  }
  let bytes = 0;
  for (const b of m.blocks ?? ['main']) {
    for (const f of ['bin', 'color.webp', 'relief.webp', 'far.bin', 'far.webp']) {
      const file = join(root, 'public/worlds', id, `${b}.${f}`);
      if (!existsSync(file)) say(id, 'Fehler', `public/worlds/${id}/${b}.${f} fehlt, erst backen`);
      else bytes += statSync(file).size;
    }
  }
  if (bytes > 1_600_000) say(id, 'Hinweis', `gebackene Dateien sind groß: ${(bytes / 1e6).toFixed(1)} MB`);
  const src = existsSync(join(dir, 'scene.ts')) ? readFileSync(join(dir, 'scene.ts'), 'utf8') : '';
  if (src && !src.includes('ctx.near')) say(id, 'Hinweis', 'scene.ts unterscheidet nicht zwischen nah und fern');
}
console.log(bad ? `${bad} Fehler` : `In Ordnung: ${ids.join(', ')}`);
process.exitCode = bad ? 1 : 0;
