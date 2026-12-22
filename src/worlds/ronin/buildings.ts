/** Everything built in the three cities of the Bakumatsu years, and the ships that changed them. */
import { Kit, mulberry } from '../../engine/kit';

type P2 = [number, number];
const TILE = '#39414f';
const GOLD = '#d3a646';
const RED = '#b23a28';
const PLASTER = '#e9e2d2';
const BRICK = '#a4503a';
const STONE = '#cfc4ae';
const LIGHT = '#ffb45a';
const SLATE = '#4a5266';

/** Off on the overview map. */
let fine = true;
export const setDetail = (v: boolean): void => void (fine = v);

/** A sweeping roof up close, a plain hipped one from far away. */
export function eave(k: Kit, w: number, h: number, d: number, o: Parameters<Kit['eaves']>[3] = {}): Kit {
  return fine ? k.eaves(w, h, d, o) : k.roof(w, h, d, { c: o.c, x: o.x, y: o.y, z: o.z, hip: 0.5 });
}

// ------------------------------------------------------------------ Japan

/** White wall with a tiled cap along a to b. */
export function dobei(k: Kit, a: P2, b: P2, y: number, h = 0.3): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ry = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
  k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y, ry }, () => {
    k.box(len, h, 0.13, { c: PLASTER, ao: 0.15 });
    k.roof(len + 0.06, 0.12, 0.3, { c: TILE, y: h - 0.01 });
  });
}

/** Stone revetment along a to b, its foot in the water. */
export function ishigaki(k: Kit, a: P2, b: P2, y0: number, y1: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ry = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
  const r = mulberry(Math.round(a[0] * 31 + a[1] * 57) + 900);
  const tones = ['#8d8576', '#777064', '#9c9381', '#66605a'];
  k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry }, () => {
    k.box(len + 0.05, y1 - y0, 0.26, { y: y0, c: '#6d665c', top: 0.97 });
    if (!fine) return;
    const n = Math.max(2, Math.round(len / 0.34));
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) k.box((len / n) * (0.6 + r() * 0.35), ((y1 - y0) / 2) * 0.8, 0.05, { x: -len / 2 + ((i + 0.5 + j * 0.3) * len) / (n + 0.3), y: y0 + j * ((y1 - y0) / 2), z: 0.13, c: tones[Math.floor(r() * 4)]! });
  });
}

/** White turret of two or three floors, as on the corners of the shogun's castle. */
export function yagura(k: Kit, x: number, y: number, z: number, s: number, floors = 2, ry = 0): void {
  k.at({ x, y, z, s, ry }, () => {
    k.box(1.15, 0.3, 1.15, { c: '#7d766a', top: 0.9 });
    let h = 0.3;
    for (let i = 0; i < floors; i++) {
      const w = 0.95 - i * 0.2;
      k.box(w, 0.4, w * 0.9, { y: h, c: PLASTER }).box(w * 1.01, 0.09, w * 0.91, { y: h, c: '#3a302a', ao: 0 });
      for (const a of [0, 180]) k.at({ y: h, ry: a }, () => k.windows(w * 0.8, 0.2, 3, 1, { y: 0.16, z: w * 0.452, size: 0.07, glow: 0.8 }));
      eave(k, w * 1.45, 0.24, w * 1.38, { c: TILE, y: h + 0.38, curl: 0.09, ridge: i === floors - 1 ? 0.45 : 0.65 });
      h += 0.5;
    }
    for (const sx of [-1, 1]) k.box(0.05, 0.12, 0.05, { x: sx * 0.2, y: h + 0.08, c: GOLD, glow: 0.25 });
  });
}

