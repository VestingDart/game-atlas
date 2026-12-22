/** Everything that stands, hangs or grows in the block world: trees, houses, chests, mushrooms, torches, clouds. */
import type { WorldCtx } from '../../engine/world';
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import { biome, C, COLS, idx, ISLANDS, R, ROWS, S, X, Y, type Land } from './land';
import { FRONT, Z } from './depth';

/** edge of the small blocks that trees and furniture are made of */
const V = 0.44;

/** Top of the first block below (x, y). */
export function floor(land: Land, x: number, y: number): number {
  const c = Math.max(0, Math.min(COLS - 1, C(x)));
  for (let r = Math.min(ROWS - 1, R(y)); r >= 0; r--) if (land.solid[idx(c, r)]) return Y(r) + S / 2;
  return 1;
}
/** Underside of the first block above (x, y). */
function ceiling(land: Land, x: number, y: number): number {
  const c = Math.max(0, Math.min(COLS - 1, C(x)));
  for (let r = R(y); r < ROWS; r++) if (land.solid[idx(c, r)]) return Y(r) - S / 2;
  return 99;
}

const cube = (k: Kit, x: number, y: number, z: number, c: string, w = V, h = V, d = V, glow = 0) => k.box(w, h, d, { c, x, y, z, glow, ao: 0.08 });

/** A leafy clump out of small blocks, three tones, lighter towards the top. */
function clump(k: Kit, x: number, y: number, z: number, rx: number, ry: number, tones: string[], r: () => number, glow = 0): void {
  const nx = Math.round(rx / V);
  const ny = Math.round(ry / V);
  const nz = Math.max(1, nx - 2);
  for (let i = -nx; i <= nx; i++)
    for (let j = -ny; j <= ny; j++)
      for (let l = -nz; l <= nz; l++) {
        const d = (i / (nx + 0.4)) ** 2 + (j / (ny + 0.4)) ** 2 + (l / (nz + 0.6)) ** 2;
        if (d > 1.05 || d < 0.35) continue;
        const t = j / ny + (r() - 0.5) * 0.9;
        cube(k, x + i * V, y + j * V, z + l * V, tones[t > 0.35 ? 2 : t > -0.35 ? 1 : 0]!, V, V, V, glow);
      }
}

interface TreeKind {
  trunk: string;
  leaves: string[];
}
const TREES: Record<string, TreeKind> = {
  forest: { trunk: '#8a5a34', leaves: ['#1f6e2c', '#35a03a', '#62c846'] },
  jungle: { trunk: '#76583c', leaves: ['#24641c', '#44981e', '#86d028'] },
  corrupt: { trunk: '#54406a', leaves: ['#3c2a5c', '#5c3c8c', '#8c64c4'] },
  crimson: { trunk: '#8a5048', leaves: ['#6c1c20', '#a82a2a', '#de4a3c'] },
  snow: { trunk: '#6e503c', leaves: ['#2c5c5c', '#4c8880', '#e4f0f8'] },
};

function tree(k: Kit, x: number, y: number, z: number, h: number, kind: TreeKind, r: () => number, wide = 1): void {
  for (let j = 0; j * V < h; j++) cube(k, x, y + j * V, z, j % 3 ? kind.trunk : '#5c3c24', V * 0.8, V, V * 0.8);
  for (const s of [-1, 1]) cube(k, x + s * V * 0.7, y, z, kind.trunk, V * 0.6, V * 0.6, V * 0.6);
  clump(k, x, y + h + 0.5, z, 1.35 * wide, 0.95 * wide, kind.leaves, r);
  if (h > 3) clump(k, x + (r() > 0.5 ? 0.9 : -0.9), y + h * 0.66, z, 0.6, 0.45, kind.leaves, r);
}

/** A little person out of blocks, standing on y. */
export function person(k: Kit, x: number, y: number, z: number, o: { shirt: string; hair: string; skin?: string; legs?: string }): void {
  const skin = o.skin ?? '#f0b890';
  for (const s of [-0.11, 0.11]) cube(k, x + s, y, z, o.legs ?? '#38486c', 0.17, 0.34, 0.2);
  cube(k, x, y + 0.34, z, o.shirt, 0.46, 0.42, 0.28);
  for (const s of [-0.3, 0.3]) cube(k, x + s, y + 0.38, z, o.shirt, 0.12, 0.34, 0.16);
  cube(k, x, y + 0.76, z, skin, 0.38, 0.34, 0.34);
  cube(k, x, y + 1.06, z - 0.03, o.hair, 0.46, 0.16, 0.4);
  for (const s of [-0.09, 0.09]) cube(k, x + s, y + 0.9, z + 0.18, '#1c1c28', 0.07, 0.08, 0.03);
}

