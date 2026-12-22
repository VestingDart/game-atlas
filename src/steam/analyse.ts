/** Everything the interface derives from a library: play per world, insights, suggestions and the logbook. */

import { datum, dauerInWorten, daysBetween, groesse, seit, stunden, toSeconds, zahl } from './format.ts';
import type { Game, Library, Snapshot } from './types.ts';

export interface AtlasGame {
  id: string;
  title: string;
  short: string;
  appIds: number[];
  sea: string;
  released: string;
  hours?: { main?: number | null; all?: number | null };
  worldKm2?: { value: number; note: string } | null;
  compass: { tension: number; story: number };
  company: 'solo' | 'koop' | 'online' | 'solo+koop';
}

export interface WorldPlay {
  id: string;
  minutes: number;
  minutes2w: number;
  last: number | null;
  owned: boolean;
  installed: boolean;
  started: boolean;
  achievements: { done: number; total: number } | null;
  /** app id that "Spielen" should launch: installed before most played before first owned before first */
  appId: number;
  versions: Game[];
  /** 0..1, how far the world is coloured in */
  known: number;
}

export interface Insight {
  id: string;
  text: string;
  world?: string;
  weight: number;
}

export interface Analysis {
  totals: { minutes: number; atlasMinutes: number; games: number; played: number; installed: number; bytes: number };
  worlds: Record<string, WorldPlay>;
  ranking: string[];
  seas: { id: string; minutes: number; worlds: number; started: number }[];
  /** by release year of the worlds, ascending; a year without playtime is listed with 0 */
  years: { year: number; minutes: number; ids: string[] }[];
  /** by year of the last session: Steam keeps no playtime per year */
  lastYears: { year: number; minutes: number; ids: string[] }[];
  /** started worlds that have rested longest, longest pause first, at most 12 */
  forgotten: string[];
  others: Game[];
  insights: Insight[];
}

export interface Wish {
  tension: number;
  story: number;
  mode: 'egal' | 'weiter' | 'neu';
  company?: 'solo' | 'koop';
  seed?: number;
}

export interface Suggestion {
  id: string;
  score: number;
  why: string;
}

const sum = <T>(list: T[], f: (item: T) => number): number => list.reduce((n, item) => n + f(item), 0);
const share = (a: { done: number; total: number } | null): number => (a && a.total ? a.done / a.total : 0);
const mainMinutes = (world: AtlasGame): number => (world.hours?.main || 30) * 60;
const isStarted = (g: Game): boolean => g.minutes > 0 || !!g.last;

function play(world: AtlasGame, byId: Map<number, Game>): WorldPlay {
  const versions = world.appIds.map((id) => byId.get(id)).filter((g): g is Game => !!g);
  const byTime = [...versions].sort((a, b) => b.minutes - a.minutes);
  const launch = byTime.find((g) => g.installed) ?? byTime.find((g) => g.minutes > 0) ?? versions.find((g) => g.owned);
  const minutes = sum(versions, (g) => g.minutes);
  const last = Math.max(0, ...versions.map((g) => g.last ?? 0)) || null;
  const started = versions.some(isStarted);
  // editions share their achievements in spirit: the furthest one counts, adding them up would count twice
  const achievements =
    versions.map((g) => g.achievements ?? null).filter((a) => !!a).sort((a, b) => share(b) - share(a))[0] ?? null;
  let known = 0;
  if (started) {
    const progress = Math.max(minutes / mainMinutes(world), share(achievements) / 0.8);
    known = 0.35 + 0.65 * Math.min(1, progress);
  }
  return {
    id: world.id,
    minutes,
    minutes2w: sum(versions, (g) => g.minutes2w ?? 0),
    last,
    owned: versions.some((g) => g.owned),
    installed: versions.some((g) => !!g.installed),
    started,
    achievements,
    appId: launch?.appId ?? world.appIds[0] ?? 0,
    versions,
    known,
  };
}

const SERIES = ["Assassin's Creed", 'Star Wars', 'God of War', 'Horizon', 'Elden Ring'];

const TIMES: Record<number, string> = {
  2: 'Doppelte', 3: 'Dreifache', 4: 'Vierfache', 5: 'Fünffache', 6: 'Sechsfache', 7: 'Siebenfache', 8: 'Achtfache', 9: 'Neunfache', 10: 'Zehnfache',
};

