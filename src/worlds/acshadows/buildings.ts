/** Castles, halls and gates of the Sengoku age, all modelled for this map. */
import { Kit, mulberry } from '../../engine/kit';

type P2 = [number, number];
const TILE = '#353c46';
const GOLD = '#d9a93c';
const RED = '#b8321f';
const PLASTER = '#e7e0d0';
const LACQUER = '#221d1d';
const LIGHT = '#ffb45a';

/** Off on the overview map: single stones, loopholes and posts are left out there. */
let fine = true;
export const setDetail = (v: boolean): void => void (fine = v);

/** A sweeping roof up close, a plain hipped one from far away. */
export function eave(k: Kit, w: number, h: number, d: number, o: Parameters<Kit['eaves']>[3] = {}): Kit {
  return fine ? k.eaves(w, h, d, o) : k.roof(w, h, d, { c: o.c, x: o.x, y: o.y, z: o.z, hip: 0.5 });
}

/** Sloped dry-stone base with single stones standing proud of the faces. */
export function stoneBase(k: Kit, w: number, d: number, h: number, y = 0, seed = 3): void {
  const r = mulberry(seed * 77);
  const top = 0.86;
  k.box(w, h, d, { y, c: '#6f685c', top, ao: 0.2 });
  const tones = ['#8d8576', '#7a7265', '#9a917f', '#655e53', '#a59a86'];
  const rows = fine ? Math.max(2, Math.round(h / 0.24)) : 0;
  for (let j = 0; j < rows; j++) {
    const v = (j + 0.5) / rows;
    const f = 1 - (1 - top) * v;
    const sh = (h / rows) * 0.86;
    for (const [len, off, ry] of [[w, d, 0], [w, d, 180], [d, w, 90], [d, w, 270]] as const) {
      const n = Math.max(2, Math.round(len / 0.36));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 + (j % 2) * 0.3 - 0.15) / n - 0.5;
        k.at({ y: y + j * (h / rows), ry }, () => k.box((len / n) * f * (0.7 + r() * 0.25), sh, 0.07, { x: u * len * f, z: (off / 2) * f - 0.012, c: tones[Math.floor(r() * tones.length)]!, ao: 0.25 }));
      }
    }
  }
}

/** White plaster wall with a tiled cap and loopholes, from a to b. */
export function tiledWall(k: Kit, a: P2, b: P2, y: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ry = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
  k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y, ry }, () => {
    k.box(len, 0.3, 0.14, { c: PLASTER, ao: 0.15 });
    k.roof(len + 0.06, 0.13, 0.32, { c: TILE, y: 0.29 });
    const n = fine ? Math.floor(len / 0.4) : 0;
    for (let i = 0; i < n; i++) k.box(0.07, 0.08, 0.15, { x: -len / 2 + ((i + 0.5) * len) / n, y: 0.12, c: '#2b2523', ao: 0 });
  });
}

/** Two storey corner tower. */
export function yagura(k: Kit, x: number, y: number, z: number, s: number): void {
  k.at({ x, y, z, s }, () => {
    k.box(0.85, 0.45, 0.85, { c: PLASTER }).box(0.86, 0.14, 0.86, { c: LACQUER, ao: 0 });
    eave(k, 1.25, 0.26, 1.25, { c: TILE, y: 0.43 });
    k.box(0.58, 0.34, 0.58, { c: PLASTER, y: 0.6 });
    for (const a of [0, 90, 180, 270]) k.at({ ry: a }, () => k.box(0.24, 0.1, 0.02, { y: 0.74, z: 0.295, c: LIGHT, glow: 0.8, ao: 0 }));
    eave(k, 0.95, 0.32, 0.95, { c: TILE, y: 0.92 });
    k.box(0.22, 0.05, 0.05, { y: 1.23, c: GOLD, glow: 0.2 });
  });
}