/** Palace or temple hall with a big sweeping roof. */
export function hall(k: Kit, w: number, d: number, o: { roof?: string; wall?: string; wood?: string; tall?: number } = {}): void {
  const t = o.tall ?? 1;
  const h = 0.36 * t;
  k.box(w * 1.12, 0.1, d * 1.12, { c: '#8b857a' });
  k.box(w * 0.86, h, d * 0.72, { y: 0.1, c: o.wall ?? PLASTER });
  const n = fine ? Math.max(3, Math.round(w / 0.3)) : 0;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.box(0.05, h, 0.05, { x: -w * 0.45 + (i * w * 0.9) / (n - 1), y: 0.1, z: s * d * 0.4, c: o.wood ?? '#5a3626', ao: 0 });
  k.windows(w * 0.8, h * 0.8, Math.max(2, Math.round(w / 0.4)), 1, { y: 0.13, z: d * 0.362, size: 0.08 });
  eave(k, w * 1.34, 0.32 * t, d * 1.36, { c: o.roof ?? TILE, y: 0.08 + h, curl: 0.13, ridge: 0.6 });
  k.roof(w * 0.66, 0.27 * t, d * 0.62, { c: o.roof ?? TILE, y: 0.08 + h + 0.18 * t });
  k.box(w * 0.68, 0.06, 0.08, { y: 0.08 + h + 0.46 * t, c: '#2b2a30', ao: 0 });
}

export function pagoda5(wall = RED): Kit {
  const k = new Kit();
  k.box(1.25, 0.18, 1.25, { c: '#8b857a', top: 0.94 });
  let y = 0.18;
  for (let i = 0; i < 5; i++) {
    const s = 0.82 - i * 0.07;
    k.box(s * 0.72, 0.34, s * 0.72, { c: wall, y });
    for (const a of [0, 90, 180, 270]) k.at({ y, ry: a }, () => k.box(s * 0.22, 0.2, 0.012, { z: s * 0.362, y: 0.05, c: LIGHT, glow: 0.8, ao: 0 }));
    eave(k, s * 1.55, 0.2, s * 1.55, { c: TILE, y: y + 0.32, curl: s * 0.14, ridge: i === 4 ? 0.02 : 0.42 });
    y += 0.48;
  }
  k.cyl(0.018, 0.03, 0.8, { c: GOLD, y: y + 0.02, n: 5, glow: 0.3 });
  for (let i = 0; i < 5; i++) k.cyl(0.07, 0.07, 0.024, { c: GOLD, y: y + 0.2 + i * 0.1, n: 8, glow: 0.3 });
  return k;
}

/** Temple gate with the huge red paper lantern hanging in the middle. */
export function lanternGate(k: Kit): void {
  for (const s of [-1, 1]) {
    k.box(0.5, 0.75, 0.55, { x: s * 0.72, c: RED }).box(0.3, 0.42, 0.02, { x: s * 0.72, y: 0.14, z: 0.28, c: '#3a1c14', ao: 0 });
  }
  k.box(2.0, 0.22, 0.62, { y: 0.75, c: RED });
  eave(k, 2.6, 0.55, 1.25, { c: TILE, y: 0.95, curl: 0.18, ridge: 0.6 });
  k.ball(0.33, { n: fine ? 12 : 6, y: 0.14, z: 0.06, c: '#e0391f', glow: 0.75, squash: 1.1 });
  for (const y of [0.12, 0.8]) k.cyl(0.2, 0.2, 0.08, { y, z: 0.06, c: '#1f1a18', n: 10 });
}

/** Arched wooden bridge along x, ends at y = 0. */
export function archBridge(len: number, w: number, rise: number, o: { rail?: string; posts?: boolean } = {}): Kit {
  const k = new Kit();
  const n = fine ? 16 : 6;
  const y = (t: number) => Math.sin(t * Math.PI) * rise;
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const b = (i + 1) / n;
    const x0 = (a - 0.5) * len;
    const x1 = (b - 0.5) * len;
    k.beam([x0, y(a), 0], [x1, y(b), 0], 0.08, { c: '#7a5434' });
    k.box(len / n + 0.02, 0.07, w, { x: (x0 + x1) / 2, y: (y(a) + y(b)) / 2 - 0.02, rz: (Math.atan2(y(b) - y(a), x1 - x0) * 180) / Math.PI, c: i % 2 ? '#a07448' : '#8f6640', ao: 0 });
    for (const s of [-1, 1]) {
      k.beam([x0, y(a) + 0.24, (s * w) / 2], [x1, y(b) + 0.24, (s * w) / 2], 0.05, { c: o.rail ?? RED });
      if (i % 2 === 0) k.box(0.06, 0.3, 0.06, { x: x0, y: y(a), z: (s * w) / 2, c: o.rail ?? RED });
      if (o.posts && i % 4 === 0) k.ball(0.045, { x: x0, y: y(a) + 0.29, z: (s * w) / 2, c: GOLD, glow: 0.3, n: 6 });
    }
  }
  for (const t of [0.2, 0.4, 0.6, 0.8]) for (const s of [-1, 1]) k.box(0.1, y(t) + 0.7, 0.1, { x: (t - 0.5) * len, y: -0.7, z: (s * w) / 3, c: '#4c3524' });
  return k;
}

