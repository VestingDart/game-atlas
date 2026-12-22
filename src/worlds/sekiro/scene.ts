import { InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import type { Kit } from '../../engine/kit';
import { giantTree } from '../../engine/models';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { bambooBridge, BLACK, DARKWOOD, dobei, GOLD, hall, ishigaki, keep, lantern, nobori, PLASTER, soldier, stairs, TILE, TILE2, VERMILION, WIN, WOOD, type P3 } from './build';
import { MASSIF } from './shape';

const ROCK = ['#4d4c50', '#5d5a59', '#6c6763', '#57565c', '#7a746c'];

/** Upright column of broken rock, from the clouds up to y1. */
function pillar(k: Kit, x: number, z: number, y0: number, y1: number, r0: number, r1: number, seed: number, near: boolean): void {
  const r = mulberry(seed * 31 + 7);
  const n = near ? 11 : 6;
  const rows = near ? Math.round((y1 - y0) / 1.1) : 2;
  const rings: P3[][] = [];
  const rib = Array.from({ length: n }, () => 0.75 + r() * 0.5);
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const q = r1 + (r0 - r1) * t ** 1.4;
    const ledge = j % 3 === 1 ? 1.14 : j % 3 === 2 ? 0.9 : 1;
    rings.push(rib.map((f, i) => {
      const a = (i / n) * Math.PI * 2;
      const g = q * f * ledge * (0.9 + r() * 0.2);
      return [x + Math.cos(a) * g, y1 - (y1 - y0) * t + (j && j < rows ? (r() - 0.5) * 0.5 : 0), z - Math.sin(a) * g] as P3;
    }));
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const a = rings[j]![i]!;
      const b = rings[j]![(i + 1) % n]!;
      const c = rings[j + 1]![(i + 1) % n]!;
      const d = rings[j + 1]![i]!;
      const col = ROCK[Math.floor(r() * ROCK.length)]!;
      k.tris([a, c, b], { c: col, ao: 0 }).tris([a, d, c], { c: col, ao: 0 });
    }
  for (let i = 0; i < n; i++) k.tris([[x, y1 + 0.3, z], rings[0]![i]!, rings[0]![(i + 1) % n]!], { c: '#6e6650', ao: 0 });
}

// ======================================================================= the castle
function castle(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit(PLASTER);
  const g = MASSIF.burg.top;

  if (near) c.plume({ x: -8.8, z: 1.2, y: g + 1, color: '#988b88', hot: '#4a2a20', n: 34, height: 11, size: [0.4, 2.2], drift: [-6, -3], life: 12, alpha: 0.65 });

  // ribs of rock that carry the spur
  for (const [x, z, y1, r, s] of [[-9.6, 1.4, 9.4, 2.2, 1], [-5.5, 2.6, 8.4, 1.6, 2], [6.4, 2.4, 9, 1.9, 3], [10, -1, 9.6, 2.1, 4], [-10.6, -7, 9.8, 2.4, 5], [10.4, -10, 9, 2.2, 6], [-7, -12.4, 9.6, 2, 7]] as const) pillar(k, x, z, -1, y1, r * 1.5, r * 0.55, s, near);

  // three baileys of fitted stone, one above the other
  ishigaki(k, { x: 0, z: -5.6, y0: g - 0.2, y1: 12.4, w: 15.4, d: 10.6, near, seed: 2 });
  ishigaki(k, { x: -0.8, z: -6.8, y0: 12.4, y1: 15, w: 10.4, d: 7.4, near, seed: 3 });
  ishigaki(k, { x: -1.2, z: -7.2, y0: 15, y1: 17.1, w: 6.6, d: 5.4, near, seed: 4, flare: 0.4 });

  // the keep
  const top = keep(k, { x: -1.2, y: 17.1, z: -7.2, w: 6.5, d: 5, tiers: 5, h: 1.75, near });
  // lesser tower joined to it
  keep(k, { x: 2.9, y: 15, z: -5.2, w: 2.5, d: 2.3, tiers: 3, h: 1.15, near });
  // corner towers of the middle and lower bailey
  keep(k, { x: -5, y: 12.4, z: -4, w: 2.1, d: 2.1, tiers: 2, h: 1.1, near, fish: false });
  keep(k, { x: -6.4, y: 12.4, z: -1.6, w: 2.4, d: 2, tiers: 2, h: 1.1, near, fish: false });
  keep(k, { x: 6.4, y: 12.4, z: -1.8, w: 2.6, d: 2.2, tiers: 3, h: 1.05, near });
  keep(k, { x: 6.2, y: 12.4, z: -9.4, w: 2.2, d: 2, tiers: 2, h: 1.05, near, fish: false });

  dobei(k, [[-5.2, -0.6], [-1.6, -0.5]], 12.4, { near });
  dobei(k, [[1.6, -0.5], [5, -0.6]], 12.4, { near });
  dobei(k, [[7.4, -3], [7.4, -8.2]], 12.4, { near });
  dobei(k, [[-7.4, -2.8], [-7.4, -10.5], [-5.6, -10.6]], 12.4, { near });
  dobei(k, [[-5.6, -3.4], [3.4, -3.4]], 15, { near, h: 0.5 });
  dobei(k, [[4, -4], [4, -10.2]], 15, { near, h: 0.5 });
  // the outer wall on the rim of the rock
  dobei(k, [[-1.8, 2.4], [-6.5, 2.2], [-9.4, 0.8], [-9.9, -3], [-9.9, -7], [-9.2, -11], [-6, -12.4]], g, { near, h: 0.75 });
  dobei(k, [[1.8, 2.4], [6.5, 2.2], [9.2, 0.6], [9.8, -3], [9.8, -9], [8.4, -11.8]], g, { near, h: 0.75 });
  for (const [x, z] of [[-9.4, 0.8], [9.2, 0.6], [-9.2, -11]] as const) keep(k, { x, y: g, z, w: 1.6, d: 1.6, tiers: 2, h: 0.95, near, fish: false });

  // gates and the climbing way
  const gate = (x: number, y: number, z: number, s: number) =>
    k.at({ x, y, z, s }, () => {
      for (const e of [1, -1]) k.box(0.5, 1.5, 0.8, { c: DARKWOOD, x: e * 1.15 });
      k.box(1.9, 1.25, 0.14, { c: '#4a2c1e', z: -0.1 });
      for (let i = -2; i <= 2; i++) k.box(0.07, 1.25, 0.03, { c: BLACK, x: i * 0.36, z: -0.02, ao: 0 });
      k.box(3.2, 0.75, 1, { c: PLASTER, y: 1.5 }).box(3.23, 0.28, 1.03, { c: BLACK, y: 1.5, ao: 0 });
      k.eaves(4.1, 0.8, 1.9, { c: TILE, y: 2.25, curl: 0.22 });
      if (near) k.windows(2.6, 0.4, 5, 1, { y: 1.82, z: 0.53, c: WIN, size: 0.14 });
    });
  gate(0, g, 2.4, 1);
  stairs(k, [0, 7.45, 6], [0, g + 0.1, 2.9], 1.9, near);
  stairs(k, [4.4, g, 0.9], [1.2, 12.5, 0.2], 1.1, near);
  stairs(k, [-4.4, 12.4, -2], [-3.2, 15.1, -3], 1, near);
  stairs(k, [-2.4, 15, -3.6], [-1.4, 17.2, -4.4], 1.1, near);

  if (near) {
    // the garrison: barracks in the lower bailey, banners, braziers
    for (const [x, z, ry] of [[-6.6, 0.4, 0], [5.9, 0.5, 0], [-8.6, -5, 90], [8.6, -6, 90]] as const) {
      k.at({ x, y: g, z, ry }, () => k.box(2.2, 0.8, 1, { c: PLASTER }).box(2.23, 0.3, 1.03, { c: BLACK, ao: 0 }).roof(2.5, 0.62, 1.4, { c: TILE2, y: 0.8, hip: 0.2 }));
    }
    for (let i = 0; i < 9; i++) nobori(k, -6.4 + i * 1.6, g, 3.1 + (i % 2) * 0.1, i % 3 ? '#7c2f22' : '#d9d0bc', { mark: i % 3 ? PLASTER : '#2e2a28', s: 0.9 });
    for (const x of [-3.4, -2.2, 2.2, 3.4]) lantern(k, x, g, 1.6);
    for (let i = 0; i < 16; i++) soldier(k, -7.6 + i * 1.02, g + 0.02, 1.7 - (i % 2) * 0.3, '#54606e', (i * 47) % 60 - 30);
  }
  c.mesh(k, {}, { glow: 2.4, paint: 0.7 });
  c.glow({ x: -1.2, y: 17.1 + top * 0.45, z: -4.4, color: '#ffae55', size: 2.6, power: 0.18 });
}