/** Gate with a room above, front +z. */
export function gatehouse(k: Kit, w: number): void {
  for (const s of [-1, 1]) k.box(w * 0.22, 0.55, 0.45, { x: s * w * 0.4, c: PLASTER });
  k.box(w * 0.58, 0.44, 0.2, { c: '#4a2c1c' });
  for (const x of [-0.2, 0, 0.2]) k.box(0.03, 0.44, 0.03, { x: x * w, z: 0.11, c: '#211713', ao: 0 });
  k.box(w, 0.34, 0.5, { y: 0.52, c: PLASTER });
  k.windows(w * 0.8, 0.26, 5, 1, { y: 0.56, z: 0.256, size: w * 0.05 });
  eave(k, w * 1.3, 0.36, 0.9, { c: TILE, y: 0.85 });
}

/** Temple or palace hall with a sweeping roof. */
export function hall(k: Kit, w: number, d: number, o: { roof?: string; wall?: string; tall?: number } = {}): void {
  const t = o.tall ?? 1;
  const h = 0.36 * t;
  k.box(w * 1.12, 0.1, d * 1.12, { c: '#8b857a' });
  k.box(w * 0.86, h, d * 0.72, { y: 0.1, c: o.wall ?? '#e3dac6' });
  for (const s of [-1, 1]) {
    const n = fine ? Math.max(3, Math.round(w / 0.3)) : 0;
    for (let i = 0; i < n; i++) k.box(0.05, h, 0.05, { x: -w * 0.45 + (i * w * 0.9) / (n - 1), y: 0.1, z: s * d * 0.4, c: '#7a2e1e', ao: 0 });
  }
  k.windows(w * 0.8, h * 0.8, Math.max(2, Math.round(w / 0.4)), 1, { y: 0.13, z: d * 0.362, size: 0.07 });
  eave(k, w * 1.34, 0.3 * t, d * 1.34, { c: o.roof ?? TILE, y: 0.08 + h, curl: 0.12, ridge: 0.6 });
  k.roof(w * 0.66, 0.26 * t, d * 0.62, { c: o.roof ?? TILE, y: 0.08 + h + 0.17 * t });
  k.box(w * 0.68, 0.06, 0.08, { y: 0.08 + h + 0.43 * t, c: '#2b2a2c', ao: 0 });
  for (const s of [-1, 1]) k.box(0.07, 0.15, 0.07, { x: s * w * 0.33, y: 0.08 + h + 0.43 * t, c: GOLD, glow: 0.2 });
}

/** Five storey pagoda with deep eaves. */
export function pagoda5(wall = '#a8452c'): Kit {
  const k = new Kit();
  k.box(1.25, 0.18, 1.25, { c: '#8b857a', top: 0.94 });
  let y = 0.18;
  for (let i = 0; i < 5; i++) {
    const s = 0.82 - i * 0.075;
    k.box(s * 0.72, 0.32, s * 0.72, { c: wall, y });
    for (const a of [0, 90, 180, 270]) k.at({ y, ry: a }, () => k.box(s * 0.2, 0.19, 0.012, { z: s * 0.362, y: 0.05, c: LIGHT, glow: 0.7, ao: 0 }));
    eave(k, s * 1.55, 0.2, s * 1.55, { c: TILE, y: y + 0.3, curl: s * 0.14, ridge: i === 4 ? 0.02 : 0.42 });
    y += 0.46;
  }
  k.cyl(0.018, 0.03, 0.75, { c: GOLD, y: y + 0.02, n: 5, glow: 0.25 });
  for (let i = 0; i < 5; i++) k.cyl(0.065, 0.065, 0.022, { c: GOLD, y: y + 0.2 + i * 0.09, n: 8, glow: 0.25 });
  return k;
}