function fraction(part: number): string | null {
  if (part >= 0.5) return 'mehr als die Hälfte';
  if (part >= 1 / 3) return 'mehr als ein Drittel';
  if (part >= 0.25) return 'mehr als ein Viertel';
  if (part >= 0.2) return 'mehr als ein Fünftel';
  return null;
}

function insightsFor(list: AtlasGame[], a: Omit<Analysis, 'insights'>, lib: Library, now: number): Insight[] {
  const out: Insight[] = [];
  const add = (id: string, weight: number, text: string, world?: string): void => {
    out.push(world ? { id, weight, text, world } : { id, weight, text });
  };
  const rows = list.map((w) => ({ w, p: a.worlds[w.id]!, name: w.short || w.title }));
  const started = rows.filter((r) => r.p.started);
  const played = rows.filter((r) => r.p.minutes > 0).sort((x, y) => y.p.minutes - x.p.minutes);
  const total = a.totals.minutes;
  const idle = (last: number): number => daysBetween(last, now);

  const top = played[0];
  if (top && top.p.minutes >= 600) {
    add('top', 100, `In ${top.name} stecken ${zahl(Math.round(top.p.minutes / 60))} Stunden. Das sind ${dauerInWorten(top.p.minutes)}.`, top.w.id);
  } else if (top) {
    add('top', 80, `Am längsten warst du bisher in ${top.name}: ${stunden(top.p.minutes)}`, top.w.id);
  }
  if (total >= 48 * 60) {
    add('total', 92, `Deine ganze Spielzeit auf Steam: ${stunden(total)} Am Stück wären das ${zahl(Math.floor(total / 1440))} Tage und Nächte.`);
  }
  const bySeries = SERIES.map((series) => {
    const parts = played.filter((r) => r.w.title.includes(series));
    return { series, parts, minutes: sum(parts, (r) => r.p.minutes) };
  }).filter((s) => s.parts.length >= 2 && s.minutes >= 600);
  // two series are enough, more would read like a list
  for (const { series, parts, minutes } of bySeries.sort((x, y) => y.minutes - x.minutes).slice(0, 2)) {
    const part = fraction(minutes / total);
    add(`series:${series}`, 70 + 25 * (minutes / total),
      part ? `${series} zusammen: ${stunden(minutes)}, ${part} deiner Zeit.`
        : `${series} zusammen: ${zahl(Math.round(minutes / 60))} Stunden, verteilt auf ${parts.length} Welten.`);
  }
  const never = lib.games.filter((g) => !isStarted(g)).length;
  if (never >= 3) add('never', 85, `${zahl(never)} Spiele in deiner Bibliothek hast du nie gestartet.`);

  const waiting = started
    .filter((r) => r.p.last && idle(r.p.last) >= 180)
    .sort((x, y) => x.p.last! - y.p.last!);
  const open = waiting
    .filter((r) => r.p.achievements && share(r.p.achievements) >= 0.4 && share(r.p.achievements) < 1)
    .sort((x, y) => share(y.p.achievements) - share(x.p.achievements))[0];
  if (open) {
    const missing = open.p.achievements!.total - open.p.achievements!.done;
    add('open', 88, `${open.name} hast du seit ${zahl(idle(open.p.last!))} Tagen nicht mehr angefasst. Da ${missing === 1 ? 'fehlt dir noch eine Errungenschaft' : `fehlen dir noch ${zahl(missing)} Errungenschaften`}.`, open.w.id);
  }
  const oldest = waiting.find((r) => r.w.id !== open?.w.id);
  if (oldest) add('oldest', 66, `Am längsten wartet ${oldest.name} auf dich. Zuletzt warst du dort am ${datum(oldest.p.last!)}.`, oldest.w.id);

  const complete = started.filter((r) => share(r.p.achievements) === 1);
  if (complete.length === 1) {
    add('complete', 82, `${complete[0]!.name} ist vollständig: alle ${zahl(complete[0]!.p.achievements!.total)} Errungenschaften.`, complete[0]!.w.id);
  } else if (complete.length > 1) {
    add('complete', 82, `In ${zahl(complete.length)} Welten hast du jede einzelne Errungenschaft geholt, zuerst zu nennen: ${complete[0]!.name}.`, complete[0]!.w.id);
  }
  const close = started
    .filter((r) => r.w.id !== open?.w.id && share(r.p.achievements) >= 0.85 && share(r.p.achievements) < 1)
    .sort((x, y) => share(y.p.achievements) - share(x.p.achievements))[0];
  if (close) {
    const c = close.p.achievements!;
    add('close', 74, `Bei ${close.name} trennen dich ${zahl(c.total - c.done)} von ${zahl(c.total)} Errungenschaften vom vollen Satz.`, close.w.id);
  }

  const fresh = [...rows].sort((x, y) => y.p.minutes2w - x.p.minutes2w)[0];
  if (fresh && fresh.p.minutes2w >= 60) {
    add('fortnight', 78, `In den letzten zwei Wochen hat dich vor allem ${fresh.name} beschäftigt, ${stunden(fresh.p.minutes2w)} lang.`, fresh.w.id);
  }
  const latest = started.filter((r) => r.p.last).sort((x, y) => y.p.last! - x.p.last!)[0];
  if (latest && latest.w.id !== fresh?.w.id) {
    add('latest', 45, `Deine letzte Reise ging nach ${latest.name}, ${seit(latest.p.last, now)}.`, latest.w.id);
  }
  const atlas = a.totals.atlasMinutes;
  if (played.length >= 5) {
    const three = played.slice(0, 3);
    const percent = Math.round((sum(three, (r) => r.p.minutes) / atlas) * 100);
    add('three', 58, `${three[0]!.name}, ${three[1]!.name} und ${three[2]!.name} machen zusammen ${percent} Prozent deiner Zeit im Atlas aus.`);
  }
  const over = played
    .filter((r) => r.w.hours?.main && r.p.minutes >= 2 * r.w.hours.main * 60)
    .sort((x, y) => y.p.minutes / y.w.hours!.main! - x.p.minutes / x.w.hours!.main!)[0];
  if (over) {
    const times = Math.floor(over.p.minutes / 60 / over.w.hours!.main!);
    add('over', 76, `${over.name} ist in rund ${zahl(over.w.hours!.main!)} Stunden durchgespielt. Bei dir sind es ${zahl(Math.round(over.p.minutes / 60))}, mehr als das ${TIMES[times] ?? `${zahl(times)}fache`}.`, over.w.id);
  }
  const brief = [...played].reverse().find((r) => r.p.minutes <= 120);
  if (brief) add('brief', 50, `In ${brief.name} warst du bisher nur ${stunden(brief.p.minutes)} Die Karte dort ist noch fast weiß.`, brief.w.id);

  if (started.length) add('entered', 64, `Von ${zahl(list.length)} Welten im Atlas hast du ${zahl(started.length)} betreten.`);
  const area = sum(started, (r) => r.w.worldKm2?.value ?? 0);
  if (area >= 20) add('area', 56, `Die Karten, die du betreten hast, messen zusammen grob ${zahl(Math.round(area))} Quadratkilometer.`);

  const ahead = rows.filter((r) => r.p.owned && !r.p.started && r.w.hours?.main);
  if (ahead.length >= 2) {
    const hours = Math.round(sum(ahead, (r) => r.w.hours!.main!));
    add('ahead', 62, `${zahl(ahead.length)} Welten gehören dir und sind noch unberührt. Sie alle einmal durchzuspielen, dauert rund ${zahl(hours)} Stunden.`);
  }
  const lastYear = a.lastYears.filter((y) => y.year < new Date(now * 1000).getFullYear() && y.ids.length >= 2).at(-1);
  if (lastYear) {
    const best = lastYear.ids.map((id) => rows.find((r) => r.w.id === id)!).sort((x, y) => y.p.minutes - x.p.minutes)[0]!;
    add('year', 54, `Von allem, was du ${lastYear.year} zuletzt gespielt hast, steckt in ${best.name} die meiste Zeit.`, best.w.id);
  }
  const other = a.others[0];
  if (other && other.minutes >= 600) {
    add('other', top && other.minutes > top.p.minutes ? 95 : 48, `Abseits des Atlas liegt ${other.name} vorn, mit ${stunden(other.minutes)}`);
  }
  const genres = new Map<string, number>();
  for (const g of lib.games) for (const name of g.genres ?? []) {
    if (name !== 'Indie' && name !== 'Free-to-play' && name !== 'Early Access') genres.set(name, (genres.get(name) ?? 0) + g.minutes);
  }
  const genre = [...genres].sort((x, y) => y[1] - x[1])[0];
  if (genre && genre[1] >= 600) add('genre', 46, `Kein Genre bekommt mehr von deiner Zeit als ${genre[0]}: ${stunden(genre[1])}`);
  if (a.totals.installed >= 2 && a.totals.bytes > 0) {
    add('disk', 40, `${zahl(a.totals.installed)} Spiele sind installiert und belegen zusammen ${groesse(a.totals.bytes)}.`);
  }
  const heavy = lib.games
    .filter((g) => g.installed && !isStarted(g) && (g.bytes ?? 0) > 5 * 2 ** 30)
    .sort((x, y) => y.bytes! - x.bytes!)[0];
  if (heavy) add('heavy', 52, `${heavy.name} belegt ${groesse(heavy.bytes!)} auf deiner Platte und wurde noch nie gestartet.`);

  // at most two sentences about the same world
  const seen = new Map<string, number>();
  return out
    .sort((x, y) => y.weight - x.weight)
    .filter((i) => {
      if (!i.world) return true;
      const n = (seen.get(i.world) ?? 0) + 1;
      seen.set(i.world, n);
      return n <= 2;
    })
    .slice(0, 14);
}