// ======================================================================= the gate yard below
function vorwerk(c: WorldCtx): void {
  const near = c.near;
  const g = MASSIF.vorwerk.top;
  const k = c.kit(PLASTER);
  ishigaki(k, { x: -3.6, z: 8, y0: g - 0.2, y1: g + 1.1, w: 3, d: 3.4, near, seed: 8 });
  keep(k, { x: -3.6, y: g + 1.1, z: 8, w: 2.6, d: 2.6, tiers: 3, h: 1.05, near });
  dobei(k, [[-5.6, 5.4], [-5.8, 10], [-3.6, 11.4], [-1.4, 11.6]], g, { near });
  dobei(k, [[1.4, 11.6], [5, 10.8], [6.6, 9.4]], g, { near });
  for (const e of [1, -1]) k.box(0.3, 1.5, 0.3, { c: DARKWOOD, x: e * 1.1, y: g, z: 11.6 });
  k.box(3, 0.22, 0.34, { c: DARKWOOD, y: g + 1.5, z: 11.6 }).eaves(3.4, 0.55, 1.2, { c: TILE, y: g + 1.7, z: 11.6 });
  hall(k, { x: 3.4, y: g, z: 7.4, w: 2.6, d: 1.8, h: 1, ry: -14, near, post: DARKWOOD });
  if (near) {
    for (const [x, z] of [[-1.6, 10.6], [1.6, 10.6], [-1.4, 6.6], [1.4, 6.6]] as const) lantern(k, x, g, z);
    for (let i = 0; i < 4; i++) nobori(k, -2.6 + i * 0.3, g, 5.6 + i * 1.3, '#7c2f22', { ry: 90, s: 0.8 });
    for (let i = 0; i < 7; i++) soldier(k, -0.9 + (i % 4) * 0.6, g, 8.4 + Math.floor(i / 4) * 0.7, '#54606e', 0);
  }
  c.mesh(k, {}, { glow: 2.4 });
}

// ======================================================================= the besieged outskirts
function umland(c: WorldCtx): void {
  const near = c.near;
  const g = MASSIF.umland.top;
  const k = c.kit(WOOD);
  // the outer wall, breached in the middle
  ishigaki(k, { x: -6.6, z: 22.4, y0: g - 0.2, y1: g + 1, w: 7, d: 0.8, ry: 6, near, seed: 11, flare: 0.3 });
  ishigaki(k, { x: 7.4, z: 22, y0: g - 0.2, y1: g + 1, w: 7.6, d: 0.8, ry: -8, near, seed: 12, flare: 0.3 });
  dobei(k, [[-10, 22.8], [-3.2, 22.1]], g + 1, { near });
  dobei(k, [[3.6, 21.5], [11, 22.5]], g + 1, { near });
  keep(k, { x: -10.4, y: g, z: 23, w: 1.9, d: 1.9, tiers: 3, h: 0.95, near, fish: false });
  keep(k, { x: 11.2, y: g, z: 22.6, w: 1.8, d: 1.8, tiers: 2, h: 0.95, near, fish: false });
  // the burst gate
  for (const e of [1, -1]) k.box(0.45, 2, 0.6, { c: DARKWOOD, x: e * 2.2, y: g, z: 21.9, rz: e * 4 });
  k.box(1.6, 1.7, 0.12, { c: '#4a2c1e', x: -1.2, y: g, z: 21.6, ry: 52 });
  k.box(1.6, 0.12, 1.7, { c: '#4a2c1e', x: 1.5, y: g + 0.04, z: 21, ry: -24 });
  k.box(3, 0.24, 0.3, { c: BLACK, x: -0.7, y: g + 1.5, z: 22, rz: -24 });
  if (near) {
    const r = mulberry(91);
    // rubble, stakes and the enemy host drawn up before the wall
    for (let i = 0; i < 30; i++) k.rock(0.1 + r() * 0.22, { c: '#77706a', x: -3 + r() * 6, y: g - 0.06, z: 21 + r() * 2.2, seed: i });
    for (let i = 0; i < 46; i++) {
      const x = -11 + i * 0.5;
      if (Math.abs(x) < 3) continue;
      k.beam([x, g, 28.2 + Math.sin(i) * 0.2], [x + 0.12, g + 0.75, 27.6 + Math.sin(i) * 0.2], 0.09, { c: '#6d5436' });
    }
    for (let i = 0; i < 88; i++) {
      const col = i % 22;
      const x = (col < 11 ? -9.6 + col * 0.5 : 3.6 + (col - 11) * 0.5) + r() * 0.16;
      soldier(k, x, g, 24.6 + Math.floor(i / 22) * 0.6 + r() * 0.2, '#8a3a2a', 180 + r() * 20 - 10);
    }
    for (let i = 0; i < 14; i++) nobori(k, -10 + i * 1.6 + (i > 6 ? 1.6 : 0) * 0.5, g, 27 + (i % 2) * 0.5, '#c9bb93', { mark: '#7c2f22', s: 0.95, ry: 180 });
    // camp: round-backed tents and cloth screens
    for (const [x, z, ry] of [[-8.6, 29, 10], [-5.4, 29.4, -8], [6, 29.2, 6], [9.2, 28.6, -14]] as const) {
      k.at({ x, y: g - 0.05, z, ry }, () => k.roof(1.6, 0.9, 1.3, { c: '#c5b690', hip: 0.1 }).box(1.65, 0.06, 0.08, { c: DARKWOOD, y: 0.9 }));
    }
    for (let i = 0; i < 8; i++) k.box(0.55, 0.6, 0.05, { c: i % 2 ? '#d9d0bc' : '#6e2a20', x: -2.6 + i * 0.57, y: g, z: 29.3, ao: 0.1 });
    // a rider before the gate
    k.at({ x: 0.6, y: g, z: 24.6, ry: 180, s: 1.7 }, () => {
      k.box(0.24, 0.24, 0.66, { c: '#2b221d', y: 0.32 });
      for (const x of [-0.08, 0.08]) for (const z of [-0.24, 0.24]) k.box(0.07, 0.34, 0.08, { c: '#2b221d', x, z });
      k.beam([0, 0.5, 0.28], [0, 0.82, 0.46], 0.14, { c: '#2b221d' }).box(0.13, 0.13, 0.24, { c: '#2b221d', y: 0.76, z: 0.52 });
      k.beam([0, 0.54, -0.32], [0, 0.24, -0.5], 0.08, { c: '#171310' });
      k.box(0.24, 0.3, 0.18, { c: '#5a2a20', y: 0.56 }).ball(0.1, { c: '#2b2a2c', y: 0.84, n: 7 }).spire(0.05, 0.18, 4, { c: GOLD, y: 1.0 });
      k.beam([0.2, 0.3, -0.3], [0.2, 1.5, 0.45], 0.035, { c: WOOD }).spire(0.05, 0.22, 4, { c: '#d5dade', x: 0.2, y: 1.48, z: 0.45, rx: 32 });
    });
  }
  c.mesh(k, {}, { glow: 2.2 });
  if (near) {
    for (const [x, z] of [[-4.2, 22.2], [3.6, 21.6], [-10.2, 23], [7.6, 26.6]] as const) c.fire({ x, z, y: 0.3, size: 0.45 });
    c.plume({ x: -4.4, z: 22.2, y: g + 1, color: '#a29490', hot: '#4a2a20', n: 70, height: 17, size: [0.6, 3.2], drift: [9, -2], life: 13, alpha: 0.75 });
    c.plume({ x: 8.6, z: 26.6, y: g + 0.5, color: '#8d807c', hot: '#4a2a20', n: 44, height: 11, size: [0.4, 2.4], drift: [6, -1.5], life: 11, alpha: 0.65 });
  }
}