/** A gable set on a roof face, with gilt barge boards. Faces +z. */
function gable(k: Kit, w: number, h: number, depth: number, wall: string, trim: string): void {
  k.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], depth, { c: wall, z: -depth / 2 });
  for (const s of [-1, 1]) {
    k.beam([s * w * 0.6, -h * 0.08, 0.04], [0, h * 1.1, 0.04], h * 0.2, { c: TILE });
    k.beam([s * w * 0.56, -h * 0.05, 0.1], [0, h * 1.03, 0.1], h * 0.07, { c: trim, glow: 0.2 });
    k.beam([s * w * 0.6, -h * 0.08, -depth], [0, h * 1.1, -depth], h * 0.2, { c: TILE });
    k.beam([s * w * 0.6, -h * 0.08, -depth / 2], [0, h * 1.1, -depth / 2], h * 0.24, { c: TILE });
  }
  k.box(w * 0.08, h * 0.22, 0.03, { y: h * 0.52, z: 0.02, c: trim, glow: 0.2 });
}

/** Curved roof of one castle storey with a gilt eave line. */
function storeyRoof(k: Kit, w: number, d: number, h: number, y: number): void {
  eave(k, w, h, d, { c: TILE, y, curl: h * 0.5, ridge: 0.62 });
  for (const s of [-1, 1]) {
    k.box(w * 0.98, 0.035, 0.035, { y: y + 0.01, z: (s * d) / 2, c: GOLD, glow: 0.2, ao: 0 });
    k.box(0.035, 0.035, d * 0.98, { y: y + 0.01, x: (s * w) / 2, c: GOLD, glow: 0.2, ao: 0 });
  }
}

/**
 * Azuchi: seven floors on a tall stone base. Five dark and white floors under grey tiles, then the
 * eight sided vermilion floor and on top the square golden room with the two golden fish.
 */
export function azuchi(): Kit {
  const k = new Kit();
  stoneBase(k, 4.3, 3.9, 1.5, 0, 2);
  let y = 1.5;
  const floors: [number, number, number, string][] = [
    [3.45, 3.05, 0.78, LACQUER],
    [3.1, 2.7, 0.66, PLASTER],
    [2.65, 2.3, 0.66, LACQUER],
    [2.2, 1.9, 0.6, PLASTER],
    [1.85, 1.6, 0.54, LACQUER],
  ];
  floors.forEach(([w, d, h, c], i) => {
    k.box(w, h, d, { y, c, ao: 0.2 });
    k.box(w * 1.008, h * 0.16, d * 1.008, { y: y + h * 0.04, c: c === LACQUER ? '#8a2b1e' : LACQUER, ao: 0 });
    const n = 7 - i;
    for (const [ww, dd, a] of [[w, d, 0], [w, d, 180], [d, w, 90], [d, w, 270]] as const)
      k.at({ y, ry: a }, () => k.windows(ww * 0.84, h * 0.5, Math.max(3, n - (ww < w ? 1 : 0)), 1, { y: h * 0.28, z: dd / 2 + 0.008, size: 0.09, glow: 0.75 }));
    storeyRoof(k, w * 1.3, d * 1.3, 0.34 - i * 0.012, y + h - 0.02);
    // gables alternate between the long and the short sides
    const long = i % 2 === 0;
    if (i < 4)
      for (const s of [0, 180])
        k.at({ y: y + h + 0.03, ry: long ? s : s + 90 }, () =>
          k.at({ z: (long ? d : w) * 0.625 }, () => gable(k, (long ? w : d) * 0.42, 0.44 - i * 0.04, 0.55, PLASTER, GOLD)));
    y += h + 0.2;
  });
  // the eight sided floor
  y += 0.06;
  k.cyl(1.0, 1.0, 0.1, { y: y - 0.06, n: 8, c: LACQUER, smooth: false, ry: 22.5 });
  k.cyl(0.8, 0.8, 0.74, { y, n: 8, c: RED, smooth: false, ry: 22.5, ao: 0.15, glow: 0.08 });
  k.ring(8, 0.742, (q) => {
    q.box(0.24, 0.36, 0.03, { y: y + 0.2, c: GOLD, glow: 0.3, ao: 0 });
    q.box(0.15, 0.27, 0.02, { y: y + 0.24, z: 0.022, c: LIGHT, glow: 0.9, ao: 0 });
  });
  if (fine) k.ring(24, 0.98, (q) => q.box(0.03, 0.2, 0.03, { y: y + 0.02, c: RED, ao: 0 }));
  k.ring(8, 0.905, (q) => q.box(0.77, 0.04, 0.045, { y: y + 0.22, c: GOLD, glow: 0.2, ao: 0 }), 22.5);
  k.lathe([[1.42, 0.0], [1.08, 0.08], [0.82, 0.24], [0.6, 0.38]], { y: y + 0.72, n: 8, c: TILE, smooth: false, ry: 22.5, ao: 0 });
  k.lathe([[1.44, -0.02], [1.43, 0.035]], { y: y + 0.72, n: 8, c: GOLD, smooth: false, ry: 22.5, open: true, glow: 0.25 });
  y += 1.08;
  // the golden room
  k.box(1.22, 0.07, 1.22, { y, c: LACQUER, ao: 0 });
  k.box(0.92, 0.66, 0.92, { y: y + 0.07, c: GOLD, ao: 0.12, glow: 0.28 });
  for (const a of [0, 90, 180, 270])
    k.at({ y: y + 0.07, ry: a }, () => {
      for (const x of [-0.42, -0.15, 0.15, 0.42]) k.box(0.05, 0.66, 0.04, { x, z: 0.462, c: LACQUER, ao: 0 });
      k.box(0.22, 0.34, 0.015, { y: 0.14, z: 0.464, c: '#ffd58a', glow: 1, ao: 0 });
      k.box(1.16, 0.035, 0.035, { y: 0.2, z: 0.58, c: RED, ao: 0 });
      if (fine) for (const x of [-0.56, -0.28, 0, 0.28, 0.56]) k.box(0.028, 0.2, 0.028, { x, z: 0.58, c: RED, ao: 0 });
    });
  storeyRoof(k, 1.65, 1.65, 0.3, y + 0.72);
  k.roof(1.0, 0.42, 0.9, { c: TILE, y: y + 0.9 });
  for (const s of [0, 180]) k.at({ y: y + 0.92, ry: s + 90 }, () => k.at({ z: 0.5 }, () => gable(k, 0.62, 0.34, 0.1, GOLD, GOLD)));
  k.box(1.06, 0.08, 0.1, { y: y + 1.3, c: GOLD, glow: 0.3 });
  for (const s of [-1, 1])
    k.tube([[s * 0.46, y + 1.34, 0], [s * 0.54, y + 1.5, 0], [s * 0.5, y + 1.68, 0], [s * 0.38, y + 1.76, 0]], (t) => 0.085 * (1 - t * 0.75), { c: GOLD, glow: 0.55, n: 5 });
  return k;
}