/** Two storey townhouse with a row of lanterns: teahouses of Gion and Yoshiwara. */
export function teahouse(k: Kit, x: number, y: number, z: number, ry: number, w = 0.9): void {
  k.at({ x, y, z, ry }, () => {
    if (!fine) {
      k.box(w, 0.7, 0.55, { c: '#6b3b2a' }).roof(w * 1.24, 0.3, 0.8, { c: TILE, y: 0.69 });
      return;
    }
    k.box(w, 0.34, 0.55, { c: '#6b3b2a' });
    k.windows(w * 0.9, 0.22, 4, 1, { y: 0.06, z: 0.281, size: 0.11, glow: 0.9 });
    eave(k, w * 1.2, 0.14, 0.82, { c: TILE, y: 0.33, ridge: 0.85 });
    k.box(w * 0.92, 0.3, 0.46, { y: 0.42, c: '#7c4630' });
    k.windows(w * 0.82, 0.2, 4, 1, { y: 0.47, z: 0.236, size: 0.1, glow: 0.9 });
    eave(k, w * 1.24, 0.3, 0.8, { c: TILE, y: 0.71, ridge: 0.7 });
    if (fine) for (let i = 0; i < 4; i++) k.ball(0.055, { x: -w * 0.42 + i * w * 0.28, y: 0.22, z: 0.4, c: '#ff5a32', glow: 1, n: 6, squash: 1.35 });
  });
}

export function torii(w: number): Kit {
  const k = new Kit(RED);
  const h = w * 0.95;
  for (const s of [1, -1]) k.cyl(w * 0.05, w * 0.065, h, { x: s * w * 0.38, n: 8 });
  k.box(w * 0.98, w * 0.065, w * 0.065, { y: h * 0.72 });
  k.box(w * 1.3, w * 0.085, w * 0.13, { y: h * 0.95 }).box(w * 1.4, w * 0.05, w * 0.17, { y: h * 1.04, c: '#2b2523' });
  return k;
}

/** Banner of the Mibu wolves: pale blue with the white zigzag along the lower edge. */
export function banner(k: Kit, x: number, y: number, z: number): void {
  k.at({ x, y, z }, () => {
    k.box(0.04, 1.3, 0.04, { c: '#4a3424' });
    k.box(0.46, 0.8, 0.03, { x: 0.25, y: 0.45, c: '#6fc0d8', ao: 0, glow: 0.12 });
    for (let i = 0; i < 4; i++) k.extrude([[-0.058, 0], [0.058, 0], [0, 0.16]], 0.04, { x: 0.08 + i * 0.115, y: 0.45, c: '#f4f1e6' });
  });
}

// ------------------------------------------------------------------ the West in Yokohama

