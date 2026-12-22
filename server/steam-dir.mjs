// File access to a local Steam installation. The parsing lives in src/steam.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseAppInfo } from '../src/steam/appinfo.ts';
import {
  readAppProgress, readLibraryFolders, readLocalConfig, readLoginUsers, readManifest, readProgressCache, steamId,
  STEAM_ID_BASE,
} from '../src/steam/local.ts';
import { decodeText } from '../src/steam/vdf.ts';

const readText = (path) => decodeText(readFileSync(path));

function list(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function fromRegistry(key, value) {
  try {
    const out = execFileSync('reg', ['query', key, '/v', value], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 4000, windowsHide: true,
    });
    return new RegExp(`${value}\\s+REG_SZ\\s+(.+)`, 'i').exec(out)?.[1]?.trim();
  } catch {
    return undefined;
  }
}

function candidates(env, platform) {
  // an explicit path is the only one tried, so a wrong one is noticed
  if (env.STEAM_PATH) return [env.STEAM_PATH];
  const home = env.HOME || homedir();
  if (platform === 'win32') {
    return [
      fromRegistry('HKCU\\Software\\Valve\\Steam', 'SteamPath'),
      fromRegistry('HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam', 'InstallPath'),
      'C:\\Program Files (x86)\\Steam',
    ];
  }
  if (platform === 'darwin') return [join(home, 'Library/Application Support/Steam')];
  return [
    join(home, '.steam/steam'),
    join(home, '.local/share/Steam'),
    join(home, '.var/app/com.valvesoftware.Steam/.local/share/Steam'),
    join(home, 'snap/steam/common/.local/share/Steam'),
    '/mnt/c/Program Files (x86)/Steam',
  ];
}

export function findSteam(env = process.env, platform = process.platform) {
  for (const path of candidates(env, platform)) {
    if (!path) continue;
    if (['steamapps', 'userdata', 'config'].some((d) => existsSync(join(path, d)))) {
      try {
        return realpathSync(path);
      } catch {
        return path;
      }
    }
  }
  return null;
}

const localConfigPath = (root, id) =>
  join(root, 'userdata', String(BigInt(id) - STEAM_ID_BASE), 'config', 'localconfig.vdf');

/** null when the file is missing, locked or not a localconfig */
export function readAccountConfig(root, id) {
  try {
    return readLocalConfig(readText(localConfigPath(root, id)));
  } catch {
    return null;
  }
}

/** All accounts of this computer; the one to use by default comes first. */
export function listAccounts(root) {
  let users = [];
  try {
    users = readLoginUsers(readText(join(root, 'config', 'loginusers.vdf')));
  } catch {
    // userdata alone is enough
  }
  const byId = new Map(users.map((u) => [u.id, u]));
  for (const entry of list(join(root, 'userdata'))) {
    if (!entry.isDirectory() || !/^\d+$/.test(entry.name) || entry.name === '0') continue;
    const id = steamId(entry.name);
    if (!byId.has(id)) byId.set(id, { id, recent: false, at: 0 });
  }
  const accounts = [...byId.values()].map((u) => {
    const config = readAccountConfig(root, u.id);
    return {
      id: u.id,
      name: u.name || config?.name || u.account || u.id,
      recent: u.recent,
      at: u.at,
      played: !!config?.apps.some((a) => a.minutes > 0),
    };
  });
  return accounts.sort((a, b) => b.played - a.played || b.recent - a.recent || b.at - a.at);
}

/** Windows paths as seen from WSL. */
function localPath(path, root) {
  const drive = /^([A-Za-z]):[\\/](.*)$/.exec(path);
  if (drive && root.startsWith('/mnt/')) return `/mnt/${drive[1].toLowerCase()}/${drive[2].replaceAll('\\', '/')}`;
  return path;
}