export function analyse(worlds: AtlasGame[], lib: Library, now?: number): Analysis {
  const at = toSeconds(now);
  const byId = new Map(lib.games.map((g) => [g.appId, g]));
  const record: Record<string, WorldPlay> = {};
  const seas = new Map<string, Analysis['seas'][number]>();
  const years = new Map<number, Analysis['years'][number]>();
  const lastYears = new Map<number, Analysis['years'][number]>();
  const atlasIds = new Set<number>();
  const file = (into: Map<number, Analysis['years'][number]>, year: number, p: WorldPlay): void => {
    const entry = into.get(year) ?? { year, minutes: 0, ids: [] };
    entry.minutes += p.minutes;
    entry.ids.push(p.id);
    into.set(year, entry);
  };

  for (const world of worlds) {
    const p = play(world, byId);
    record[world.id] = p;
    for (const id of world.appIds) atlasIds.add(id);
    const sea = seas.get(world.sea) ?? { id: world.sea, minutes: 0, worlds: 0, started: 0 };
    sea.minutes += p.minutes;
    sea.worlds++;
    if (p.started) sea.started++;
    seas.set(world.sea, sea);
    const released = Number(world.released.slice(0, 4));
    if (released) file(years, released, p);
    if (p.last) file(lastYears, new Date(p.last * 1000).getFullYear(), p);
  }

  const result = {
    totals: {
      minutes: sum(lib.games, (g) => g.minutes),
      atlasMinutes: sum(Object.values(record), (p) => p.minutes),
      games: lib.games.length,
      played: lib.games.filter(isStarted).length,
      installed: lib.games.filter((g) => g.installed).length,
      bytes: sum(lib.games, (g) => (g.installed ? (g.bytes ?? 0) : 0)),
    },
    worlds: record,
    ranking: Object.values(record)
      .filter((p) => p.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes)
      .map((p) => p.id),
    seas: [...seas.values()],
    years: [...years.values()].sort((a, b) => a.year - b.year),
    lastYears: [...lastYears.values()].sort((a, b) => a.year - b.year),
    forgotten: Object.values(record)
      .filter((p) => p.started && p.last)
      .sort((a, b) => a.last! - b.last! || a.id.localeCompare(b.id))
      .slice(0, 12)
      .map((p) => p.id),
    others: lib.games
      .filter((g) => !atlasIds.has(g.appId))
      .sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'de')),
  };
  return { ...result, insights: insightsFor(worlds, result, lib, at) };
}

