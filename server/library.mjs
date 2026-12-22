// Puts the Steam folder and the Web API together into one library.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isGame, validTime } from '../src/steam/local.ts';
import { artPath, findSteam, listAccounts, readAccountConfig, readAchievements, readAppInfo, readManifests } from './steam-dir.mjs';
import { createWeb, PRIVATE_PROFILE, SteamError } from './web.mjs';

const VERSION = '1.0.0';
const NOTHING =
  'Auf diesem Rechner wurde keine Steam-Installation gefunden. Trag dein Profil und einen API-Schlüssel ein oder zieh die Datei localconfig.vdf in das Fenster.';

export class Problem extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function atlasAppIds(dir) {
  const ids = new Set();
  try {
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.json') || file.startsWith('_')) continue;
      try {
        for (const id of JSON.parse(readFileSync(join(dir, file), 'utf8')).steam?.appIds ?? []) ids.add(id);
      } catch {
        // one unreadable research file does not matter here
      }
    }
  } catch {
    // no research data
  }
  return ids;
}

const later = (a, b) => (a && b ? Math.max(a, b) : a || b);

export function createLibrary({ env = process.env, store, cacheDir, researchDir, timeout, platform }) {
  const web = createWeb({ base: env.STEAM_API, timeout: timeout ?? (Number(env.STEAM_TIMEOUT) || 8000) });
  const atlas = atlasAppIds(researchDir);
  const achievements = new Map();
  let steamRoot = findSteam(env, platform);
  let cached = null;
  let pending = null;
  let problem = null;
  let generation = 0;
  let filling = false;

  /** which account the folder and the web speak for */
  function who(accounts) {
    const config = store.config();
    const local = accounts.find((a) => a.id === config.account)
      ?? accounts.find((a) => a.id === config.profile)
      // a profile that is none of the local accounts must not be mixed with one of them
      ?? (config.profile ? null : accounts[0] ?? null);
    const webId = config.key ? config.profile ?? local?.id ?? null : null;
    return { config, local, webId, id: config.profile ?? local?.id ?? null };
  }

  async function read() {
    steamRoot = findSteam(env, platform);
    const accounts = steamRoot ? listAccounts(steamRoot) : [];
    const { config, local, webId, id } = who(accounts);
    const problems = [];

    let owned = null;
    let summary = null;
    if (webId) {
      try {
        owned = await web.ownedGames(config.key, webId);
      } catch (error) {
        if (!(error instanceof SteamError)) throw error;
        problems.push(error.message);
      }
      summary = await web.player(config.key, webId).catch(() => null);
    }

    const folder = !!(steamRoot && local);
    if (!folder && !owned) {
      if (webId) throw new Problem(problems[0] ?? PRIVATE_PROFILE, 409);
      if (config.profile) throw new Problem('Für dieses Profil braucht es einen API-Schlüssel. Trag ihn in der Verbindung ein.', 409);
      throw new Problem(steamRoot ? 'Steam ist da, aber noch kein Konto. Melde dich einmal in Steam an und lies dann neu ein.' : NOTHING, 409);
    }

    const played = new Map();
    let localName;
    let manifests = new Map();
    if (folder) {
      const own = readAccountConfig(steamRoot, local.id);
      if (!own) problems.push('Deine Spielzeiten (localconfig.vdf) ließen sich nicht lesen. Beende Steam und lies neu ein.');
      for (const app of own?.apps ?? []) played.set(app.appId, app);
      localName = own?.name;
      const read = readManifests(steamRoot);
      manifests = read.apps;
      if (read.unreadable) problems.push('Einige Installationsdateien von Steam ließen sich nicht lesen.');
    }
    const remote = new Map((owned ?? []).map((g) => [g.appid, g]));
    const ids = new Set([...played.keys(), ...manifests.keys(), ...remote.keys()]);

    let info = new Map();
    let infoMissing = !steamRoot;
    if (steamRoot) {
      const result = await readAppInfo(steamRoot, ids, cacheDir);
      info = result.apps;
      infoMissing = !!result.problem;
      if (result.problem) problems.push(result.problem);
    }
    const progress = folder ? readAchievements(steamRoot, local.id, [...ids].filter((a) => played.get(a)?.minutes || manifests.has(a))) : new Map();

    const games = [];
    for (const appId of ids) {
      const here = played.get(appId);
      const disk = manifests.get(appId);
      const there = remote.get(appId);
      const meta = info.get(appId);
      const minutes = Math.max(here?.minutes ?? 0, there?.playtime_forever ?? 0);
      let name = meta?.name ?? disk?.name ?? there?.name;
      // without appinfo keep played games anyway, rather than losing their time; the atlas knows its own worlds by their number
      if (!name && minutes && (infoMissing || atlas.has(appId))) name = `Steam-Spiel ${appId}`;
      if (!name || !isGame(appId, name, meta?.type)) continue;
      const game = { appId, name, minutes, owned: owned ? !!there : true };
      const recent = Math.max(here?.minutes2w ?? 0, there?.playtime_2weeks ?? 0);
      // Steam's two week value stays in the file until the game is started again
      const last = later(later(here?.last, disk?.last), validTime(there?.rtime_last_played));
      if (recent && (there?.playtime_2weeks || (last && Date.now() / 1000 - last < 15 * 86400))) game.minutes2w = recent;
      if (last) game.last = last;
      if (folder) game.installed = !!disk?.installed;
      if (disk?.installed && disk.bytes) game.bytes = disk.bytes;
      if (meta?.genres) game.genres = meta.genres;
      if (meta?.released) game.released = meta.released;
      if (progress.has(appId)) game.achievements = progress.get(appId);
      games.push(game);
    }
    games.sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'de'));

    const name = summary?.personaname ?? local?.name ?? localName;
    const player = id && name ? { id, name } : null;
    if (player && summary?.avatarfull) player.avatar = summary.avatarfull;
    if (player && summary?.timecreated) player.since = summary.timecreated;
    const source = folder && owned ? 'steam-ordner+web' : folder ? 'steam-ordner' : 'web';
    return { library: { source, at: new Date().toISOString(), player, games }, account: id, webId, problems };
  }

  /** achievements of the atlas games, one after the other, so two slots stay free for the interface */
  async function fill(key, steamid, games, started) {
    if (filling) return;
    filling = true;
    try {
      for (const game of games) {
        if (started !== generation) break;
        if (!atlas.has(game.appId) || !game.minutes) continue;
        try {
          const list = await web.playerAchievements(key, steamid, game.appId);
          if (list.length) {
            achievements.set(`${steamid}:${game.appId}`, { done: list.filter((a) => a.achieved).length, total: list.length });
          }
        } catch (error) {
          if (['limit', 'key', 'private', 'offline', 'timeout'].includes(error.kind)) break;
        }
      }
    } finally {
      filling = false;
    }
  }

  async function current(maxAge) {
    if (cached && Date.now() - cached.time < maxAge) return cached;
    if (!pending) {
      const started = generation;
      const job = read()
        .then((result) => {
          if (started !== generation) return result;
          cached = { ...result, time: Date.now() };
          problem = result.problems[0] ?? null;
          try {
            if (result.account) store.snapshot(result.account, result.library.games);
          } catch {
            problem = 'Der Tagesstand ließ sich nicht speichern. Prüf, ob der Ordner data/user beschreibbar ist.';
          }
          if (result.webId) fill(store.config().key, result.webId, result.library.games, started);
          return result;
        })
        .catch((error) => {
          // a computer without Steam is a state, not a problem: the page has its own words for it
          if (started === generation && error instanceof Problem && error.message !== NOTHING) problem = error.message;
          throw error;
        })
        .finally(() => {
          if (pending === job) pending = null;
        });
      pending = job;
    }
    return pending;
  }

  function invalidate() {
    generation++;
    cached = null;
    pending = null;
    problem = null;
  }

  async function library(maxAge = 60_000) {
    const result = await current(maxAge);
    const games = result.library.games.map((g) => {
      const found = result.webId && achievements.get(`${result.webId}:${g.appId}`);
      return found ? { ...g, achievements: found } : g;
    });
    return { ...result.library, games };
  }

  function status() {
    steamRoot ??= findSteam(env, platform);
    const accounts = steamRoot ? listAccounts(steamRoot) : [];
    const { config, id } = who(accounts);
    return {
      version: VERSION,
      steam: {
        found: !!steamRoot,
        path: steamRoot,
        accounts: accounts.map(({ id, name, recent }) => ({ id, name, recent })),
      },
      account: id,
      key: !!config.key,
      problem: problem ?? (!steamRoot && !config.key ? NOTHING : null),
    };
  }

  async function resolveProfile(input, key) {
    const text = input.trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
    const link = /steamcommunity\.com\/(profiles|id)\/([^/]+)/i.exec(text);
    const value = link ? link[2] : text;
    if (/^7656119\d{10}$/.test(value) && link?.[1] !== 'id') return value;
    if (!/^[\w-]{2,64}$/.test(value)) {
      throw new Problem('Das sieht nicht nach einem Steam-Profil aus. Nimm die SteamID64, den Kurznamen oder den Link zu deinem Profil.');
    }
    if (!key) throw new Problem('Für den Kurznamen braucht es den API-Schlüssel. Trag ihn mit ein oder nimm deine SteamID64.');
    const id = await web.vanity(key, value);
    if (!id) throw new Problem('Unter diesem Namen kennt Steam kein Profil. Kopier am besten den ganzen Link zu deinem Profil.');
    return id;
  }

  async function configure(body) {
    const next = store.config();
    for (const field of ['account', 'profile', 'key']) {
      if (body[field] !== undefined && typeof body[field] !== 'string') throw new Problem('Die Angaben sind unvollständig oder falsch aufgebaut.');
    }
    if (body.key?.trim()) {
      const key = body.key.trim();
      if (!/^[0-9a-f]{32}$/i.test(key)) throw new Problem('Ein API-Schlüssel hat genau 32 Zeichen aus Ziffern und den Buchstaben A bis F.');
      next.key = key;
    }
    steamRoot = findSteam(env, platform);
    const accounts = steamRoot ? listAccounts(steamRoot) : [];
    if (body.account !== undefined) {
      if (body.account === '') delete next.account;
      else if (accounts.some((a) => a.id === body.account)) {
        next.account = body.account;
        delete next.profile;
      } else throw new Problem('Dieses Konto gibt es auf diesem Rechner nicht.');
    }
    if (body.profile !== undefined) {
      if (!body.profile.trim()) delete next.profile;
      else {
        next.profile = await resolveProfile(body.profile, next.key);
        if (next.account !== next.profile) delete next.account;
      }
    }
    // ask Steam afresh before storing anything, so a wrong key or a closed profile is said right away
    web.clear();
    const steamid = who(accounts).local?.id;
    const target = next.profile ?? next.account ?? steamid;
    if (next.key && target && (body.key?.trim() || body.profile?.trim())) {
      await web.ownedGames(next.key, target);
    } else if (next.key && !target && body.key?.trim()) {
      await web.player(next.key, '76561197960265729');
    }
    store.saveConfig(next);
    invalidate();
    return status();
  }

  function removeKey() {
    const config = store.config();
    delete config.key;
    store.saveConfig(config);
    achievements.clear();
    web.clear();
    invalidate();
    return status();
  }

  async function detail(appId) {
    const config = store.config();
    const players = await web.currentPlayers(appId).catch(() => null);
    const steamid = who(steamRoot ? listAccounts(steamRoot) : []).webId;
    if (!config.key || !steamid) return { appId, players, achievements: null };
    try {
      const [schema, mine, rarity] = await Promise.all([
        web.schema(config.key, appId),
        web.playerAchievements(config.key, steamid, appId),
        web.rarity(appId).catch(() => []),
      ]);
      const done = new Map(mine.map((a) => [a.apiname, a]));
      const percent = new Map(rarity.map((a) => [a.name, Number(a.percent)]));
      const list = schema.map((a) => {
        const own = done.get(a.name);
        const item = { key: a.name, name: a.displayName || a.name, done: !!own?.achieved };
        if (a.description) item.text = a.description;
        if (a.icon) item.icon = a.icon;
        if (a.icongray) item.iconGray = a.icongray;
        if (item.done && own.unlocktime) item.at = own.unlocktime;
        if (Number.isFinite(percent.get(a.name))) item.rarity = percent.get(a.name);
        return item;
      });
      return { appId, players, achievements: list };
    } catch {
      return { appId, players, achievements: null };
    }
  }

  return {
    status,
    library,
    detail,
    configure,
    removeKey,
    async refresh() {
      web.clear();
      invalidate();
      return library(0);
    },
    async history() {
      const result = await current(60_000).catch(() => null);
      const account = result?.account ?? status().account;
      return account ? store.history(account) : [];
    },
    art(appId, kind) {
      steamRoot ??= findSteam(env, platform);
      return steamRoot ? artPath(steamRoot, appId, kind) : null;
    },
    secret: () => store.config().key,
  };
}