/** Red brick house with stone bands, hipped slate roof and chimneys, front +z. */
export function brickHouse(wall = BRICK, floors = 2, w = 1.1, d = 0.7): Kit {
  const k = new Kit();
  const fh = 0.34;
  const h = floors * fh;
  k.box(w, h, d, { c: wall, ao: 0.2 });
  if (!fine) {
    k.roof(w * 1.1, 0.34, d * 1.14, { c: SLATE, y: h, hip: 0.35 });
    return k;
  }
  for (let i = 0; i <= floors; i++) k.box(w * 1.03, 0.045, d * 1.04, { y: Math.max(0, i * fh - 0.02), c: STONE, ao: 0 });
  for (let i = 0; i < floors; i++) for (const a of [0, 180]) k.at({ y: i * fh, ry: a }, () => {
    k.windows(w * 0.9, fh * 0.7, 4, 1, { y: fh * 0.2, z: d / 2 + 0.006, size: 0.085, glow: 0.75 });
  });
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) k.box(0.06, h, 0.06, { x, z, c: STONE, ao: 0.1 });
  k.roof(w * 1.1, 0.34, d * 1.14, { c: SLATE, y: h, hip: 0.35 });
  for (const x of [-w * 0.28, w * 0.3]) k.box(0.11, 0.3, 0.11, { x, y: h + 0.14, c: '#8a4030' }).box(0.14, 0.04, 0.14, { x, y: h + 0.44, c: STONE, ao: 0 });
  return k;
}

/** Church with a tower and a sharp spire, the door faces +z. */
export function church(): Kit {
  const k = new Kit();
  k.box(1.2, 0.85, 2.1, { c: PLASTER, z: -0.4 });
  k.at({ y: 0.85, z: -0.4, ry: 90 }, () => k.roof(2.2, 0.7, 1.34, { c: SLATE }));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.02, 0.42, 0.14, { x: s * 0.606, y: 0.22, z: -1.2 + i * 0.45, c: '#ffd58a', glow: 0.85, ao: 0 });
  k.box(0.72, 1.9, 0.72, { c: PLASTER, z: 0.85 });
  for (const y of [0.85, 1.9]) k.box(0.82, 0.07, 0.82, { y, z: 0.85, c: BRICK, ao: 0 });
  k.box(0.26, 0.42, 0.02, { z: 1.22, c: '#4a2a1c', ao: 0 });
  k.ball(0.13, { y: 1.1, z: 1.2, c: '#ffd58a', glow: 1, squash: 1, n: 10 });
  for (const a of [0, 90, 180, 270]) k.at({ z: 0.85, ry: a }, () => k.box(0.16, 0.34, 0.02, { y: 1.45, z: 0.365, c: '#2a2630', ao: 0 }));
  k.spire(0.54, 1.7, 8, { c: SLATE, y: 1.97, z: 0.85 });
  k.box(0.04, 0.36, 0.04, { y: 3.6, z: 0.85, c: GOLD, glow: 0.5 }).box(0.2, 0.04, 0.04, { y: 3.8, z: 0.85, c: GOLD, glow: 0.5 });
  return k;
}

/** Trading house with a veranda on two floors, the style of the foreign settlement. */
export function mansion(wall = '#efe6d4', roof = '#8a4438'): Kit {
  const k = new Kit();
  k.box(2.0, 0.1, 1.3, { c: STONE });
  k.box(1.7, 0.95, 0.85, { y: 0.1, c: wall, z: -0.1 });
  for (let f = 0; f < 2; f++) {
    k.windows(1.55, 0.3, 6, 1, { y: 0.18 + f * 0.47, z: 0.331, size: 0.1, glow: 0.8 });
    k.box(1.94, 0.05, 1.2, { y: 0.52 + f * 0.47, c: wall, ao: 0 });
    if (fine) for (let i = 0; i < 9; i++) k.box(0.035, 0.42, 0.035, { x: -0.92 + i * 0.23, y: 0.1 + f * 0.47, z: 0.55, c: '#ffffff', ao: 0 });
  }
  k.roof(2.1, 0.42, 1.36, { c: roof, y: 1.04, hip: 0.4 });
  k.box(0.035, 0.7, 0.035, { x: 0.7, y: 1.2, c: '#d8d0c0' }).box(0.34, 0.22, 0.02, { x: 0.88, y: 1.66, c: RED, ao: 0 });
  return k;
}