function chest(k: Kit, x: number, y: number, z: number, wood = '#a0662c', band = '#e8c040'): void {
  cube(k, x, y, z, wood, 0.8, 0.36, 0.55);
  cube(k, x, y + 0.36, z, '#7c4c20', 0.86, 0.2, 0.6);
  cube(k, x, y + 0.32, z, band, 0.9, 0.08, 0.62, 0.15);
  cube(k, x, y + 0.2, z + 0.29, band, 0.16, 0.22, 0.05, 0.5);
  for (const s of [-0.3, 0.3]) cube(k, x + s, y, z, band, 0.08, 0.57, 0.57);
}

/** A room as the game draws it: back wall, frame, furniture, open to the glass. */
function house(k: Kit, o: { x: number; y: number; w: number; h: number; wall?: string; back?: string; roof?: string; door?: boolean }): void {
  const { x, y, w, h } = o;
  const wood = o.wall ?? '#b07c42';
  const back = o.back ?? '#6c4a2c';
  const roof = o.roof ?? '#c03c30';
  const z0 = -0.2;
  const zm = (z0 + FRONT) / 2;
  const d = FRONT - z0;
  const nx = Math.round(w / S);
  const ny = Math.round(h / S);
  const u = w / nx;
  const v = h / ny;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) cube(k, x - w / 2 + (i + 0.5) * u, y + j * v, z0, (i * 3 + j) % 5 === 0 || i % 3 === 0 ? '#55381f' : back, u, v, 0.14);
  for (let i = 0; i <= nx; i++) cube(k, x - w / 2 + i * u, y + h, zm, i % 2 ? wood : '#9a6a36', u, S * 0.7, d);
  for (let i = 0; i < nx; i++) cube(k, x - w / 2 + (i + 0.5) * u, y - 0.04, zm, '#8c5c30', u * 0.96, 0.14, d);
  for (const s of [-1, 1]) {
    for (let j = o.door ? 3 : 0; j < ny; j++) cube(k, x + (s * w) / 2, y + j * v, zm, j % 2 ? wood : '#9a6a36', u, v, d);
    if (o.door) {
      cube(k, x + (s * w) / 2, y, FRONT - 0.2, '#7a4c24', 0.2, 3 * v, 0.34);
      cube(k, x + (s * w) / 2 - s * 0.12, y + v * 1.3, FRONT - 0.1, '#f0d060', 0.08, 0.1, 0.1, 0.4);
    }
  }
  // stepped roof
  const steps = Math.round(w / 2 / (S * 0.95));
  for (let j = 0; j < steps; j++)
    for (const s of [-1, 1]) {
      const px = x + s * (w / 2 + 0.55 - j * S * 0.95);
      cube(k, px, y + h + S * 0.55 + j * S * 0.55, zm, j % 2 ? roof : '#9a2c26', S * 1.15, S * 0.6, d + 0.5);
    }
  cube(k, x, y + h + S * 0.55 + steps * S * 0.55 - 0.1, zm, roof, S * 1.6, S * 0.6, d + 0.5);
  // window with light
  cube(k, x + w * 0.08, y + h * 0.45, z0 + 0.09, '#ffd878', 0.8, 0.7, 0.06, 0.9);
  cube(k, x + w * 0.08, y + h * 0.45, z0 + 0.13, '#55381f', 0.08, 0.7, 0.04);
  // table, chair, chest, lamp
  cube(k, x - w * 0.2, y + 0.55, zm, '#c89054', 1.2, 0.12, 0.8);
  for (const s of [-0.45, 0.45]) cube(k, x - w * 0.2 + s, y, zm, '#7a4c24', 0.12, 0.56, 0.6);
  cube(k, x - w * 0.2, y + 0.67, zm, '#ffdc60', 0.16, 0.26, 0.16, 1.2);
  cube(k, x - w * 0.36, y, zm + 0.2, '#8c5c30', 0.4, 0.4, 0.4);
  cube(k, x - w * 0.36 - 0.17, y + 0.4, zm + 0.2, '#8c5c30', 0.1, 0.6, 0.4);
  chest(k, x + w * 0.28, y + 0.1, zm - 0.2);
}