/** The white castle of Harima: a great keep, two small ones and layered white walls. */
export function himeji(): Kit {
  const k = new Kit();
  const white = '#f6f1e4';
  const roof = '#78869a';
  stoneBase(k, 6, 4.8, 0.55, -0.05, 8);
  tiledWall(k, [-2.75, 2.2], [2.75, 2.2], 0.5);
  tiledWall(k, [2.75, -2.2], [-2.75, -2.2], 0.5);
  tiledWall(k, [-2.75, -2.2], [-2.75, 2.2], 0.5);
  tiledWall(k, [2.75, 2.2], [2.75, -2.2], 0.5);
  yagura(k, 2.75, 0.5, 2.2, 0.75);
  yagura(k, -2.75, 0.5, -2.2, 0.75);
  k.at({ x: -0.6, z: 2.2, y: 0.5 }, () => gatehouse(k, 1.1));
  const keep = (x: number, z: number, s: number, floors: number, base: number) => {
    k.at({ x, z, y: 0.45, s }, () => {
      stoneBase(k, 2.5, 2.1, base, 0, 4);
      let y = base;
      for (let i = 0; i < floors; i++) {
        const w = 2.05 - i * (1.2 / floors);
        const d = w * 0.8;
        const h = 0.64 - i * 0.03;
        k.box(w, h, d, { y, c: white, ao: 0.2 });
        for (const a of [0, 180]) k.at({ y, ry: a }, () => k.windows(w * 0.82, h * 0.5, 6 - i, 1, { y: h * 0.3, z: d / 2 + 0.008, size: 0.07, glow: 0.7 }));
        eave(k, w * 1.25, 0.2, d * 1.28, { c: roof, y: y + h - 0.02, curl: 0.11, ridge: i === floors - 1 ? 0.5 : 0.62 });
        k.box(w * 1.24, 0.045, 0.045, { y: y + h - 0.01, z: (d * 1.28) / 2, c: white, ao: 0 });
        if (i % 2 === 0 && i < floors - 1) for (const a of [0, 180]) k.at({ y: y + h + 0.02, ry: a }, () => k.at({ z: d * 0.66 }, () => gable(k, w * 0.46, 0.34, 0.4, white, white)));
        if (i % 2 === 1 && i < floors - 1) for (const a of [90, 270]) k.at({ y: y + h + 0.02, ry: a }, () => k.at({ z: w * 0.64 }, () => gable(k, d * 0.44, 0.3, 0.35, white, white)));
        y += h + 0.13;
      }
      k.roof((2.05 - (floors - 1) * (1.2 / floors)) * 0.7, 0.3, 0.5, { c: roof, y: y + 0.02 });
      for (const sx of [-1, 1]) k.tube([[sx * 0.3, y + 0.3, 0], [sx * 0.36, y + 0.45, 0], [sx * 0.28, y + 0.54, 0]], 0.04, { c: GOLD, glow: 0.3, n: 4 });
    });
  };
  keep(0.35, -0.3, 1.25, 5, 0.9);
  keep(-1.75, 0.5, 0.75, 3, 0.7);
  keep(2.0, 0.55, 0.62, 3, 0.55);
  return k;
}

