// What the atlas keeps in data/user: the settings (with the key) and the daily snapshots.
import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    // keep a damaged file aside instead of writing over it
    if (error.code !== 'ENOENT') {
      try {
        renameSync(file, `${file}.defekt`);
      } catch {
        // nothing to save then
      }
    }
    return null;
  }
}

function writeJson(dir, name, data, mode) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, name);
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(data), { mode: mode ?? 0o666 });
  if (mode) chmodSync(tmp, mode);
  renameSync(tmp, file);
}

export function createStore(dir) {
  return {
    config() {
      const data = readJson(join(dir, 'config.json'));
      const out = {};
      for (const key of ['account', 'profile', 'key']) if (typeof data?.[key] === 'string') out[key] = data[key];
      return out;
    },

    saveConfig(config) {
      writeJson(dir, 'config.json', config, 0o600);
    },

    /** Snapshots of one account, oldest first. Accounts are kept apart so that their times never mix. */
    history(account) {
      const days = readJson(join(dir, 'history.json'))?.accounts?.[account];
      return Array.isArray(days) ? days : [];
    },

    snapshot(account, games, now = new Date()) {
      const minutes = {};
      for (const g of games) if (g.minutes > 0) minutes[g.appId] = g.minutes;
      if (!Object.keys(minutes).length) return;
      const two = (n) => String(n).padStart(2, '0');
      const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
      const data = readJson(join(dir, 'history.json')) ?? {};
      data.accounts ??= {};
      const days = (data.accounts[account] ?? []).filter((s) => s.day !== day);
      days.push({ day, minutes });
      days.sort((a, b) => a.day.localeCompare(b.day));
      data.accounts[account] = days.slice(-800);
      writeJson(dir, 'history.json', data);
    },
  };
}