// ======================================================================= the dilapidated temple
function tempel(c: WorldCtx): void {
  const near = c.near;
  const g = MASSIF.tempel.top;
  const k = c.kit(WOOD);
  k.at({ x: -15.8, y: g, z: 13.8, ry: 24 }, () => {
    k.box(4, 0.3, 2.8, { c: '#6f6658' });
    k.box(2.8, 1.25, 1.7, { c: '#8a7a62', y: 0.3, z: -0.25 });
    if (near) for (let i = 0; i < 6; i++) k.cyl(0.08, 0.09, 1.3 - (i === 5 ? 0.6 : 0), { c: DARKWOOD, x: -1.65 + i * 0.66, y: 0.3, z: 1.05, n: 6, rz: i === 4 ? 9 : 0 });
    k.box(0.9, 0.95, 0.04, { c: '#ff9a3c', y: 0.3, z: 0.61, glow: 0.9, ao: 0 });
    // a sagging roof with a hole in it
    k.eaves(4.6, 1.15, 3.6, { c: '#4b463c', y: 1.55, curl: 0.24, z: -0.1 });
    k.box(0.9, 0.08, 0.8, { c: '#17120e', x: 1, y: 2.04, z: 0.7, rx: 33, ao: 0 });
    for (let i = 0; i < 5; i++) k.beam([0.6 + i * 0.2, 1.9, 1.05], [0.75 + i * 0.22, 2.35, 0.35], 0.05, { c: WOOD });
    k.box(1.6, 0.16, 0.18, { c: '#5d5648', y: 2.72, z: -0.1 });
  });
  // rows of small stone buddhas and the great one behind
  const buddha = (x: number, z: number, s: number, ry: number) =>
    k.at({ x, y: g - 0.02, z, s, ry }, () => {
      k.lathe([[0.3, 0], [0.34, 0.08], [0.2, 0.18]], { c: '#8f8a7d', n: 8 });
      k.lathe([[0.26, 0.16], [0.17, 0.4], [0.1, 0.55]], { c: '#9a9487', n: 8 });
      k.ball(0.12, { c: '#a39d8f', y: 0.52, n: 8 });
      k.box(0.16, 0.13, 0.03, { c: '#a33a26', y: 0.4, z: 0.13, ao: 0 });
    });
  buddha(-18.6, 16.4, 2.4, 40);
  if (near) {
    for (let i = 0; i < 9; i++) buddha(-19 + i * 0.5, 17.8 + i * 0.24 + Math.sin(i * 3) * 0.1, 0.75 + (i % 3) * 0.12, 30 + i * 3);
    lantern(k, -14.2, g, 16.6);
    lantern(k, -12.8, g, 15.4);
    torii(k, -13.4, g, 17.6, 1.3, 32);
    // the sculptor's bench and a well
    k.box(1, 0.3, 0.45, { c: WOOD, x: -13, y: g, z: 13, ry: -30 }).cyl(0.34, 0.38, 0.42, { c: '#7d776c', x: -18, y: g, z: 13, n: 10 });
    for (let i = 0; i < 7; i++) k.box(0.1, 0.26 + (i % 3) * 0.08, 0.1, { c: '#a8865c', x: -13.35 + i * 0.13, y: g + 0.3, z: 13 + i * 0.07 });
  }
  c.mesh(k, {}, { glow: 2.4 });
  c.fire({ x: -14.6, z: 17.4, y: 0.12, size: 0.3 });
}

function torii(k: Kit, x: number, y: number, z: number, w: number, ry: number): void {
  k.at({ x, y, z, ry }, () => {
    for (const s of [1, -1]) k.cyl(w * 0.055, w * 0.07, w * 1.1, { c: VERMILION, x: s * w * 0.42, n: 5 });
    k.box(w * 1.06, w * 0.07, w * 0.08, { c: VERMILION, y: w * 0.82 });
    k.box(w * 1.34, w * 0.09, w * 0.13, { c: VERMILION, y: w * 1.08 }).box(w * 1.44, w * 0.06, w * 0.16, { c: BLACK, y: w * 1.17, ao: 0 });
  });
}