export function readManifests(root) {
  const folders = new Set([root]);
  for (const file of [join(root, 'steamapps', 'libraryfolders.vdf'), join(root, 'config', 'libraryfolders.vdf')]) {
    try {
      for (const path of readLibraryFolders(readText(file))) folders.add(localPath(path, root));
    } catch {
      // not there
    }
  }
  const apps = new Map();
  let unreadable = 0;
  for (const folder of folders) {
    const dir = join(folder, 'steamapps');
    for (const entry of list(dir)) {
      if (!/^appmanifest_\d+\.acf$/i.test(entry.name)) continue;
      try {
        const manifest = readManifest(readText(join(dir, entry.name)));
        if (manifest && !apps.get(manifest.appId)?.installed) apps.set(manifest.appId, manifest);
        else if (!manifest) unreadable++;
      } catch {
        unreadable++;
      }
    }
  }
  return { apps, unreadable };
}

export function readAchievements(root, id, appIds) {
  const dir = join(dirname(localConfigPath(root, id)), 'librarycache');
  const json = (file) => {
    try {
      return JSON.parse(readText(join(dir, file)));
    } catch {
      return null;
    }
  };
  const found = readProgressCache(json('achievement_progress.json'));
  for (const appId of appIds) {
    if (found.has(appId)) continue;
    const one = readAppProgress(json(`${appId}.json`));
    if (one) found.set(appId, one);
  }
  return found;
}

/** Names and genres from appinfo.vdf, cached on disk as long as the file does not change. */
export async function readAppInfo(root, wanted, cacheDir) {
  const file = join(root, 'appcache', 'appinfo.vdf');
  let key;
  try {
    const stat = statSync(file);
    key = `1-${stat.size}-${Math.round(stat.mtimeMs)}`;
  } catch {
    return { apps: new Map(), problem: 'Steams Spieleverzeichnis (appinfo.vdf) fehlt. Starte Steam einmal, dann gibt es Namen und Genres.' };
  }
  const cacheFile = join(cacheDir, 'appinfo.json');
  let cache = { key, apps: {} };
  try {
    const old = JSON.parse(readFileSync(cacheFile, 'utf8'));
    if (old.key === key) cache = old;
  } catch {
    // first run
  }
  if ([...wanted].some((id) => !(id in cache.apps))) {
    try {
      const all = new Set([...wanted, ...Object.keys(cache.apps).map(Number)]);
      const found = parseAppInfo(await readFile(file), all);
      for (const id of all) cache.apps[id] = found.get(id) ?? null;
    } catch {
      return { apps: new Map(), problem: 'Steams Spieleverzeichnis (appinfo.vdf) lässt sich gerade nicht lesen. Beende Steam und lies neu ein.' };
    }
    try {
      mkdirSync(cacheDir, { recursive: true });
      writeFileSync(`${cacheFile}.tmp`, JSON.stringify(cache));
      renameSync(`${cacheFile}.tmp`, cacheFile);
    } catch {
      // without a cache it is only slower next time
    }
  }
  return { apps: new Map(Object.entries(cache.apps).filter(([, v]) => v).map(([k, v]) => [Number(k), v])), problem: null };
}

const ART = {
  header: ['header.jpg', 'library_header.jpg'],
  capsule: ['library_600x900.jpg', 'library_capsule.jpg'],
  hero: ['library_hero.jpg'],
  logo: ['logo.png'],
  icon: ['icon.jpg'],
};

export const ART_KINDS = Object.keys(ART);

/** Path of a cached picture in either layout of appcache/librarycache, or null. */
export function artPath(root, appId, kind) {
  const names = ART[kind];
  if (!names) return null;
  const cache = join(root, 'appcache', 'librarycache');
  for (const name of names) {
    const flat = join(cache, `${appId}_${name}`);
    if (existsSync(flat)) return flat;
  }
  const dir = join(cache, String(appId));
  const entries = list(dir);
  const places = [dir, ...entries.filter((e) => e.isDirectory()).map((e) => join(dir, e.name))];
  for (const name of names) {
    for (const place of places) if (existsSync(join(place, name))) return join(place, name);
  }
  if (kind === 'icon') {
    const hashed = entries.find((e) => e.isFile() && /^[0-9a-f]{40}\.jpg$/i.test(e.name));
    if (hashed) return join(dir, hashed.name);
  }
  return null;
}
