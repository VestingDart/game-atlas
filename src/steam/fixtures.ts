/** Test data only: writes the binary appinfo.vdf format. */

export interface FakeApp {
  appId: number;
  name: string;
  german?: string;
  type?: string;
  genres?: number[];
  released?: number;
  metacritic?: number;
}

type Value = string | number | bigint | { [key: string]: Value };

export function buildAppInfo(version: 27 | 28 | 29, apps: FakeApp[]): Uint8Array {
  const enc = new TextEncoder();
  const table: string[] = [];
  const le = (n: number | bigint, size: 4 | 8): number[] => {
    let v = BigInt.asUintN(size * 8, BigInt(n));
    return Array.from({ length: size }, () => {
      const byte = Number(v & 255n);
      v >>= 8n;
      return byte;
    });
  };
  const cstr = (s: string): number[] => [...enc.encode(s), 0];
  const key = (k: string): number[] => {
    if (version !== 29) return cstr(k);
    if (!table.includes(k)) table.push(k);
    return le(table.indexOf(k), 4);
  };
  const kv = (node: { [key: string]: Value }): number[] => [
    ...Object.entries(node).flatMap(([k, v]) => {
      if (typeof v === 'string') return [1, ...key(k), ...cstr(v)];
      if (typeof v === 'number') return [2, ...key(k), ...le(v, 4)];
      if (typeof v === 'bigint') return [7, ...key(k), ...le(v, 8)];
      return [0, ...key(k), ...kv(v)];
    }),
    8,
  ];
  const records = apps.flatMap((app) => {
    const common: { [key: string]: Value } = { name: app.name, type: app.type ?? 'Game' };
    if (app.german) common['name_localized'] = { german: app.german };
    if (app.genres) common['genres'] = Object.fromEntries(app.genres.map((g, i) => [String(i), g]));
    if (app.released) common['steam_release_date'] = app.released;
    if (app.metacritic) common['metacritic_score'] = app.metacritic;
    const data = kv({ appinfo: { appid: app.appId, big: 5n, common } });
    const head = [...le(2, 4), ...le(0, 4), ...le(0, 8), ...new Array(20).fill(1), ...le(7, 4)];
    if (version >= 28) head.push(...new Array(20).fill(2));
    return [...le(app.appId, 4), ...le(head.length + data.length, 4), ...head, ...data];
  });
  const header = [...le(0x07564400 + (version === 27 ? 0x27 : version === 28 ? 0x28 : 0x29), 4), ...le(1, 4)];
  if (version !== 29) return Uint8Array.from([...header, ...records, ...le(0, 4)]);
  const offset = header.length + 8 + records.length + 4;
  return Uint8Array.from([...header, ...le(offset, 8), ...records, ...le(0, 4), ...le(table.length, 4), ...table.flatMap(cstr)]);
}