// ======================================================================= reservoir
function sperre(c: WorldCtx): void {
  const near = c.near;
  const g = MASSIF.sperre.top;
  const k = c.kit('#7d776c');
  // the dam on the open side with its sluice and the water falling out
  ishigaki(k, { x: 20.4, z: 10.6, y0: 3.6, y1: g + 0.45, w: 0.8, d: 5, ry: 34, near, seed: 21, flare: 0.25 });
  k.at({ x: 20.4, y: g + 0.45, z: 10.6, ry: 34 }, () => {
    k.box(0.9, 0.14, 1.2, { c: DARKWOOD, x: 0.1 });
    for (const s of [1, -1]) k.box(0.14, 0.9, 0.14, { c: DARKWOOD, z: s * 0.5 });
    k.eaves(1.3, 0.4, 1.7, { c: TILE, y: 0.9 });
  });
  const water = c.kit('#1f3b45');
  water.slab([[12.4, 6.4], [17, 5.2], [20.3, 7.7], [18.8, 11.2], [14.5, 11.8], [12.1, 9.3]], 0.05, { c: '#24434c', y: g - 0.18, ao: 0 });
  c.mesh(water, {}, { gloss: 0.9, paint: 0.15 });
  // jetty and the moon-viewing pavilion
  if (near) for (let i = 0; i < 9; i++) k.box(0.34, 0.07, 0.9, { c: WOOD, x: 13 + i * 0.36, y: g + 0.1, z: 10.6 - i * 0.12, ry: 18 });
  hall(k, { x: 12.2, y: g, z: 4.6, w: 2.2, d: 1.6, h: 0.95, ry: 28, near, post: DARKWOOD });
  k.at({ x: 17.2, y: g + 0.02, z: 8.2, ry: 40 }, () => k.box(0.5, 0.16, 1.4, { c: '#4a3426', top: 1.2 }));
  if (near) {
    lantern(k, 11.4, g, 10.4);
    lantern(k, 14.6, g, 3.8);
    nobori(k, 10.4, g, 6.4, '#d9d0bc', { mark: '#2e2a28' });
  }
  c.mesh(k, {}, { glow: 2.4 });
  if (near) {
    c.fall([[21.3, 7.4, 11.2], [22.1, 6.6, 11.8], [22.8, 3.4, 12.3], [23.2, -0.5, 12.6]], { w: 0.9, speed: 2.4, alpha: 0.85 });
    // the reed field where it all begins
    const reed = c.kit('#c9b473');
    const r = mulberry(17);
    for (let i = 0; i < 9; i++) {
      const x = (r() - 0.5) * 0.45;
      const z = (r() - 0.5) * 0.45;
      const h = 0.55 + r() * 0.45;
      const lx = (r() - 0.5) * 0.3;
      const col = i % 3 ? '#c9b473' : '#e6d6a4';
      reed.tris([[x - 0.022, 0, z], [x + 0.022, 0, z], [x + lx, h, z]], { c: col, ao: 0.45 }).tris([[x + 0.022, 0, z], [x - 0.022, 0, z], [x + lx, h, z]], { c: col, ao: 0.45 });
      if (i % 2) reed.spire(0.035, 0.18, 4, { c: '#efe6c8', x: x + lx, y: h - 0.08, z });
    }
    const spots: { x: number; z: number; y: number; ry: number; s: number }[] = [];
    for (let i = 0; i < 900 && spots.length < 420; i++) {
      const a = r() * 6.28;
      const d = 0.55 + r() * 0.55;
      const x = 15.8 + Math.cos(a) * d * 5.6;
      const z = 8.5 + Math.sin(a) * d * 4.3;
      if ((x > 12.6 && x < 16.6 && z > 9) || Math.hypot(x - 12.2, z - 4.6) < 1.6) continue;
      spots.push({ x, z, y: Math.max(c.h(x, z), g - 0.16), ry: r() * 360, s: 0.8 + r() * 0.7 });
    }
    c.instances(reed, spots, { sway: 1.3, thin: 0.8 }, true);
  }
}

// ======================================================================= Senpo temple on Mount Kongo
function senpo(c: WorldCtx): void {
  const near = c.near;
  const g = MASSIF.senpo.top;
  const h = MASSIF.senpoOben.top;
  const k = c.kit(VERMILION);
  hall(k, { x: 27.2, y: g, z: -5.6, w: 4, d: 2.8, h: 1.55, ry: 8, near, roof: '#48524a' });
  hall(k, { x: 33, y: g, z: -2.4, w: 2.4, d: 1.8, h: 1.1, ry: -52, near, roof: '#48524a' });
  ishigaki(k, { x: 33, z: -13.6, y0: h - 0.3, y1: h + 0.9, w: 3.6, d: 3.4, near, seed: 31 });
  // five-storied pagoda
  k.at({ x: 33, y: h + 0.9, z: -13.6 }, () => {
    let y = 0;
    for (let i = 0; i < 5; i++) {
      const s = 2.3 - i * 0.24;
      k.box(s * 0.72, 0.72, s * 0.72, { c: PLASTER, y });
      for (const a of [0, 90, 180, 270]) k.at({ y, ry: a }, () => {
        for (const x of [-0.34, 0, 0.34]) k.box(0.07, 0.72, 0.05, { c: VERMILION, x: x * s, z: s * 0.37, ao: 0 });
        if (near) k.box(s * 0.18, 0.36, 0.02, { c: WIN, x: s * 0.17, z: s * 0.366, y: 0.12, glow: 0.8, ao: 0 });
      });
      k.eaves(s * 1.62, s * 0.3, s * 1.62, { c: '#48524a', y: y + 0.68, curl: s * 0.17, ridge: i === 4 ? 0.04 : 0.46 });
      y += 0.72 + s * 0.22;
    }
    k.cyl(0.03, 0.06, 1.5, { c: GOLD, y: y + 0.05, n: 6, glow: 0.3 });
    for (let i = 0; i < 5; i++) k.cyl(0.14 - i * 0.012, 0.14 - i * 0.012, 0.04, { c: GOLD, y: y + 0.5 + i * 0.18, n: 8, glow: 0.3 });
  });
  stairs(k, [31.8, g, -7.8], [34.6, h + 0.1, -11], 1.3, near);
  // the long stair up from the bridge
  torii(k, 23.4, g, -5.6, 1.7, 90);
  torii(k, 34.4, h, -10.8, 1.2, 36);
  // bell house
  k.at({ x: 31.4, y: g, z: 0.4 }, () => {
    k.box(1.6, 0.25, 1.6, { c: '#8a8273' });
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) k.cyl(0.07, 0.08, 1.4, { c: DARKWOOD, x: x * 0.6, z: z * 0.6, y: 0.2, n: 6 });
    k.lathe([[0.36, 0], [0.34, 0.45], [0.24, 0.66], [0.02, 0.74]], { c: '#4f6a58', y: 0.65, n: 12 });
    k.eaves(2.3, 0.8, 2.3, { c: '#48524a', y: 1.6, ridge: 0.05, curl: 0.24 });
  });
  if (near) {
    for (let i = 0; i < 6; i++) lantern(k, 23.8 + i * 0.95, g, -3.9 - (i % 2) * 0.1);
    for (let i = 0; i < 5; i++) soldier(k, 26 + i * 0.8, g, -2.4 + (i % 2) * 0.5, '#b0703a', (i * 70) % 90);
  }
  c.mesh(k, {}, { glow: 2.4 });
  // paper pinwheels along the way, turning in the mountain wind
  const wheel = c.kit('#c4402c');
  for (let i = 0; i < 6; i++) wheel.at({ rz: i * 60 }, () => wheel.tris([[0, 0, 0], [0.34, 0.05, 0.03], [0.25, 0.24, 0.03]], { c: i % 2 ? '#e8dcc0' : '#c4402c', ao: 0 }).tris([[0, 0, 0], [0.25, 0.24, 0.03], [0.34, 0.05, 0.03]], { c: i % 2 ? '#e8dcc0' : '#c4402c', ao: 0 }));
  const stick = c.kit(DARKWOOD);
  stick.cyl(0.02, 0.03, 0.8, { n: 4 });
  const spots: [number, number][] = [];
  for (let i = 0; i < (near ? 34 : 0); i++) spots.push([23.6 + (i % 17) * 0.56, -7.2 + Math.floor(i / 17) * 3.9 + Math.sin(i * 2.7) * 0.4]);
  if (spots.length) {
    c.instances(stick, spots.map(([x, z]) => ({ x, z, y: -0.02 })));
    const m = c.instances(wheel, spots.map(([x, z]) => ({ x, z, y: 0.8 })), { side: 2 });
    const M = new Matrix4();
    const q = new Quaternion();
    const v = new Vector3();
    const one = new Vector3(1, 1, 1);
    const Z = new Vector3(0, 0, 1);
    const y = spots.map(([x, z]) => c.h(x, z) + 0.8);
    c.tick((t) => {
      spots.forEach(([x, z], i) => {
        q.setFromAxisAngle(Z, t * (2.2 + (i % 4) * 0.5) + i);
        m.setMatrixAt(i, M.compose(v.set(x, y[i]!, z + 0.04), q, one));
      });
      m.instanceMatrix.needsUpdate = true;
    });
  }
}