/** Stable value in 0..1 from seed and id. */
function dice(seed: number, id: string): number {
  let h = 2166136261 ^ Math.trunc(seed);
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function fits(company: AtlasGame['company'], wish: Wish['company']): boolean {
  if (wish === 'solo') return company === 'solo' || company === 'solo+koop';
  if (wish === 'koop') return company !== 'solo';
  return true;
}

function character(world: AtlasGame): string {
  const { tension, story } = world.compass;
  const mood = tension > 0.35 ? 'Fordernd' : tension < -0.35 ? 'Ruhig' : 'Ausgewogen';
  const form = story > 0.35 ? 'mit starker Geschichte' : story < -0.35 ? 'und du bist frei unterwegs' : 'zwischen Erzählung und Freiheit';
  const hours = world.hours?.main;
  const time = hours ? ` Durchgespielt ist es in rund ${zahl(hours)} Stunden.` : ' Ein Ende ist hier nicht vorgesehen.';
  const together = world.company === 'solo+koop' || world.company === 'koop' ? ' Geht auch zu mehreren.' : '';
  return `${mood} ${form}.${time}${together}`;
}

function season(last: number, now: number): string {
  const days = daysBetween(last, now);
  if (days < 45) return seit(last, now);
  const then = new Date(last * 1000);
  const month = then.getMonth();
  const name = month === 11 || month < 2 ? 'Winter' : month < 5 ? 'Frühling' : month < 8 ? 'Sommer' : 'Herbst';
  if (days < 100 || days > 500) return seit(last, now);
  return name === 'Frühling' ? 'seit dem Frühling' : `seit dem ${name}`;
}

function reason(world: AtlasGame, p: WorldPlay, now: number): string {
  const installed = p.installed ? ' Und es ist noch installiert.' : '';
  if (p.started) {
    const time = p.minutes ? `${stunden(p.minutes).replace('Std.', 'Stunden').replace('Min.', 'Minuten')} gespielt` : 'Schon gestartet';
    if (!p.last) return `${time}.${installed}`;
    const days = daysBetween(p.last, now);
    if (days < 45) return `${time}, zuletzt ${seit(p.last, now)}.${installed}`;
    const since = season(p.last, now);
    return since.startsWith('vor')
      ? `${time}, zuletzt ${since}.${installed}`
      : `${time}, ${since} nicht mehr.${installed}`;
  }
  const hours = world.hours?.main ? ` Durchgespielt ist es in rund ${zahl(world.hours.main)} Stunden.` : '';
  if (p.installed) return `Schon installiert und noch nie gestartet.${hours}`;
  if (p.owned) return `Liegt in deiner Bibliothek und wartet auf den ersten Start.${hours}`;
  return `Fehlt noch in deiner Bibliothek.${hours}`;
}

/** All fitting worlds, best first. */
export function suggest(worlds: AtlasGame[], a: Analysis | null, wish: Wish, now?: number): Suggestion[] {
  const at = toSeconds(now);
  const out = worlds
    .filter((w) => fits(w.company, wish.company))
    .map((world) => {
      const distance = Math.hypot(world.compass.tension - wish.tension, world.compass.story - wish.story);
      let score = 1 - distance / Math.SQRT2 / 2;
      if (Date.parse(world.released) / 1000 > at) score -= 2;
      if (wish.seed !== undefined) score += 0.12 * dice(wish.seed, world.id);
      const p = a?.worlds[world.id];
      if (!p) return { id: world.id, score, why: character(world) };
      const days = p.last ? daysBetween(p.last, at) : null;
      if (wish.mode === 'weiter') {
        if (!p.started) score -= 0.4;
        else if (p.known >= 1) score -= 0.1;
        else score += 0.4 + (days === null ? 0 : 0.15 * Math.exp(-days / 180));
      } else if (wish.mode === 'neu') score += p.started ? -0.5 * p.known : 0.4;
      if (p.started && days !== null && days > 180) score += Math.min(0.12, days / 6000);
      if (p.installed) score += 0.07;
      if (!p.owned) score -= 0.25;
      return { id: world.id, score, why: reason(world, p, at) };
    });
  return out.sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));
}