/** Gas lamp on an iron post. */
export function gaslamp(): Kit {
  const k = new Kit('#242630');
  k.cyl(0.018, 0.028, 0.55, { n: 5 });
  k.box(0.1, 0.13, 0.1, { y: 0.55, c: '#ffd27a', glow: 1, ao: 0 }).spire(0.09, 0.08, 4, { y: 0.68 });
  return k;
}

export function lighthouse(): Kit {
  const k = new Kit();
  k.cyl(0.42, 0.55, 0.2, { c: STONE, n: 8, smooth: false });
  k.cyl(0.22, 0.34, 1.6, { c: '#f1ece0', n: 8, smooth: false, y: 0.2 });
  k.cyl(0.3, 0.3, 0.07, { y: 1.8, c: '#2a2a32', n: 8 }).cyl(0.17, 0.17, 0.3, { y: 1.87, c: '#ffe2a0', glow: 1, n: 8 }).cone(0.26, 0.26, { y: 2.17, c: RED, n: 8 });
  return k;
}

/**
 * A black steam frigate, bow towards +z, about five units long at scale 1: tarred hull with a row of gun
 * ports, paddle wheel amidships, two funnels' worth of soot and three masts with furled canvas.
 */
export function kurofune(): Kit {
  const k = new Kit('#17151a');
  const hull: [number, number][] = [[-2.3, 0.95], [-2.15, 0.1], [-1.6, -0.1], [1.8, -0.1], [2.25, 0.3], [2.75, 0.95], [1.9, 0.82], [-1.5, 0.82]];
  k.extrude(hull, 1.05, { ry: -90, c: '#1b181d' });
  k.box(1.07, 0.1, 4.0, { y: 0.02, c: '#8c2a20', ao: 0 });
  k.box(1.1, 0.07, 4.05, { y: 0.62, c: '#d8cdb4', ao: 0 });
  k.box(0.95, 0.06, 3.6, { y: 0.8, c: '#6d5440' });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const z = -1.85 + i * 0.32;
      if (Math.abs(z) > 0.55) k.box(0.03, 0.11, 0.13, { x: s * 0.535, y: 0.42, z, c: i % 3 ? '#050406' : '#ffb45a', glow: i % 3 ? 0 : 0.8, ao: 0 });
    }
    // paddle box
    k.at({ x: s * 0.66, z: 0.05 }, () => {
      k.extrude([[-0.66, 0.3], [-0.6, 0.66], [-0.34, 0.94], [0, 1.04], [0.34, 0.94], [0.6, 0.66], [0.66, 0.3]], 0.32, { ry: 90, c: '#26222a' });
      if (fine) for (let j = 0; j < 7; j++) {
        const a = 0.35 + j * 0.41;
        k.beam([s * 0.17, 0.32, 0], [s * 0.17, 0.32 + Math.sin(a) * 0.62, Math.cos(a) * 0.55], 0.035, { c: '#c9a24a' });
      }
    });
  }
  k.box(1.4, 0.07, 0.3, { y: 1.04, z: 0.05, c: '#3a3038' });
  k.cyl(0.19, 0.21, 1.3, { y: 0.82, z: -0.42, c: '#141216', n: 10 }).cyl(0.215, 0.215, 0.14, { y: 1.86, z: -0.42, c: '#8c2a20', n: 10 });
  for (const [z, h] of [[1.45, 2.5], [0.45, 2.95], [-1.35, 2.3]] as const) {
    k.cyl(0.028, 0.05, h, { y: 0.8, z, c: '#3b2b20', n: 5 });
    for (const [f, w] of [[0.55, 1.5], [0.82, 1.05]] as const) {
      k.box(w, 0.035, 0.035, { y: 0.8 + h * f, z, c: '#3b2b20', ao: 0 });
      k.box(w * 0.9, 0.09, 0.09, { y: 0.8 + h * f - 0.09, z, c: '#c9bea4' });
    }
  }
  k.beam([0, 0.95, 2.5], [0, 1.35, 3.35], 0.05, { c: '#3b2b20' });
  k.beam([0, 1.35, 3.35], [0, 3.6, 1.45], 0.012, { c: '#15120f' }).beam([0, 3.6, 1.45], [0, 3.75, 0.45], 0.012, { c: '#15120f' }).beam([0, 3.75, 0.45], [0, 3.1, -1.35], 0.012, { c: '#15120f' }).beam([0, 3.1, -1.35], [0, 1.0, -2.3], 0.012, { c: '#15120f' });
  k.box(0.02, 0.34, 0.55, { y: 1.5, z: -2.3, c: '#e8e0cc', ao: 0 }).box(0.03, 0.12, 0.12, { y: 1.6, z: -2.28, c: RED, ao: 0 });
  return k;
}