// ======================================================================= sunken valley and the white serpent
function valley(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#6c6763');
  pillar(k, -17.5, -9, -2, 11.2, 3.4, 1.5, 41, near);
  pillar(k, -20.8, -14.5, -2, 7.5, 2.4, 0.9, 42, near);
  pillar(k, -19.5, 2.5, -2, 6, 1.9, 0.7, 43, near);
  // gun nests on the far wall
  const g = MASSIF.west.top;
  for (const [x, z, ry] of [[-25.6, -12, 70], [-26.4, -0.6, 100], [-31, -7, 90]] as const) {
    const y = c.h(x, z);
    k.at({ x, y: Math.max(y, g - 0.1), z, ry }, () => {
      for (const [px, pz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) k.box(0.14, 1.3, 0.14, { c: DARKWOOD, x: px * 0.6, z: pz * 0.5 });
      k.box(1.7, 0.12, 1.4, { c: WOOD, y: 1.3 }).box(1.7, 0.4, 0.08, { c: WOOD, y: 1.4, z: 0.66 }).roof(1.9, 0.55, 1.6, { c: '#6b5c3a', y: 2.15 });
      for (const px of [1, -1]) k.box(0.09, 0.8, 0.09, { c: DARKWOOD, x: px * 0.75, y: 1.4, z: -0.5 });
      if (near) soldier(k, 0, 1.42, 0.2, '#54606e');
    });
  }
  // a great stone figure cut into the cliff
  k.at({ x: -23.6, y: 3.6, z: -5.4, ry: 90, s: 1.5 }, () => {
    k.box(2.6, 0.4, 1.2, { c: '#77726a' });
    k.lathe([[1, 0.3], [0.62, 1.3], [0.34, 2]], { c: '#8a857a', n: 10 });
    k.ball(0.42, { c: '#948e82', y: 1.9, n: 10 }).hoop(0.62, 0.07, { c: '#77726a', y: 1.66, z: -0.26, n: 16 });
  });
  c.mesh(k, {}, {});

  // the serpent, coiled about the middle pillar, head turned to the castle
  const s = c.kit('#e4ddcb');
  const path: P3[] = [];
  const N = near ? 90 : 34;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = -1.2 + t * Math.PI * 2 * 2.6;
    const r = 3.2 - 1.3 * t + 0.2 * Math.sin(t * 17);
    path.push([-17.5 + Math.cos(a) * r, 0.2 + t * 10.6 + Math.sin(t * 23) * 0.16, -9 + Math.sin(a) * r]);
  }
  const last = path[path.length - 1]!;
  path.push([last[0] + 0.9, 12.6, last[2] + 0.9], [-15.6, 13.8, -6.8], [-14.3, 14.2, -5.4]);
  const rad = (t: number) => (t < 0.3 ? 0.14 + t * 2.4 : 0.86 - (t - 0.3) * 0.34);
  s.tube(path, rad, { c: '#e4ddcb', n: near ? 10 : 6 });
  // ridge of pale spines
  if (near) for (let i = 8; i < path.length - 2; i += 2) s.spire(0.14, 0.55, 4, { c: '#b9ac92', x: path[i]![0], y: path[i]![1] + rad(i / path.length) * 0.8, z: path[i]![2] });
  c.mesh(s, {}, { gloss: 0.25, paint: 0.8 });
  const head = c.kit('#e8e1cf');
  head.tube([[0, 0, -0.5], [0, 0.12, 0.3], [0, 0.1, 1.1], [0, 0.02, 1.9]], (t) => 0.62 + Math.sin(t * 3.14) * 0.3 - t * 0.55, { n: 10 });
  head.tube([[0, -0.3, -0.2], [0, -0.55, 0.6], [0, -0.78, 1.55]], (t) => 0.42 - t * 0.32, { c: '#cfc5ae', n: 8 });
  head.tube([[0, -0.22, 0.2], [0, -0.45, 1.2]], (t) => 0.24 - t * 0.16, { c: '#8f2a22', n: 6 });
  for (const e of [1, -1]) {
    head.ball(0.16, { c: '#ffb020', x: e * 0.55, y: 0.14, z: 0.85, n: 8, glow: 1.8, ao: 0 });
    head.box(0.05, 0.22, 0.05, { c: BLACK, x: e * 0.7, y: 0.17, z: 0.92, ao: 0 });
    head.spire(0.07, 0.42, 4, { c: '#f4eedc', x: e * 0.22, y: -0.1, z: 1.66, rx: 180 });
    head.tube([[e * 0.42, 0.45, 0.45], [e * 0.66, 0.8, -0.2], [e * 0.8, 0.95, -0.9]], (t) => 0.12 - t * 0.1, { c: '#b9ac92', n: 5 });
  }
  const hm = c.mesh(head, { x: -14.3, y: 14.2, z: -5.4, ry: 40, s: 1.15 }, { glow: 2.4, paint: 0.6 });
  c.tick((t) => {
    hm.position.y = 14.2 + Math.sin(t * 0.7) * 0.22;
    hm.rotation.y = 0.7 + Math.sin(t * 0.33) * 0.2;
  });
}