/** Time per day from consecutive snapshots, oldest day first. The first snapshot only sets the baseline. */
export function logbook(history: Snapshot[], lib: Library): { day: string; minutes: number; entries: { appId: number; name: string; minutes: number }[] }[] {
  const names = new Map(lib.games.map((g) => [g.appId, g.name]));
  const seen = new Map<string, number>();
  const out: ReturnType<typeof logbook> = [];
  let previous: string | null = null;
  for (const snap of [...history].sort((a, b) => a.day.localeCompare(b.day))) {
    if (previous !== null) {
      const room = 1440 * Math.max(1, Math.round((Date.parse(snap.day) - Date.parse(previous)) / 86400000));
      const entries = Object.entries(snap.minutes).flatMap(([id, total]) => {
        const minutes = total - (seen.get(id) ?? 0);
        // a game that shows up with more time than the days allow was merely missing from earlier readings
        if (minutes <= 0 || minutes > room) return [];
        const appId = Number(id);
        return [{ appId, name: names.get(appId) ?? `Steam-Spiel ${appId}`, minutes }];
      });
      if (entries.length) {
        entries.sort((a, b) => b.minutes - a.minutes);
        out.push({ day: snap.day, minutes: sum(entries, (e) => e.minutes), entries });
      }
    }
    for (const [id, total] of Object.entries(snap.minutes)) seen.set(id, Math.max(total, seen.get(id) ?? 0));
    previous = snap.day;
  }
  return out;
}
