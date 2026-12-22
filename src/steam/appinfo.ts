/** Steam's binary app database, appcache/appinfo.vdf (versions 27, 28 and 29). */

export interface AppInfo {
  name?: string;
  type?: string;
  genres?: string[];
  released?: number;
  metacritic?: number;
}

export const GENRES: Record<number, string> = {
  1: 'Action',
  2: 'Strategie',
  3: 'Rollenspiel',
  4: 'Gelegenheitsspiel',
  9: 'Rennspiel',
  18: 'Sport',
  23: 'Indie',
  25: 'Abenteuer',
  28: 'Simulation',
  29: 'MMO',
  37: 'Free-to-play',
  70: 'Early Access',
};

type Node = { [key: string]: unknown };

const utf8 = new TextDecoder('utf-8');

interface Cursor {
  bytes: Uint8Array;
  view: DataView;
  pos: number;
  end: number;
  table: string[] | null;
}

function cstring(c: Cursor): string {
  const stop = c.bytes.indexOf(0, c.pos);
  if (stop < 0 || stop >= c.end) throw new Error('truncated');
  const s = utf8.decode(c.bytes.subarray(c.pos, stop));
  c.pos = stop + 1;
  return s;
}

function node(c: Cursor, depth: number): Node {
  const out: Node = Object.create(null);
  while (c.pos < c.end) {
    const type = c.view.getUint8(c.pos++);
    if (type === 0x08) return out;
    let key: string;
    if (c.table) {
      key = c.table[c.view.getUint32(c.pos, true)] ?? '';
      c.pos += 4;
    } else key = cstring(c);
    key = key.toLowerCase();
    if (type === 0x00) {
      if (depth > 32) throw new Error('too deep');
      out[key] = node(c, depth + 1);
    } else if (type === 0x01) out[key] = cstring(c);
    else if (type === 0x02) {
      out[key] = c.view.getInt32(c.pos, true);
      c.pos += 4;
    } else if (type === 0x03) {
      out[key] = c.view.getFloat32(c.pos, true);
      c.pos += 4;
    } else if (type === 0x07 || type === 0x0a) {
      out[key] = Number(type === 0x07 ? c.view.getBigUint64(c.pos, true) : c.view.getBigInt64(c.pos, true));
      c.pos += 8;
    } else throw new Error('unknown type');
  }
  return out;
}

const obj = (v: unknown): Node | undefined => (v && typeof v === 'object' ? (v as Node) : undefined);
const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
const positive = (v: unknown): number | undefined => (Number(v) > 0 ? Number(v) : undefined);

function describe(root: Node): AppInfo {
  const common = obj(obj(root['appinfo'])?.['common']) ?? obj(root['common']);
  if (!common) return {};
  const info: AppInfo = {};
  const name = text(obj(common['name_localized'])?.['german']) ?? text(common['name']);
  if (name) info.name = name;
  const type = text(common['type']);
  if (type) info.type = type;
  const genres = Object.values(obj(common['genres']) ?? {})
    .map((id) => GENRES[Number(id)])
    .filter((g): g is string => !!g);
  if (genres.length) info.genres = [...new Set(genres)];
  const released = positive(common['original_release_date']) ?? positive(common['steam_release_date']);
  if (released) info.released = released;
  const score = positive(common['metacritic_score']);
  if (score) info.metacritic = score;
  return info;
}

/**
 * Reads only the wanted apps; all others are skipped by their size field. A damaged entry is left out, a cut
 * off file gives the apps up to the cut. Throws only when the file is not an app database we know.
 */
export function parseAppInfo(bytes: Uint8Array, wanted: ReadonlySet<number>): Map<number, AppInfo> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = bytes.length >= 8 ? view.getUint32(0, true) : 0;
  if (magic !== 0x07564427 && magic !== 0x07564428 && magic !== 0x07564429) throw new Error('unknown appinfo format');
  let pos = 8;
  let table: string[] | null = null;
  if (magic === 0x07564429) {
    if (bytes.length < 16) throw new Error('truncated appinfo');
    const at = Number(view.getBigInt64(8, true));
    pos = 16;
    // the key names live at the end: without them nothing can be read
    if (at < 16 || at + 4 > bytes.length) throw new Error('truncated appinfo');
    const count = view.getUint32(at, true);
    const c: Cursor = { bytes, view, pos: at + 4, end: bytes.length, table: null };
    table = [];
    try {
      for (let i = 0; i < count; i++) table.push(cstring(c));
    } catch {
      /* keep what is there */
    }
  }
  // infoState, lastUpdated, token, sha1, changeNumber, and from v28 a second sha1
  const fixed = magic === 0x07564427 ? 40 : 60;
  const found = new Map<number, AppInfo>();
  while (pos + 8 <= bytes.length && found.size < wanted.size) {
    const appId = view.getUint32(pos, true);
    if (appId === 0) break;
    const size = view.getUint32(pos + 4, true);
    const next = pos + 8 + size;
    if (size < fixed || next > bytes.length) break;
    if (wanted.has(appId)) {
      try {
        found.set(appId, describe(node({ bytes, view, pos: pos + 8 + fixed, end: next, table }, 0)));
      } catch {
        /* one broken entry does not spoil the rest */
      }
    }
    pos = next;
  }
  return found;
}
