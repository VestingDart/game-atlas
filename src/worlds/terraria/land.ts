/** The cross-section of the world: which block sits in which cell, which caves are dug, where light falls. */
import { mulberry } from '../../engine/noise';

/** edge length of a block */
export const S = 0.66;
export const COLS = 138;
export const ROWS = 84;
/** top of the plinth */
export const Y0 = 1;
export const X0 = -(COLS * S) / 2;

export const X = (c: number) => X0 + (c + 0.5) * S;
export const Y = (r: number) => Y0 + (r + 0.5) * S;
export const C = (x: number) => Math.round((x - X0) / S - 0.5);
export const R = (y: number) => Math.round((y - Y0) / S - 0.5);

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise = (x: number, y: number) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = (x - i) ** 2 * (3 - 2 * (x - i));
  const v = (y - j) ** 2 * (3 - 2 * (y - j));
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return (a + (b - a) * v) * 2 - 1;
};

export type Lamp = { x: number; y: number; r: number; c: [number, number, number]; k: number };

export interface Land {
  /** block in the cell, '' = open */
  solid: string[];
  /** wall behind an open cell, '' = sky */
  wall: string[];
  water: boolean[];
  lava: boolean[];
  lamps: Lamp[];
  torches: { x: number; y: number; c: string }[];
  /** top of the ground per column, in units */
  top: number[];
}

export const idx = (c: number, r: number) => r * COLS + c;

export type Biome = 'ocean' | 'jungle' | 'corrupt' | 'forest' | 'hallow' | 'crimson' | 'snow' | 'desert';

export function biome(x: number): Biome {
  if (x < -38.5 || x > 39.5) return 'ocean';
  if (x < -21) return 'jungle';
  if (x < -9.5) return 'corrupt';
  if (x < 5) return 'forest';
  if (x < 11) return 'hallow';
  if (x < 17.5) return 'crimson';
  if (x < 29) return 'snow';
  return 'desert';
}

export const SEA = 34.6;

/** x, y of the grass, half width */
export const ISLANDS: [number, number, number][] = [[17, 49, 6.2], [-21, 51.5, 4.6], [36, 52.5, 3]];

export function surface(x: number): number {
  const n = noise(x * 0.16, 3) * 1.4 + noise(x * 0.5, 9) * 0.5;
  if (x < -38.5) return 34.2 - Math.min(7, (-38.5 - x) * 1.25);
  if (x > 39.5) return 34.2 - Math.min(8, (x - 39.5) * 1.4);
  let h = 37 + n;
  // flat building ground around spawn
  const flat = Math.max(0, 1 - Math.max(0, Math.abs(x + 1.5) - 6) / 3);
  h = h * (1 - flat) + 37.4 * flat;
  if (x > 17.5 && x < 30) h += Math.max(0, 5.4 - Math.abs(x - 24) * 1.25) + noise(x * 0.9, 2) * 0.3;
  if (x > 29) h = 36.2 + Math.sin(x * 0.75) * 0.8 + n * 0.3;
  if (x > 32 && x < 39.5) h = 36.4;
  const edge = Math.min(1, (x + 38.5) / 3, (39.5 - x) / 3);
  return h * edge + 34.4 * (1 - edge);
}

const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, rough = 0.22) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + noise(x * 0.55, y * 0.55) * rough * 2;

/** Rooms of the dungeon: x0, y0, x1, y1. */
export const DUNGEON: [number, number, number, number][] = [
  [34, 29.4, 38, 33], [36.4, 24, 37.8, 29.4], [33, 21, 38, 24.4], [33, 16.6, 34.6, 21], [33, 13, 38, 16.6],
];
export const TEMPLE: [number, number, number, number][] = [[-35, 12.4, -30.5, 16.2], [-30.5, 12.4, -25.5, 14.8]];