// ======================================================================= the depths and Mibu
function depths(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#8a857a');
  // a seated giant of mossy stone among the pools
  const y = c.h(-37.5, -28);
  k.at({ x: -37.5, y: y - 0.2, z: -28, ry: 40, s: 1.3 }, () => {
    k.lathe([[2, 0], [2.1, 0.35], [1.4, 0.8]], { c: '#59604a', n: 12 });
    k.lathe([[1.25, 0.6], [0.95, 1.7], [0.55, 2.5]], { c: '#6d7462', n: 12 });
    k.ball(0.62, { c: '#7d8472', y: 2.35, n: 12 }).ball(0.22, { c: '#6d7462', y: 3.45, n: 8 });
  });
  const pool = c.kit('#4f6a2c');
  for (const [x, z, rr] of [[-36, -25, 2], [-31.5, -28.5, 1.45], [-33, -22.5, 1.05]] as const) pool.cyl(rr, rr, 0.06, { c: '#3f5426', x, y: 1.44, z, n: 14, glow: 0.12, ao: 0 });
  c.mesh(pool, {}, { gloss: 0.8, glow: 1.2 });
  // water mill
  const my = c.h(-18.4, -34.2);
  k.at({ x: -18.6, y: my, z: -34.4, ry: 10 }, () => {
    k.box(2.4, 1.1, 1.7, { c: '#6b5a46' }).box(2.45, 0.2, 1.75, { c: DARKWOOD, y: 0.5 }).roof(3, 1.35, 2.4, { c: '#6e6238', y: 1.05, hip: 0.3 });
    k.box(0.3, 0.45, 0.03, { c: '#7fd8c8', x: -0.6, y: 0.35, z: 0.87, glow: 1.4, ao: 0 });
  });
  for (const [x, z, ry, s] of [[-23.5, -35, 34, 1], [-16, -36, -20, 0.85], [-22, -29.4, 60, 0.9], [-25.4, -32.6, -40, 0.8], [-15.4, -31.6, 80, 0.75]] as const) {
    k.at({ x, y: c.h(x, z) - 0.04, z, ry, s }, () => {
      k.box(1.5, 0.75, 1.1, { c: '#77684f' }).roof(2.1, 1.25, 1.8, { c: '#5f5838', y: 0.68, hip: 0.3 }).box(1.1, 0.12, 0.14, { c: DARKWOOD, y: 1.92 });
      k.box(0.26, 0.4, 0.03, { c: '#8fe0cc', x: 0.3, z: 0.57, glow: 1.2, ao: 0 });
    });
  }
  if (near) for (const [x, z] of [[-21, -34.6], [-19.6, -30.8], [-23.4, -32], [-16.6, -33]] as const) lantern(k, x, c.h(x, z), z, '#8fe0cc');
  c.mesh(k, {}, { glow: 2.4 });
  const w = c.kit('#6b5034');
  w.hoop(1.25, 0.1, { y: -1.25, n: near ? 20 : 8 });
  if (near) w.hoop(0.95, 0.06, { y: -0.95, n: 18 });
  for (let i = 0; i < 8; i++) w.beam([0, 0, 0], [Math.cos(i * 0.785) * 1.25, Math.sin(i * 0.785) * 1.25, 0], 0.09);
  for (let i = 0; i < (near ? 12 : 0); i++) w.box(0.32, 0.2, 0.5, { x: Math.cos(i * 0.524) * 1.25, y: Math.sin(i * 0.524) * 1.25 - 0.1, rz: i * 30 });
  const wm = c.mesh(w, { x: -18.4, y: my + 1.05, z: -33.1, ry: 10 });
  c.tick((t) => (wm.rotation.z = -t * 0.6));
  if (near) {
    for (const [x, z] of [[-35, -24], [-31, -27], [-37, -26], [-28, -30]] as const) c.plume({ x, z, y: 1.7, color: '#8fa672', n: 16, height: 2.4, size: [0.8, 2.6], alpha: 0.3, drift: [1, 0.3], life: 11 });
    c.plant('dead', { n: 46, size: [1, 2.2], area: (x, z) => (Math.hypot(x + 34, z + 26) < 9 ? 1 : 0), minH: 1.3, tint: ['#b8c0a8'] });
    c.plant('mushroom', { n: 70, size: [0.3, 0.8], tint: ['#b8e0c0', '#d0c8a0'], area: (x, z) => (Math.hypot(x + 33, z + 26) < 7 ? 1 : 0), minH: 1.3 });
  }
  c.glow({ x: -33, y: 3, z: -26, color: '#6fae70', size: 6, power: 0.16, pulse: 0.3 });
}

// ======================================================================= the palace above the clouds
const PAL = { x: 14, y: 21, z: -36 };

