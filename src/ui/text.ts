/** Small wordings and search helpers shared by the map, the sheet and the index. */

import { stunden } from '../steam/format';
import { WORLDS } from '../worlds';
import { atlas, placeField, slug } from './state.svelte';

/** "127 Stunden" where there is room for the whole word */
export const long = (minutes: number): string => stunden(minutes).replace('Std.', 'Stunden').replace('Min.', 'Minuten').replace(/^1 Stunden/, '1 Stunde');

export const year = (iso: string): string => iso.slice(0, 4);

/** lower case without accents, so that "dammerstern" and "daemmerstern" both find Dämmerstern */
const plain = (s: string): string => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');

export interface Entry {
  key: string;
  /** world id */
  id: string;
  /** index into the places, null for the game itself */
  place: number | null;
  name: string;
  orig?: string;
  field: string;
  haystack: string;
}

const entry = (id: string, place: number | null, name: string, orig: string | undefined, field: string): Entry => ({
  key: `${id}/${place ?? ''}`,
  id,
  place,
  name,
  orig,
  field,
  haystack: [name, orig].filter((s): s is string => !!s).flatMap((s) => [slug(s), plain(s)]).map((s) => `-${s}`).join(' '),
});

let cache: Entry[] | null = null;

/** every game and every place, alphabetically */
export function entries(): Entry[] {
  if (cache) return cache;
  const collator = new Intl.Collator('de');
  cache = WORLDS.flatMap(({ meta: m }) => [
    entry(m.id, null, m.title, m.short === m.title ? undefined : m.short, placeField(m.id)),
    ...m.places.map((p, i) => entry(m.id, i, p.name, p.orig, placeField(m.id, p))),
  ]).sort((a, b) => collator.compare(a.name, b.name));
  return cache;
}

/** 0 = no hit, higher = better */
export function score(e: Entry, query: string): number {
  if (!query.trim()) return 1;
  let best = 0;
  for (const q of new Set([slug(query), plain(query).replace(/^-|-$/g, '')])) {
    if (!q) continue;
    if (e.haystack.startsWith(`-${q}`)) best = Math.max(best, 3);
    else if (e.haystack.includes(`-${q}`)) best = Math.max(best, 2);
    else if (e.haystack.includes(q)) best = Math.max(best, 1);
  }
  return best;
}

/** eight points of the compass as an adverb: "nordöstlich" */
export const direction = (bearing: number): string =>
  ['nördlich', 'nordöstlich', 'östlich', 'südöstlich', 'südlich', 'südwestlich', 'westlich', 'nordwestlich'][Math.round(bearing / 45) % 8]!;

export const playOf = (id: string) => atlas.analysis?.worlds[id] ?? null;