export function makeLand(): Land {
  const r = mulberry(4211);
  const n = COLS * ROWS;
  const solid: string[] = new Array(n).fill('');
  const wall: string[] = new Array(n).fill('');
  const water: boolean[] = new Array(n).fill(false);
  const lava: boolean[] = new Array(n).fill(false);
  const lamps: Lamp[] = [];
  const torches: Land['torches'] = [];
  const top: number[] = [];

  for (let c = 0; c < COLS; c++) {
    const x = X(c);
    const h = surface(x);
    const b = biome(x);
    let first = -1;
    for (let row = ROWS - 1; row >= 0; row--) {
      const y = Y(row);
      const i = idx(c, row);
      if (y > h) {
        if (b === 'ocean' && y < SEA) water[i] = true;
        continue;
      }
      if (first < 0) first = row;
      const depth = first - row;
      // ragged borders between layers and biomes
      const jx = x + noise(x * 0.4, y * 0.4) * 1.6;
      const jy = y + noise(x * 0.3 + 7, y * 0.3) * 1.8;
      const bb = biome(jx);
      let m: string;
      let back: string;
      if (jy > 29.5) [m, back] = ['dirt', 'wdirt'];
      else if (jy > 9.6) [m, back] = [noise(x * 0.35 + 3, y * 0.35) > 0.38 ? 'dirt' : noise(x * 0.3, y * 0.3 + 9) < -0.5 ? 'clay' : 'stone', 'wstone'];
      else [m, back] = ['ash', 'whell'];
      if (jy > 23) {
        if (bb === 'jungle') [m, back] = ['mud', 'wjungle'];
        if (bb === 'corrupt') [m, back] = ['ebon', 'wcorrupt'];
        if (bb === 'hallow' && jy > 27) [m, back] = ['pearl', 'whallow'];
        if (bb === 'crimson') [m, back] = ['flesh', 'wcrimson'];
        if (bb === 'desert') [m, back] = [jy > 32 ? 'sand' : 'sandstone', 'wsand'];
      }
      if (bb === 'jungle' && jy > 9.6 && jy <= 23) [m, back] = ['mud', 'wjungle'];
      if (bb === 'snow' && jy > 17) [m, back] = [jy > 33 ? 'snow' : 'ice', 'wice'];
      if (bb === 'ocean' && depth < 5) [m, back] = ['sand', 'wsand'];
      if (depth === 0) m = ({ jungle: 'jgrass', corrupt: 'cgrass', forest: 'grass', hallow: 'hgrass', crimson: 'rgrass', snow: 'snow', desert: 'sand', ocean: 'sand' } as const)[b];
      else if (b === 'snow' && depth < 4) m = 'snow';

      // caves: winding tunnels and pockets, more of them further down
      const w1 = noise(x * 0.21, y * 0.34) + noise(x * 0.47 + 11, y * 0.6) * 0.45;
      const pocket = noise(x * 0.33 + 40, y * 0.42 + 8);
      let cave = depth > 4 && y > 10 && (Math.abs(w1) < (y > 29 ? 0.07 : 0.13) || pocket > 0.55);
      if (depth <= 4) cave = false;

      // the big halls
      if (inEllipse(x, y, -8, 17.5, 9, 4.6)) cave = true;
      if (inEllipse(x, y, 13, 16, 10.5, 4.2)) cave = true;
      if (inEllipse(x, y, 22.5, 26, 5.5, 3.4)) cave = true;
      if (inEllipse(x, y, -28, 23.5, 5, 3.6)) cave = true;
      if (inEllipse(x, y, -3, 27.5, 4, 2)) cave = true;
      // chasms of the corruption and the pits of the crimson
      for (const [px, deep, wd] of [[-18, 20, 1.3], [-12.5, 24, 1], [14.5, 28, 1.2]] as const) {
        if (Math.abs(x - px - noise(px, y * 0.4) * 0.9) < wd && y > deep) cave = true;
        if (inEllipse(x, y, px, deep, 2.3, 2)) cave = true;
      }
      // the underworld is one long open hall
      if (y > 2.6 + noise(x * 0.3, 1) * 0.9 && y < 9.4 + noise(x * 0.22, 5) * 1.6 + noise(x * 0.8, 6) * 0.5) cave = true;
      if (cave && back === 'wdirt' && y > h - 4.5) cave = false;

      // ores in small veins
      if (!cave && (m === 'stone' || m === 'dirt' || m === 'ebon' || m === 'ice' || m === 'ash')) {
        const v = noise(x * 1.15 + 80, y * 1.15);
        const v2 = noise(x * 1.1, y * 1.1 + 60);
        if (m === 'ash') {
          if (v > 0.3) m = 'hellstone';
        } else if (v > 0.66) m = y > 27 ? 'copper' : y > 18 ? 'iron' : 'gold';
        else if (v2 > 0.72) m = y > 22 ? 'iron' : 'diamond';
      }

      if (cave) wall[i] = back;
      else solid[i] = m;
      if (cave && y < 3.9) {
        lava[i] = true;
        wall[i] = 'whell';
      }
    }
    top[c] = first >= 0 ? Y(first) + S / 2 : Y0;
  }

  const set = (x: number, y: number, m: string, back?: string) => {
    const c = C(x);
    const row = R(y);
    if (c < 0 || c >= COLS || row < 0 || row >= ROWS) return;
    const i = idx(c, row);
    solid[i] = m;
    water[i] = false;
    lava[i] = false;
    if (back !== undefined) wall[i] = back;
  };
  const fill = (x0: number, y0: number, x1: number, y1: number, m: string, back?: string) => {
    for (let c = C(x0 + S / 2); c <= C(x1 - S / 2); c++) for (let row = R(y0 + S / 2); row <= R(y1 - S / 2); row++) set(X(c), Y(row), m, back);
  };

  // dungeon: blue brick round every room, the rooms joined
  for (const [x0, y0, x1, y1] of DUNGEON) fill(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 'brick', '');
  for (const [x0, y0, x1, y1] of DUNGEON) fill(x0, y0, x1, y1, '', 'wbrick');
  fill(35, 33, 36.4, 36.4, '', 'wbrick');
  fill(37, 29, 38, 29.4, '', 'wbrick');
  // jungle temple
  for (const [x0, y0, x1, y1] of TEMPLE) fill(x0 - 1.4, y0 - 1.4, x1 + 1.4, y1 + 1.4, 'temple', '');
  for (const [x0, y0, x1, y1] of TEMPLE) fill(x0, y0, x1, y1, '', 'wtemple');
  // bee hive with honey
  for (let x = -35; x < -23; x += S)
    for (let y = 18; y < 30; y += S)
      if (inEllipse(x, y, -33, 26, 3, 3.2, 0.1)) set(x, y, inEllipse(x, y, -33, 26, 1.9, 2.1, 0.1) ? '' : 'hive', 'whive');
  // water pools on cave floors
  for (const [cx, cy, rx] of [[-28, 21.2, 3.5], [-3, 26.2, 3], [22.5, 23.8, 4]] as const)
    for (let x = cx - rx; x <= cx + rx; x += S)
      for (let y = cy - 2; y < cy; y += S) {
        const i = idx(C(x), R(y));
        if (!solid[i] && wall[i]) water[i] = true;
      }
  // lava at the bottom of the great cavern
  for (let x = 4; x < 23; x += S)
    for (let y = 11; y < 13.6; y += S) {
      const i = idx(C(x), R(y));
      if (!solid[i] && wall[i] && x > 14) lava[i] = true;
    }
  // platform of rails through the cavern
  for (let x = 3.4; x < 22.8; x += S) if (!solid[idx(C(x), R(15.6))]) wall[idx(C(x), R(15.6))] ||= 'wstone';

  // floating islands on their beds of cloud
  for (const [cx, cy, rx] of ISLANDS)
    for (let x = cx - rx - 1; x <= cx + rx + 1; x += S)
      for (let y = cy - 4.2; y <= cy + 0.1; y += S) {
        const u = (x - cx) / rx;
        const deep = (1 - u * u) * 3.4 + noise(x * 0.9, cy) * 0.5;
        if (Math.abs(u) <= 1 && cy - y < deep) set(x, y, cy - y < S ? 'grass' : cy - y < deep - 1.2 ? 'dirt' : 'cloud');
        else if (((x - cx) / (rx + 1)) ** 2 + ((y - cy + 2.9) / 1.1) ** 2 < 1 + noise(x, y) * 0.3) set(x, y, 'cloud');
      }

  // ---- light
  const lamp = (x: number, y: number, rad: number, c: [number, number, number], k: number) => lamps.push({ x, y, r: rad, c, k });
  // torches: on walls in open cells, spread out
  for (let tries = 0; tries < 5000 && torches.length < 46; tries++) {
    const c = 2 + Math.floor(r() * (COLS - 4));
    const row = R(11) + Math.floor(r() * (R(33) - R(11)));
    const i = idx(c, row);
    if (solid[i] || water[i] || lava[i] || !wall[i] || wall[i] === 'wbrick' || wall[i] === 'wtemple') continue;
    if (!solid[idx(c, row - 1)] && !solid[idx(c, row - 2)]) continue;
    const x = X(c);
    const y = Y(row);
    if (torches.some((t) => (t.x - x) ** 2 + (t.y - y) ** 2 < 22)) continue;
    if (inEllipse(x, y, -8, 17.5, 9.5, 5, 0)) continue;
    torches.push({ x, y, c: '#ffb03a' });
  }
  for (const [x, y] of [[-4.6, 38.9], [-1, 38.9], [2.4, 38.9], [34, 31.8], [37.4, 31.8], [32, 23.2], [37, 23.2], [33, 15.2], [36, 15.2]] as const)
    torches.push({ x, y, c: y > 36 ? '#ffb03a' : '#7fe0ff' });
  for (const t of torches) lamp(t.x, t.y, t.c === '#ffb03a' ? 4.6 : 4, t.c === '#ffb03a' ? [1, 0.62, 0.22] : [0.35, 0.75, 1], 1.7);
  for (let x = -13; x <= -3; x += 3.3) lamp(x, 15, 5, [0.12, 0.32, 1], 1.5);
  for (let x = -44; x <= 44; x += 3.6) lamp(x, 3.6, 7.5, [1, 0.28, 0.05], 1.5);
  for (let x = 15; x <= 22; x += 3) lamp(x, 12.6, 5, [1, 0.35, 0.05], 1.6);
  lamp(-18, 20.5, 4.5, [0.7, 0.25, 1], 1.8);
  lamp(-12.5, 24, 3.5, [0.7, 0.25, 1], 1.5);
  lamp(14.5, 28, 4, [1, 0.12, 0.1], 1.6);
  lamp(-33, 26, 4, [1, 0.65, 0.05], 1.4);
  lamp(-30, 14, 4.5, [1, 0.6, 0.15], 1.4);
  lamp(9, 15, 4, [1, 0.3, 0.55], 1.2);

  return { solid, wall, water, lava, lamps, torches, top };
}

/** How much the lamps add to a cell. */
export function lightAt(lamps: Lamp[], x: number, y: number): [number, number, number] {
  let a = 0;
  let b = 0;
  let c = 0;
  for (const l of lamps) {
    const d2 = (x - l.x) ** 2 + (y - l.y) ** 2;
    if (d2 > l.r * l.r) continue;
    const f = (1 - Math.sqrt(d2) / l.r) ** 1.5 * l.k;
    a = Math.max(a, l.c[0] * f);
    b = Math.max(b, l.c[1] * f);
    c = Math.max(c, l.c[2] * f);
  }
  return [a, b, c];
}