function palace(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#8a8478');
  // the island hangs free: rock narrowing to a point below
  k.at({ x: PAL.x, y: PAL.y, z: PAL.z }, () => {
    pillar(k, 0, 0, -1.6, 0, 6.1, 6, 62, near);
    // a bundle of crags hanging down, longest in the middle
    for (const [x, z, len, rr, seed] of [[0, 0, 9, 3, 61], [-3.2, 1.2, 6.2, 2.1, 63], [3.3, -0.6, 5.4, 2.2, 64], [0.6, 3.2, 4.6, 2, 65], [-1.2, -3.3, 5.2, 2.1, 66], [2.6, 2.6, 3.2, 1.6, 67], [-3.8, -2, 3.6, 1.6, 68], [4.4, 1.8, 2.4, 1.2, 69]] as const) {
      k.at({ x, y: -1, z, rx: 180 }, () => pillar(k, 0, 0, 0, len, rr, 0.25, seed, near));
    }
    const r = mulberry(5);
    for (let i = 0; i < (near ? 26 : 8); i++) {
      const a = r() * 6.28;
      const d = Math.sqrt(r()) * 4.6;
      k.spire(0.5 + r() * 0.8, 2 + r() * 3.5 * (1 - d / 6), 5, { c: ROCK[i % ROCK.length]!, x: Math.cos(a) * d, y: -1 - (1 - d / 5.5) * 3.5, z: Math.sin(a) * d, rx: 180 });
    }
    k.cyl(5.9, 6.2, 0.45, { c: '#a39a86', y: 0.1, n: near ? 22 : 12 });
    k.cyl(3.4, 3.4, 0.06, { c: '#3f8a92', x: 0.6, y: 0.56, z: 1.6, n: near ? 22 : 10, glow: 0.3, ao: 0 });
    hall(k, { x: -0.4, y: 0.5, z: -2.4, w: 4.4, d: 2.6, h: 1.6, near, roof: '#b08a42' });
    k.at({ x: -0.4, y: 3, z: -2.4 }, () => k.box(2.2, 0.9, 1.4, { c: PLASTER }).eaves(3.4, 0.95, 2.6, { c: '#b08a42', y: 0.85 }).ball(0.18, { c: GOLD, y: 1.9, n: 8, glow: 0.6 }));
    for (const s of [1, -1]) {
      hall(k, { x: s * 4.1 - 0.4, y: 0.5, z: -0.6, w: 1.5, d: 1.5, h: 1.05, ry: -s * 30, near, roof: '#b08a42' });
      dobei(k, [[s * 1.8 - 0.4, -2.6], [s * 3.6 - 0.4, -1.3]], 0.55, { near, h: 0.4 });
    }
    // arched red bridge over the pond
    for (let i = 0; i < 14; i += near ? 1 : 2) {
      const t = (i + 0.5) / 14;
      const x = -2.9 + t * 7;
      const y = 0.56 + Math.sin(Math.PI * t) * 0.8;
      k.box(0.54, 0.12, 0.85, { c: VERMILION, x, y, z: 2.2, rz: Math.cos(Math.PI * t) * 20, ao: 0 });
      if (i % 2 === 0) for (const s of [1, -1]) k.box(0.07, 0.42, 0.07, { c: VERMILION, x, y, z: 2.2 + s * 0.42 });
    }
    torii(k, 0.2, 0.5, 5, 1.4, 0);
    if (near) for (const [x, z] of [[-1.6, 4.4], [2, 4.4], [-4.6, 2], [4.8, 2.2]] as const) lantern(k, x, 0.55, z);
  });
  c.mesh(k, {}, { glow: 2.4 });
  // the great cherry that blooms out of season
  const t = giantTree({ h: 6.8, r: 3.6, bark: '#4a3638', leaf: '#c9788f', leafTip: '#f6ced8', seed: 9, limbs: near ? 8 : 4, leaves: near ? 0.85 : 0.1 });
  c.mesh(t.wood, { x: PAL.x - 4, y: PAL.y + 0.4, z: PAL.z - 1.4 });
  c.mesh(t.crown, { x: PAL.x - 4, y: PAL.y + 0.4, z: PAL.z - 1.4 }, { leaf: 1, thin: 0.9 });
  c.glow({ x: PAL.x, y: PAL.y + 2, z: PAL.z, color: '#ffc0cf', size: 8, power: 0.2 });
  if (near) {
    c.fall([[PAL.x + 3.4, PAL.y + 0.4, PAL.z + 4.4], [PAL.x + 3.9, PAL.y - 0.6, PAL.z + 5.3], [PAL.x + 4.1, PAL.y - 8, PAL.z + 5.6], [PAL.x + 4.2, PAL.y - 17, PAL.z + 5.7]], { w: 0.8, speed: 3, alpha: 0.7 });
    c.weather({ kind: 'petals', amount: 0.35, x: PAL.x - 2, z: PAL.z, reach: 9, height: 9, y: PAL.y - 1 });
  }
}

// ======================================================================= the dragon
function dragonAloft(c: WorldCtx): void {
  const N = c.near ? 56 : 14;
  const seg = c.kit('#cfe0d4');
  seg.ball(0.5, { n: c.near ? 10 : 5, c: '#b9d0c4', y: -0.5 });
  seg.spire(0.16, 0.6, 4, { c: '#f1e6b8', y: 0.3, rx: -25 });
  seg.box(0.5, 0.16, 0.5, { c: '#e9e2c6', y: -0.52, ao: 0 });
  const items = Array.from({ length: N }, () => ({ x: 0, z: 0 }));
  const body: InstancedMesh = c.instances(seg, items, { glow: 1 }, true);
  body.frustumCulled = false;
  const head = c.kit('#d5e4d8');
  head.tube([[0, 0, -0.4], [0, 0.1, 0.5], [0, 0, 1.5]], (t) => 0.62 - t * 0.36, { n: 8 });
  head.tube([[0, -0.3, 0], [0, -0.55, 1.2]], (t) => 0.26 - t * 0.17, { c: '#a9c2b6', n: 6 });
  for (const e of [1, -1]) {
    head.ball(0.13, { c: '#9ff4ff', x: e * 0.42, y: 0.18, z: 0.6, n: 6, glow: 2.4, ao: 0 });
    head.tube([[e * 0.3, 0.4, 0], [e * 0.7, 0.9, -0.6], [e * 0.6, 1.3, -1.4]], (t) => 0.12 - t * 0.1, { c: '#e8d9a0', n: 5 });
    head.tube([[e * 0.25, -0.1, 1.4], [e * 1, -0.1, 1.6], [e * 1.7, -0.7, 0.9]], (t) => 0.05 - t * 0.04, { c: '#f1e6b8', n: 4 });
    for (let i = 0; i < 3; i++) head.spire(0.15, 0.8 - i * 0.15, 4, { c: '#eef4ea', x: e * 0.42, y: 0.1 - i * 0.22, z: -0.2 - i * 0.14, rx: -70, rz: e * -35 });
  }
  const hm = c.mesh(head, {}, { glow: 2 });
  const at = (u: number, out: Vector3) => out.set(PAL.x - 1 + Math.cos(u) * 12, PAL.y + 7 + Math.sin(u * 2.3) * 2.2 + Math.sin(u * 7) * 0.7, PAL.z + 2 + Math.sin(u) * 6.4);
  const p = new Vector3();
  const q = new Vector3();
  const M = new Matrix4();
  const Q = new Quaternion();
  const S = new Vector3();
  const Z = new Vector3(0, 0, 1);
  const move = (t: number) => {
    const u = t * 0.22 + 2.4;
    for (let i = 0; i < N; i++) {
      const w = u - ((i + 1) * (c.near ? 0.042 : 0.16));
      at(w, p);
      at(w + 0.03, q).sub(p).normalize();
      Q.setFromUnitVectors(Z, q);
      const s = 1.05 * (1 - (i / N) * 0.82) * (c.near ? 1 : 1.3);
      body.setMatrixAt(i, M.compose(p, Q, S.setScalar(s)));
    }
    body.instanceMatrix.needsUpdate = true;
    at(u, p);
    at(u + 0.03, q).sub(p).normalize();
    hm.position.copy(p);
    hm.quaternion.setFromUnitVectors(Z, q);
  };
  move(0);
  c.tick(move);
}