export function decorate(ctx: WorldCtx, land: Land): void {
  const r = mulberry(8);
  const near = ctx.near;

  // ---- woods on the surface
  const woods = ctx.kit();
  const spots: [number, number, number, keyof typeof TREES][] = [
    [-35.5, 4.4, 0.4, 'jungle'], [-31.5, 6.6, -0.8, 'jungle'], [-27.5, 3.8, 0.9, 'jungle'], [-24, 5.8, -0.2, 'jungle'], [-37.5, 2.4, -0.9, 'jungle'], [-29.5, 2.2, -1.2, 'jungle'],
    [-20.5, 2.6, -0.4, 'corrupt'], [-15.4, 3.6, 0.2, 'corrupt'], [-10.4, 2.4, -0.8, 'corrupt'],
    [-8.2, 3.6, 0.3, 'forest'], [3.4, 4.6, -0.6, 'forest'], [4.6, 2.4, 0.9, 'forest'], [-9.2, 2.2, -1.1, 'forest'], [1.6, 3, -1.3, 'forest'],
    [12, 2.4, -0.5, 'crimson'], [16.6, 3.2, 0.2, 'crimson'],
    [19, 2, 0.4, 'snow'], [21.6, 2.8, -0.9, 'snow'], [26.6, 2.6, -0.4, 'snow'], [28.4, 1.6, 0.7, 'snow'],
  ];
  for (const [x, h, z, kind] of spots) {
    if (!near && h < 3) continue;
    const y = floor(land, x, 46);
    if (near) tree(woods, x, y, z, h, TREES[kind]!, r, kind === 'jungle' ? 1.2 : kind === 'crimson' ? 0.9 : 1);
    else {
      woods.box(0.7, h, 0.7, { c: TREES[kind]!.trunk, x, y, z });
      woods.box(3, 2, 2, { c: TREES[kind]!.leaves[1], x, y: y + h - 0.3, z });
    }
  }
  // the hallow: pale crowns in pink, turquoise and blue
  for (const [x, h, z, t] of [[6, 3, 0.2, '#f078d8'], [8.4, 4.2, -0.7, '#58d8e8'], [10.4, 2.4, 0.6, '#8ca0ff']] as const) {
    const y = floor(land, x, 46);
    const kind = { trunk: '#e0d4e8', leaves: [t, t, '#fff0ff'] };
    if (near) tree(woods, x, y, z, h, kind, r, 0.8);
    else woods.box(2.4, h + 1.6, 1.6, { c: t, x, y, z });
  }
  // cacti and palms
  for (const [x, h] of [[30.4, 2.4], [39, 1.6]] as const) {
    const y = floor(land, x, 46);
    cube(woods, x, y, 0.3, '#3c9c48', V, h, V);
    for (const s of [-1, 1]) {
      cube(woods, x + s * V, y + h * (s > 0 ? 0.35 : 0.55), 0.3, '#3c9c48', V, V * 0.7, V);
      cube(woods, x + s * V * 1.9, y + h * (s > 0 ? 0.35 : 0.55), 0.3, '#4cb056', V * 0.8, h * 0.4, V * 0.8);
    }
  }
  for (const [x, lean] of [[-39.6, -1], [40.6, 1]] as const) {
    const y = floor(land, x, 46);
    for (let j = 0; j < 9; j++) cube(woods, x + lean * j * j * 0.018, y + j * V, 0.2, j % 2 ? '#a87c48' : '#8c6438', V * 0.7, V, V * 0.7);
    const px = x + lean * 1.46;
    const py = y + 9 * V;
    for (let a = 0; a < 6; a++)
      for (let j = 1; j < 5; j++) cube(woods, px + Math.cos(a * 1.05) * j * V * 0.9, py - j * j * 0.07, 0.2 + Math.sin(a * 1.05) * j * V * 0.7, j % 2 ? '#3caa3c' : '#64c83c', V, V * 0.4, V * 0.8);
    cube(woods, px, py - 0.2, 0.3, '#a86c30', V, V, V);
  }
  ctx.mesh(woods, {}, { paint: 0 });

  // ---- houses at the spawn point, the sky house, the dungeon gate
  const homes = ctx.kit();
  const gy = floor(land, -3, 46);
  house(homes, { x: -4.9, y: gy, w: 5.3, h: 3.3, door: true });
  house(homes, { x: 0.6, y: gy, w: 4, h: 2.8, roof: '#3c6cb8', wall: '#9a9aa4', back: '#5c5c68' });
  // one room above the other
  house(homes, { x: -4.9, y: gy + 5.3, w: 2.6, h: 1.9, roof: '#c03c30' });
  {
    const [ix, iy] = [ISLANDS[0]![0], ISLANDS[0]![1]];
    const y = floor(land, ix, iy + 2);
    house(homes, { x: ix + 1.2, y, w: 3.8, h: 2.5, wall: '#e8c84a', back: '#a88c44', roof: '#4c8cd8' });
    tree(homes, ix - 4, y, 0, 2.4, TREES.forest!, r, 0.85);
    tree(homes, ISLANDS[1]![0] - 1, floor(land, ISLANDS[1]![0] - 1, ISLANDS[1]![1] + 2), 0, 2.8, TREES.forest!, r);
    chest(homes, ISLANDS[1]![0] + 1.8, floor(land, ISLANDS[1]![0] + 1.8, ISLANDS[1]![1] + 2), 1, '#c8a040', '#8ce0f0');
    chest(homes, ISLANDS[2]![0], floor(land, ISLANDS[2]![0], ISLANDS[2]![1] + 2), 1);
  }
  // dungeon gate: a tower of blue brick
  {
    const y = floor(land, 33.2, 40);
    const zm = 0.2;
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 11; j++) {
        const x = 33.1 + i * S;
        const door = i >= 3 && i <= 5 && j < 4;
        const win = (i === 1 && (j === 6 || j === 7)) || (i === 4 && j === 8) || (i === 7 && (j === 3 || j === 4));
        const c = door ? '#101428' : win ? '#8ce8ff' : (i + j * 2) % 5 === 0 ? '#2a467c' : (i * 3 + j) % 4 === 0 ? '#4470bc' : '#38599e';
        cube(homes, x, y + j * S, door ? zm - 0.5 : zm, c, S, S, door ? 1.2 : 2.6, win ? 0.8 : 0);
      }
    for (let i = 0; i < 6; i++) cube(homes, 32.9 + i * 1.12, y + 11 * S, zm, '#4470bc', 0.6, S, 2.8);
    cube(homes, 35.74, y + 4 * S, zm + 1.35, '#2a467c', 2.6, 0.3, 0.3);
    // a stepped roof over it
    for (let j = 0; j < 4; j++) cube(homes, 35.74, y + 12 * S + j * S * 0.8, zm, j % 2 ? '#24386c' : '#2e4680', 4.8 - j * 1.3, S * 0.85, 2.4 - j * 0.4);
    // the old man
    person(homes, 33.6, y, FRONT + 0.1, { shirt: '#7c6a9c', hair: '#e8e8e8', legs: '#4c4060' });
  }
  if (near) {
    person(homes, -3.4, gy + 0.1, 1.2, { shirt: '#3c9c5c', hair: '#8c4c24' });
    person(homes, 0.9, gy + 0.1, 1.2, { shirt: '#c85c3c', hair: '#f0c850' });
    person(homes, 6.2, floor(land, 6.2, 46), 1.2, { shirt: '#d8d8e8', hair: '#c83c3c', legs: '#8c2c2c' });
  }
  ctx.mesh(homes, {}, { paint: 0, glow: 1.4 });

  // ---- clouds: flat bars of blocks
  const sky: [number, number, number, number][] = [[-34, 47, -1.5, 6], [-7, 52, -1.2, 5], [2, 46.5, -1.6, 3.4], [30, 45, -1.4, 4.6], [43, 49, -1, 3.6], [-43, 41.5, -0.6, 3]];
  sky.forEach(([x, y, z, w], i) => {
    const k = ctx.kit();
    for (let a = -w / 2; a <= w / 2; a += S) {
      const h = Math.max(1, Math.round((1 - (a / (w / 2)) ** 2) * 2.6 + r() * 0.8));
      for (let j = 0; j < h; j++) cube(k, a, j * S, 0, j === 0 ? '#c4d4ee' : j === h - 1 ? '#ffffff' : '#e8f0fc', S, S, S * 2);
    }
    const m = ctx.mesh(k, { x, y, z }, { paint: 0, opacity: 0.92, glow: 1 });
    if (near) ctx.tick((t) => (m.position.x = x + Math.sin(t * 0.06 + i * 2) * 3));
  });

  // ---- what lives in the dark
  const cave = ctx.kit();
  // glowing mushrooms: three tall ones and a carpet
  const shroom = (x: number, h: number, w: number, z: number) => {
    const y = floor(land, x, 17);
    if (y < 10) return;
    cube(cave, x, y, z, '#c8d4f0', 0.36, h, 0.36, 0.2);
    cube(cave, x, y + h, z, '#1c48e0', w, 0.3, w * 0.55, 0.9);
    cube(cave, x, y + h + 0.3, z, '#3c7cff', w * 0.7, 0.28, w * 0.45, 0.9);
    cube(cave, x, y + h - 0.12, z, '#8ce0ff', w * 0.8, 0.12, w * 0.4, 1.3);
    for (const s of [-0.25, 0.2]) cube(cave, x + s * w, y + h + 0.58, z + 0.1, '#a0e8ff', 0.2, 0.1, 0.2, 1.2);
  };
  for (const [x, h, w, z] of [[-11.5, 2.6, 2.4, -0.2], [-7.6, 4, 3.2, -0.8], [-3.4, 2, 2, 0.3], [-9.4, 1.2, 1.3, 0.8], [-5.2, 1.6, 1.5, 0.9], [-14, 1, 1.1, 0.5]] as const) shroom(x, h, w, z);
  if (near)
    for (let x = -16; x < 1; x += 0.5) {
      const y = floor(land, x, 16.5);
      if (y > 16.5 || y < 10) continue;
      cube(cave, x, y - 0.14, FRONT - 0.3, '#2c6cf0', 0.5, 0.18, 0.62, 0.7);
      if (r() < 0.55) {
        const h = 0.2 + r() * 0.5;
        const z = -0.6 + r() * 2;
        cube(cave, x, y, z, '#a8c0f0', 0.1, h, 0.1, 0.3);
        cube(cave, x, y + h, z, '#48a0ff', 0.36, 0.18, 0.3, 1.2);
      }
    }
  // chests and crystal hearts
  for (const [x, y] of [[6.5, 17], [22, 27], [-28.6, 24], [-2, 28], [-31, 14], [33.5, 14.5], [36, 22.5], [-30, 5], [19, 17]] as const) if (near) chest(cave, x, floor(land, x, y), 0.2);
  for (const [x, y] of [[9.5, 17], [20, 18], [-24, 17], [27, 14]] as const) {
    const by = floor(land, x, y);
    ['01010', '11111', '11111', '01110', '00100'].forEach((row, j) => [...row].forEach((v, i) => v === '1' && cube(cave, x + (i - 2) * 0.18, by + 0.3 + (4 - j) * 0.18, 0.6, j === 1 && i === 1 ? '#ffd0e0' : '#f0386c', 0.18, 0.18, 0.3, 1)));
    cube(cave, x, by, 0.6, '#8c8c98', 0.7, 0.3, 0.5);
    ctx.glow({ x, y: by + 0.8, z: 1.4, color: '#ff4880', size: 2.4, power: 0.35, pulse: 0.3 });
  }
  if (near) {
    // vines in the jungle, icicles under the snow, dripstone in the stone
    for (let c = 1; c < COLS - 1; c++)
      for (let row = R(11); row < R(31); row++) {
        const i = idx(c, row);
        if (!land.solid[i] || land.solid[idx(c, row - 1)] || !land.wall[idx(c, row - 1)] || r() > 0.5) continue;
        const x = X(c);
        const y = Y(row) - S / 2;
        const b = biome(x);
        const z = -0.3 + r() * 1.6;
        const room = y - floor(land, x, y - 0.1);
        if (b === 'jungle' && y > 14) {
          const n = 2 + Math.floor(r() * 6);
          for (let j = 1; j <= n && j * 0.3 < room; j++) cube(cave, x + Math.sin(j + c) * 0.08, y - j * 0.3, z, j % 2 ? '#4ca828' : '#78d030', 0.14, 0.3, 0.14, 0.15);
        } else if (b === 'snow' && r() < 0.6) {
          const n = 1 + Math.floor(r() * 3);
          for (let j = 1; j <= n && j * 0.3 < room; j++) cube(cave, x, y - j * 0.28, z, '#b8e4ff', 0.28 - j * 0.06, 0.3, 0.28 - j * 0.06, 0.25);
        } else if (r() < 0.25) {
          cube(cave, x, y - 0.3, z, '#8a8892', 0.3, 0.3, 0.3);
          cube(cave, x, y - 0.58, z, '#9a98a2', 0.16, 0.3, 0.16);
        }
      }
    // grass tufts and flowers
    for (let x = -37; x < 17; x += 0.42) {
      const b = biome(x);
      const y = floor(land, x, 46);
      if (y > 41 || r() > 0.55 || (x > -7.5 && x < 2.5)) continue;
      const z = -1.2 + r() * 2.8;
      const g = b === 'forest' ? '#56b832' : b === 'jungle' ? '#70cc24' : b === 'corrupt' ? '#8460c8' : b === 'hallow' ? '#60d0d8' : b === 'crimson' ? '#c83430' : null;
      if (!g) continue;
      cube(cave, x, y, z, g, 0.12, 0.18 + r() * 0.3, 0.12);
      if (b === 'forest' && r() < 0.2) cube(cave, x, y + 0.42, z, r() < 0.5 ? '#ffe048' : '#ff6c8c', 0.2, 0.2, 0.2, 0.3);
    }
  }
  // shadow orbs and the crimson heart
  for (const [x, y, c, c2] of [[-18, 21, '#8c3cf0', '#d8a0ff'], [-12.5, 24.6, '#8c3cf0', '#d8a0ff'], [14.5, 28.6, '#e02828', '#ff8878']] as const) {
    const by = floor(land, x, y);
    cube(cave, x, by, 0.5, '#3c3448', 0.9, 0.3, 0.8);
    cave.ball(0.55, { c, x, y: by + 0.35, z: 0.5, n: 8, glow: 0.6, ao: 0 });
    cube(cave, x - 0.18, by + 1, 1, c2, 0.22, 0.22, 0.1, 1.4);
    ctx.glow({ x, y: by + 0.9, z: 1.2, color: c, size: 4.5, power: 0.5, pulse: 0.35 });
  }
  // ruins of obsidian in the underworld
  for (const [x, w, h] of [[-27, 4, 6], [-20.5, 3.4, 4.6], [-13, 2, 2.8], [20, 3.4, 5.2], [31, 2.8, 4.4], [8, 2.2, 3.2]] as const) {
    const y = 2.4;
    for (let i = 0; i < Math.round(w / S); i++)
      for (let j = 0; j < Math.round(h / S); j++) {
        const top = j >= Math.round(h / S) - 2 && (i + j) % 3 === 0;
        if (top) continue;
        const win = j % 3 === 1 && i % 2 === 1;
        cube(cave, x - w / 2 + (i + 0.5) * S, y + j * S, -0.6, win ? '#ff9828' : (i * 5 + j * 3) % 4 ? '#46305a' : '#5a3c6c', S, S, 1.2, win ? 1.2 : 0.06);
      }
    for (const s of [-1, 1]) cube(cave, x + (s * w) / 2, y, -0.1, '#7c5090', 0.5, h + 0.6, 1.8, 0.06);
  }
  // ash teeth hanging over the lava and rising from it
  for (let x = -44; x < 44; x += 1.7) {
    const top = ceiling(land, x, 6.5);
    const n = Math.floor(r() * r() * 6);
    for (let j = 0; j < n; j++) cube(cave, x, top - (j + 1) * 0.45, -0.2 + r() * 0.3, j % 2 ? '#54404a' : '#3c3038', Math.max(0.2, 0.9 - j * 0.15), 0.46, Math.max(0.2, 0.9 - j * 0.15));
    if (r() < 0.22) {
      const h = 2 + Math.floor(r() * 4);
      for (let j = 0; j < h; j++) cube(cave, x + 0.5, 3 + j * 0.45, 0.4, j === h - 1 ? '#c84820' : '#3c2c34', Math.max(0.25, 1.2 - j * 0.2), 0.46, Math.max(0.25, 1 - j * 0.18), j === h - 1 ? 0.6 : 0);
    }
  }
  // rails through the great cavern
  for (let x = 3.6; x < 23; x += 0.55) cube(cave, x, 15.3, 1, '#7a5030', 0.18, 0.14, 1);
  for (const z of [0.7, 1.3]) cube(cave, 13.3, 15.42, z, '#c8c8d4', 19.6, 0.1, 0.1);
  for (let x = 4; x < 23; x += 3.6) {
    const y = floor(land, x, 15);
    if (y < 15) cube(cave, x, y, 0, '#6c4628', 0.24, 15.3 - y, 0.24);
  }
  ctx.mesh(cave, {}, { paint: 0, glow: 1.5 });

  // ---- torches
  const stick = ctx.kit();
  cube(stick, 0, -0.4, 0, '#8c5c30', 0.14, 0.45, 0.14);
  const flame = ctx.kit();
  cube(flame, 0, 0.05, 0, '#ffffff', 0.26, 0.26, 0.2, 1);
  cube(flame, 0.03, 0.31, 0, '#ffffff', 0.14, 0.18, 0.14, 1);
  const z = Z(1) + S / 2 + 0.12;
  const at = land.torches.map((t) => ({ x: t.x, y: t.y, z: t.y > 36 ? 0.5 : z }));
  ctx.instances(stick, at, { paint: 0 }, true);
  ctx.instances(flame, at.map((p, i) => ({ ...p, c: land.torches[i]!.c })), { paint: 0, glow: 2, flicker: 0.4 }, true);
  if (near) land.torches.forEach((t, i) => i % 2 === 0 && ctx.glow({ x: t.x, y: t.y + 0.2, z: at[i]!.z + 0.6, color: t.c, size: 2.6, power: 0.3, pulse: 0.18 }));

  // ---- falls of water and lava
  const zf = FRONT + 0.06;
  ctx.fall([[ISLANDS[0]![0] - 6, ISLANDS[0]![1] - 0.3, 0.8], [ISLANDS[0]![0] - 6.6, 47.5, 1.8], [ISLANDS[0]![0] - 6.8, 41, 2], [ISLANDS[0]![0] - 6.8, floor(land, ISLANDS[0]![0] - 6.8, 40), 1.8]], { w: 0.55, color: '#9cd4ff', alpha: 0.95, glow: 0.5 });
  for (const [x, y] of [[-16, 9.6], [14, 10], [28, 10.4], [-35, 9.8]] as const) {
    const top = ceiling(land, x, y - 1.5);
    ctx.fall([[x, Math.min(top, y + 1.6), zf - 0.5], [x, (y + 3.6) / 2, zf], [x, 3.6, zf]], { w: 0.34, color: '#ff7a1c', glow: 1.6, alpha: 1, speed: 1.2 });
    ctx.glow({ x, y: 4.2, z: zf + 0.4, color: '#ff6a1c', size: 4, power: 0.45, pulse: 0.25 });
  }
  ctx.fall([[-19.4, 30, zf - 1.5], [-19.6, 25, zf - 1.2], [-19.6, 21, zf - 1.2]], { w: 0.3, color: '#a878e8', alpha: 0.8 });
  if (near) {
    for (let x = -42; x <= 42; x += 8.4) ctx.plume({ x, y: 3.6, z: 0.6, color: '#ff8a2a', hot: '#ffd070', n: 10, size: [0.22, 0.05], height: 4, spread: 2.6, life: 3, alpha: 1, add: true, glow: 2, drift: [0.6, 0] });
    ctx.weather({ kind: 'snow', amount: 0.05, x: 23.5, z: 1, y: 36, reach: 5.5, height: 12, speed: 0.4 });
    ctx.weather({ kind: 'spores', amount: 0.05, x: -8, z: 1, y: 14, reach: 6, height: 7, color: '#60b0ff' });
  }
}