/** Farmhouse with a steep thatched roof. */
export function minka(k: Kit, x: number, y: number, z: number, ry: number): void {
  k.at({ x, y, z, ry }, () => {
    k.box(0.78, 0.36, 0.52, { c: '#e2d8c2' }).box(0.79, 0.1, 0.53, { c: '#4a3424', ao: 0 });
    for (const px of [-0.38, -0.13, 0.13, 0.38]) k.box(0.04, 0.36, 0.02, { x: px, z: 0.265, c: '#4a3424', ao: 0 });
    k.roof(1.02, 0.4, 0.82, { c: '#6e5a3e', y: 0.33, hip: 0.3 });
    k.box(0.6, 0.07, 0.1, { y: 0.71, c: '#2e2118' });
    for (const px of [-0.2, 0, 0.2]) k.box(0.03, 0.05, 0.18, { x: px, y: 0.76, c: '#2e2118', ao: 0 });
    for (const px of [-0.25, 0.25]) k.box(0.13, 0.15, 0.01, { x: px, y: 0.11, z: 0.268, c: LIGHT, glow: 0.8, ao: 0 });
  });
}

export function torii(w: number): Kit {
  const k = new Kit(RED);
  const h = w * 0.95;
  for (const s of [1, -1]) k.cyl(w * 0.05, w * 0.065, h, { x: s * w * 0.38, n: 8 }).cyl(w * 0.078, w * 0.088, w * 0.11, { x: s * w * 0.38, c: '#2b2523', n: 8 });
  k.box(w * 0.98, w * 0.065, w * 0.065, { y: h * 0.72 });
  k.box(w * 0.07, h * 0.2, w * 0.04, { y: h * 0.77 });
  k.extrude([[-0.62 * w, 0.1 * w], [-0.56 * w, 0], [0.56 * w, 0], [0.62 * w, 0.1 * w], [0.3 * w, 0.06 * w], [-0.3 * w, 0.06 * w]], w * 0.11, { y: h * 0.95 });
  k.extrude([[-0.69 * w, 0.085 * w], [-0.63 * w, 0], [-0.3 * w, -0.025 * w], [0.3 * w, -0.025 * w], [0.63 * w, 0], [0.69 * w, 0.085 * w], [0.3 * w, 0.038 * w], [-0.3 * w, 0.038 * w]], w * 0.16, { y: h * 1.045, c: '#2b2523' });
  return k;
}