// ======================================================================= the burning estate
function hirata(c: WorldCtx): void {
  const near = c.near;
  const g = MASSIF.hirata.top;
  const k = c.kit(WOOD);
  k.at({ x: -30.4, y: g, z: 28, ry: 26 }, () => {
    hall(k, { x: 0, y: 0, z: -0.6, w: 3.4, d: 2, h: 1.15, near, post: DARKWOOD, roof: '#3a3432' });
    // a wing already down to its frame
    for (const x of [2.4, 3.2, 4]) for (const z of [-0.8, 0.6]) k.box(0.13, 1.1 - (x > 3.5 ? 0.45 : 0), 0.13, { c: '#1d1613', x, z });
    k.beam([2.4, 1.1, -0.8], [4, 0.7, -0.8], 0.11, { c: '#1d1613' }).beam([2.4, 1.1, 0.6], [3.4, 0.2, 0.9], 0.11, { c: '#1d1613' });
    for (let i = 0; i < 6; i++) k.box(0.18, 0.08, 0.18, { c: '#ff6a18', x: 2.3 + (i % 3) * 0.7, y: 0.05, z: -0.5 + Math.floor(i / 3) * 0.8, glow: 1.6, ao: 0 });
    dobei(k, [[-3.4, -2.4], [-3.4, 2.2], [-1, 2.4]], 0, { near });
    dobei(k, [[1.2, 2.4], [3.2, 2]], 0, { near });
  });
  c.mesh(k, {}, { glow: 3 });
  c.fire({ x: -29.4, z: 27.6, y: 1.8, size: 1.1 });
  c.fire({ x: -27.6, z: 27, y: 0.4, size: 0.8 });
  c.glow({ x: -29.6, y: g + 2, z: 28.4, color: '#ff6a20', size: 5.5, power: 0.35, pulse: 0.2 });
  if (near) {
    c.fire({ x: -32.4, z: 29, y: 1.4, size: 0.7 });
    c.plume({ x: -29, z: 27.6, y: g + 2, color: '#6e605e', hot: '#5a2a1a', n: 60, height: 15, size: [0.8, 3.4], drift: [7, -2], life: 12, alpha: 0.75 });
    c.weather({ kind: 'embers', amount: 0.3, x: -29.5, z: 28, reach: 5, height: 7, y: g });
  }
}

/** Small maples with flat tiers of leaves, scattered where the bake marked them. */
function maples(c: WorldCtx, mask: string, n: number, size: number): void {
  if (!n) return;
  const tones = [
    ['#5e1a12', '#a83a20'],
    ['#7a3010', '#c86a24'],
    ['#4a1614', '#86281e'],
    ['#7a5214', '#c29430'],
  ] as const;
  const r = mulberry(mask.length * 101);
  tones.forEach(([lo, hi], t) => {
    const k = c.kit();
    k.tube([[0, 0, 0], [0.05, 0.28, 0.02], [-0.02, 0.55, 0]], (u) => 0.04 - u * 0.025, { c: '#2f231c', n: 4 });
    for (const [x, y, z, rr] of [[0, 0.55, 0, 0.23], [0.22, 0.4, 0.06, 0.17], [-0.2, 0.45, -0.07, 0.18], [0.02, 0.36, 0.2, 0.14], [-0.04, 0.72, 0.02, 0.13]] as const) {
      k.crown(rr, { c: lo, tip: hi, x, y, z, squash: 0.46, seed: t * 5 + Math.round(x * 40) + 20, n: 0, lumps: 0.5 });
    }
    const spots: { x: number; z: number; y: number; ry: number; s: number }[] = [];
    const want = Math.round((n / 4) * c.quality);
    for (let i = 0; i < want * 60 && spots.length < want; i++) {
      const x = (r() - 0.5) * 92;
      const z = (r() - 0.5) * 88;
      if (r() > c.mask(mask, x, z) || !c.dry(x, z) || c.slope(x, z) > 2.2) continue;
      spots.push({ x, z, y: -0.04, ry: r() * 360, s: size * (0.6 + r() * 0.7) });
    }
    c.instances(k, spots, { leaf: 0.8, thin: 0.8, sway: 0.7 });
  });
}

const build: SceneBuilder = (ctx) => {
  const near = ctx.near;
  castle(ctx);
  vorwerk(ctx);
  umland(ctx);
  tempel(ctx);
  sperre(ctx);
  senpo(ctx);
  valley(ctx);
  depths(ctx);
  palace(ctx);
  dragonAloft(ctx);
  hirata(ctx);

  // ---- bamboo bridges over the abysses
  const b = ctx.kit('#9d9455');
  bambooBridge(b, [0, 7.5, 11.8], [0, 3.9, 20.2], { near, w: 1.4, sag: 0.3 });
  bambooBridge(b, [9.6, 10.2, -5.6], [22.8, 11.6, -5.6], { near, w: 1.15 });
  bambooBridge(b, [-9.8, 10.1, -1.6], [-23.8, 9.2, -2.2], { near, w: 1.15 });
  bambooBridge(b, [-8.8, 3.8, 22.8], [-13.6, 6.5, 18.2], { near, w: 0.9 });
  bambooBridge(b, [-10.8, 3.7, 26.4], [-25.4, 4.5, 28.8], { near, w: 0.95 });
  bambooBridge(b, [5.8, 7.5, 8.4], [9.8, 7.3, 8.2], { near, w: 1, sag: 0.1 });
  bambooBridge(b, [-30.4, 9.1, -13.6], [-33.4, 2, -22], { near, w: 0.8, sag: 0.8 });
  ctx.mesh(b, {}, { paint: 0.6 });

  // ---- the forests
  maples(ctx, 'maple', near ? 1500 : 0, 0.75);
  maples(ctx, 'red', near ? 800 : 0, 0.9);
  ctx.plant('spruce', { mask: 'pine', n: 2000, size: [0.6, 1.4], maxSlope: 2.4, tint: ['#c8d0b8', '#a8b8a8', '#ffffff'] });
  ctx.plant('golden', { mask: 'gold', n: 300, size: [0.5, 1], maxSlope: 2.2, tint: ['#e8c890', '#d8b070'] });
  ctx.plant('spruce', { mask: 'deep', n: 500, size: [0.5, 1.2], tint: ['#8a9c90', '#a0b0a0'], seed: 3 });
  if (near) {
    ctx.plant('bamboo', { n: 200, size: [1.3, 2], tint: ['#e0d8a0', '#c0c890'], minH: 2, maxSlope: 2, area: (x, z) => (Math.hypot(x + 28.5, z - 4) < 4 ? 1 : 0) });
    ctx.plant('boulder', { n: 420, size: [0.2, 0.7], maxSlope: 2.6, minH: 1, tint: ['#c8c8d0'], area: (x, z) => (Math.abs(x) < 10 && z > -13 && z < 11.5 ? 0 : 1) });
    ctx.plant('bush', { n: 600, size: [0.3, 0.7], tint: ['#e8b070', '#c87850', '#a8a868'], minH: 1.5, area: (x, z) => (Math.abs(x) < 9.5 && z > -12.5 && z < 2.6 ? 0 : 1) });
    // mist caught between the crags
    ctx.clouds({ y: 2.2, n: 12, reach: 44, size: 0.6, alpha: 0.55, hole: 0.2, color: '#e6e2e0', speed: 0.35 });
    ctx.clouds({ y: 14, n: 4, reach: 62, size: 0.7, alpha: 0.35, hole: 0.75, color: '#f4e4d4' });
    ctx.weather({ kind: 'leaves', amount: 0.3, color: '#b8401f', size: 0.8, reach: 40, height: 24 });
    ctx.birds({ x: -6, y: 30, z: 0, n: 11, r: 15, size: 0.45, color: '#171414' });
    ctx.birds({ x: 18, y: 14, z: 6, n: 5, r: 8, size: 0.4, color: '#d8d4cc' });
  }
};

export default build;
