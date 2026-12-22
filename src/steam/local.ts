/** What the text files of a Steam installation say. Pure functions: the server and the file import share them. */

import { child, num, parseVdf, str, type Vdf } from './vdf.ts';

export const STEAM_ID_BASE = 76561197960265728n;
export const steamId = (accountId: string | number): string => String(STEAM_ID_BASE + BigInt(accountId));

/** Runtimes and tools Steam lists next to games. */
const TOOL_IDS = new Set([
  7, 760, 228980, 250820, 858280, 961940, 1054830, 1070560, 1113280, 1161040, 1245040, 1391110, 1420170, 1493710,
  1580130, 1628350, 1826330, 1887720, 2180100, 2230260, 2348590, 2805730, 3658110,
]);
const TOOL_NAME =
  /^(proton\b|steam linux runtime|steamworks|steamvr$)|\b(redistributables?|soundtrack|sdk|dedicated server)\b/i;

export function isGame(appId: number, name: string | undefined, type?: string): boolean {
  if (TOOL_IDS.has(appId)) return false;
  if (type) return type.toLowerCase() === 'game';
  return !name || !TOOL_NAME.test(name);
}

/** Steam writes 0 or a few seconds past 1970 for "never". */
export const validTime = (t: number | undefined): number | undefined => (t && t > 946684800 ? t : undefined);

export interface Played {
  appId: number;
  minutes: number;
  minutes2w: number;
  last?: number;
}

export interface LocalConfig {
  name?: string;
  id?: string;
  apps: Played[];
}

/** null when the text is not a localconfig.vdf */
export function readLocalConfig(text: string): LocalConfig | null {
  const root = parseVdf(text);
  const store = child(root, 'UserLocalConfigStore');
  if (!store) return null;
  const apps = child(store, 'Software', 'Valve', 'Steam', 'apps');
  const out: LocalConfig = { apps: [] };
  const friends = child(store, 'friends');
  const name = str(friends, 'PersonaName');
  if (name) {
    out.name = name;
    for (const [key, value] of Object.entries(friends!)) {
      if (/^\d+$/.test(key) && typeof value === 'object' && str(value, 'name') === name) out.id = steamId(key);
    }
  }
  for (const [key, value] of Object.entries(apps ?? {})) {
    const appId = Number(key);
    if (!Number.isInteger(appId) || appId <= 0 || typeof value !== 'object') continue;
    const played: Played = {
      appId,
      minutes: Math.max(0, num(value, 'Playtime') ?? 0),
      minutes2w: Math.max(0, num(value, 'Playtime2wks') ?? 0),
    };
    const last = validTime(num(value, 'LastPlayed'));
    if (last) played.last = last;
    out.apps.push(played);
  }
  return out;
}

export interface LoginUser {
  id: string;
  account?: string;
  name?: string;
  recent: boolean;
  at: number;
}

export function readLoginUsers(text: string): LoginUser[] {
  return Object.entries(child(parseVdf(text), 'users') ?? {}).flatMap(([id, value]) => {
    if (!/^\d{17}$/.test(id) || typeof value !== 'object') return [];
    return [
      {
        id,
        account: str(value, 'AccountName'),
        name: str(value, 'PersonaName'),
        recent: str(value, 'MostRecent') === '1',
        at: num(value, 'Timestamp') ?? 0,
      },
    ];
  });
}

export function readLibraryFolders(text: string): string[] {
  const root = child(parseVdf(text), 'libraryfolders');
  return Object.entries(root ?? {}).flatMap(([key, value]) => {
    if (!/^\d+$/.test(key)) return [];
    const path = typeof value === 'string' ? value : str(value as Vdf, 'path');
    return path ? [path] : [];
  });
}

export interface Manifest {
  appId: number;
  name?: string;
  installed: boolean;
  bytes?: number;
  last?: number;
}

export function readManifest(text: string): Manifest | null {
  const state = child(parseVdf(text), 'AppState');
  const appId = num(state, 'appid');
  if (!appId) return null;
  const out: Manifest = { appId, installed: ((num(state, 'StateFlags') ?? 0) & 4) !== 0 };
  const name = str(state, 'name');
  if (name) out.name = name;
  const bytes = num(state, 'SizeOnDisk');
  if (bytes) out.bytes = bytes;
  const last = validTime(num(state, 'LastPlayed'));
  if (last) out.last = last;
  return out;
}

export type Progress = { done: number; total: number };

function progress(done: unknown, total: unknown): Progress | null {
  const d = Number(done);
  const t = Number(total);
  return Number.isInteger(d) && Number.isInteger(t) && t > 0 && d >= 0 && d <= t ? { done: d, total: t } : null;
}

/** librarycache/achievement_progress.json. Undocumented, so anything unexpected is simply left out. */
export function readProgressCache(data: unknown): Map<number, Progress> {
  const out = new Map<number, Progress>();
  const list = (data as { mapCache?: unknown } | null)?.mapCache;
  if (!Array.isArray(list)) return out;
  for (const pair of list) {
    if (!Array.isArray(pair)) continue;
    const found = progress(pair[1]?.unlocked, pair[1]?.total);
    if (found && Number(pair[0]) > 0) out.set(Number(pair[0]), found);
  }
  return out;
}

/** librarycache/<appid>.json: looks for the first object with nAchieved and nTotal. */
export function readAppProgress(data: unknown, depth = 0): Progress | null {
  if (!data || typeof data !== 'object' || depth > 5) return null;
  const node = data as Record<string, unknown>;
  if ('nAchieved' in node && 'nTotal' in node) return progress(node['nAchieved'], node['nTotal']);
  for (const value of Object.values(node)) {
    const found = readAppProgress(value, depth + 1);
    if (found) return found;
  }
  return null;
}