/** Small boat with one square sail. */
export function skiff(sail: string): Kit {
  const k = new Kit('#6b4a30');
  k.extrude([[-0.62, 0.2], [-0.42, 0], [0.42, 0], [0.72, 0.26], [0.4, 0.18], [-0.45, 0.18]], 0.3, { ry: -90 });
  k.box(0.035, 0.8, 0.035, { y: 0.15, c: '#3d2b1c' }).box(0.5, 0.48, 0.025, { y: 0.4, c: sail, ao: 0.1 });
  k.box(0.09, 0.09, 0.09, { y: 0.24, z: -0.45, c: LIGHT, glow: 1 });
  return k;
}

/** The back glider with its rider: a wide wing of red cloth on dark ribs, flies towards +z. */
export function glider(): Kit {
  const k = new Kit('#2a2228');
  for (const s of [-1, 1]) {
    const tip: [number, number, number] = [s * 1.55, 0.12, -0.35];
    const nose: [number, number, number] = [0, 0.3, 0.45];
    const tail: [number, number, number] = [0, 0.22, -0.55];
    const mid: [number, number, number] = [s * 0.8, 0.24, -0.72];
    k.face(s > 0 ? [nose, tail, mid, tip] : [nose, tip, mid, tail], { c: '#c8452f', ao: 0 });
    k.face(s > 0 ? [nose, tip, mid, tail] : [nose, tail, mid, tip], { c: '#8e2c22', ao: 0 });
    k.beam(nose, tip, 0.06, { c: '#1d1718' }).beam([0, 0.25, -0.1], mid, 0.035, { c: '#1d1718' }).beam([0, 0.25, -0.1], tip, 0.035, { c: '#1d1718' });
  }
  k.box(0.2, 0.2, 0.46, { y: -0.12, z: -0.08, c: '#24304c' }).ball(0.11, { y: -0.02, z: 0.22, c: '#1d1718', n: 8 });
  for (const s of [-1, 1]) k.beam([s * 0.07, -0.06, -0.3], [s * 0.12, -0.16, -0.66], 0.07, { c: '#1d2236' }).beam([s * 0.1, 0.0, 0.05], [s * 0.3, 0.2, 0.05], 0.045, { c: '#24304c' });
  return k;
}

/** Narrow townhouse with its ridge along the street: tile roof, dark lattice below, plaster above. */
export function machiya(roof: string, wall: string, two: boolean): Kit {
  const k = new Kit();
  const h = two ? 0.46 : 0.3;
  if (!fine) {
    // from far away one long roof stands for a whole stretch of the street
    k.roof(3.05, 0.28 + h, 0.85, { c: roof });
    return k;
  }
  k.box(0.7, h, 0.5, { c: wall, ao: 0.25 });
  k.box(0.71, 0.17, 0.51, { c: '#50362a', ao: 0.1 });
  k.windows(0.6, 0.14, 3, 1, { y: 0.02, z: 0.262, size: 0.08, glow: 0.65 });
  if (two) {
    k.box(0.76, 0.035, 0.66, { y: 0.2, c: roof, ao: 0 });
    k.windows(0.56, 0.14, 2, 1, { y: 0.27, z: 0.258, size: 0.07, glow: 0.5 });
  }
  k.roof(0.77, 0.24, 0.68, { c: roof, y: h - 0.01 });
  k.box(0.77, 0.035, 0.06, { y: h + 0.21, c: '#23262f', ao: 0 });
  return k;
}
