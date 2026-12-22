/** How the index is ordered: the alphabet, or world by world with its places underneath. */

import { seit, stunden, toSeconds, daysBetween, zahl } from '../steam/format';
import { WORLDS, worldById } from '../worlds';
import { entries, playOf, score, year, type Entry } from './text';

export type Sort = 'abc' | 'hours' | 'last' | 'year' | 'size';

export type Row =
  | { head: string; key: string }
  | { head?: undefined; key: string; e: Entry; note: string; never: boolean };

export const SORTS: { id: Sort; label: string; data?: boolean }[] = [
  { id: 'abc', label: 'Alphabet' },
  { id: 'hours', label: 'Stunden', data: true },
  { id: 'last', label: 'Zuletzt gespielt', data: true },
  { id: 'year', label: 'Jahr' },
  { id: 'size', label: 'Weltgröße' },
];

export const letter = (name: string): string => {
  const c = name.normalize('NFD')[0]!.toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
};

const gameNote = (e: Entry): { note: string; never: boolean } => {
  const p = playOf(e.id);
  if (!p) return { note: e.field, never: false };
  return { note: p.minutes ? stunden(p.minutes) : p.started ? 'gestartet' : 'nie', never: !p.started };
};

const row = (e: Entry): Row => ({ key: e.key, e, ...(e.place === null ? gameNote(e) : { note: e.field, never: false }) });

/** For each order: what a world is ranked by (smaller first), the heading it falls under, and what stands behind it. */
function measure(sort: Exclude<Sort, 'abc'>, id: string): { rank: number; head: string; note: string } {
  const m = worldById.get(id)!.meta;
  const p = playOf(id);
  if (sort === 'year') return { rank: Date.parse(m.released), head: year(m.released), note: '' };
  if (sort === 'size') {
    const km = m.worldKm2?.value;
    if (km === undefined) return { rank: 1, head: 'Ohne Angabe', note: '' };
    const head = km >= 100 ? 'Ab 100 km²' : km >= 30 ? 'Ab 30 km²' : km >= 10 ? 'Ab 10 km²' : 'Unter 10 km²';
    return { rank: -km, head, note: `${zahl(km)} km²` };
  }
  if (sort === 'hours') {
    const h = (p?.minutes ?? 0) / 60;
    if (!p?.started) return { rank: 1, head: 'Nie gestartet', note: 'nie' };
    const head = h >= 200 ? 'Ab 200 Stunden' : h >= 100 ? 'Ab 100 Stunden' : h >= 50 ? 'Ab 50 Stunden' : h >= 10 ? 'Ab 10 Stunden' : 'Unter 10 Stunden';
    return { rank: -h, head, note: p.minutes ? stunden(p.minutes) : 'gestartet' };
  }
  if (!p?.last) return { rank: 1, head: p?.started ? 'Ohne Datum' : 'Nie gestartet', note: p?.started ? '' : 'nie' };
  const days = daysBetween(p.last, toSeconds());
  const head = days < 31 ? 'Diesen Monat' : days < 183 ? 'Im letzten halben Jahr' : days < 365 ? 'Im letzten Jahr' : 'Länger her';
  return { rank: -p.last, head, note: seit(p.last) };
}

export function rows(sort: Sort, query: string): Row[] {
  const hit = new Set(entries().filter((e) => score(e, query) > 0).map((e) => e.key));
  const out: Row[] = [];
  let last = '';
  const head = (label: string) => {
    if (label !== last) out.push({ head: label, key: `#${label}` });
    last = label;
  };
  if (sort === 'abc') {
    for (const e of entries()) {
      if (!hit.has(e.key)) continue;
      head(letter(e.name));
      out.push(row(e));
    }
    return out;
  }
  const worlds = WORLDS.map(({ meta }) => ({ meta, ...measure(sort, meta.id) })).sort((a, b) => a.rank - b.rank || a.meta.title.localeCompare(b.meta.title, 'de'));
  for (const w of worlds) {
    const own = entries().filter((e) => e.id === w.meta.id);
    const game = own.find((e) => e.place === null)!;
    const places = own.filter((e) => e.place !== null && (hit.has(game.key) || hit.has(e.key)));
    if (!hit.has(game.key) && !places.length) continue;
    head(w.head);
    out.push({ key: game.key, e: game, note: w.note, never: playOf(w.meta.id)?.started === false }, ...places.map(row));
  }
  return out;
}
