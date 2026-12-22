import { Group } from 'three';
import { mulberry, type Kit } from '../../engine/kit';
import { junk, pagoda, torii } from '../../engine/models';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { dobei, hall, ishigaki, keep, lantern, nobori, stairs } from '../sekiro/build';
import { wind } from './wind';

const YELLOW = '#e3ab2e';
const RED = '#a3271b';
const THATCH = '#8d7548';

/** Farmhouse under a steep thatched roof. */
function minka(k: Kit, x: number, y: number, z: number, ry: number, s: number, o: { roof?: string; w?: number } = {}): void {
  const w = o.w ?? 1.35;
  k.at({ x, y, z, ry, s }, () => {
    k.box(w, 0.55, 0.95, { y: -0.08, c: '#a78f6c', ao: 0.3 }).box(w * 1.02, 0.2, 0.97, { y: -0.08, c: '#46331f', ao: 0 });
    k.box(0.3, 0.32, 0.03, { c: '#ffb052', z: 0.48, y: 0.04, glow: 0.9, ao: 0 }).box(0.22, 0.2, 0.03, { c: '#ffb052', x: w * 0.33, z: 0.48, y: 0.14, glow: 0.7, ao: 0 });
    k.eaves(w * 1.4, 0.8, 1.55, { c: o.roof ?? THATCH, y: 0.42, curl: 0, ridge: 0.52 });
    k.box(w * 0.72, 0.09, 0.15, { c: '#4d3a24', y: 1.18, ao: 0 });
  });
}

/** Round felt tent of the invaders. */
function ger(k: Kit, x: number, y: number, z: number, r: number): void {
  k.at({ x, y, z }, () => {
    k.cyl(r, r * 1.05, r * 0.72, { c: '#ddd2ba', n: 14 }).cyl(r * 1.06, r * 1.07, r * 0.12, { c: RED, y: r * 0.36, n: 14, ao: 0 });
    k.cyl(r * 0.2, r * 1.12, r * 0.55, { c: '#c9bb9c', y: r * 0.7, n: 14 }).cyl(r * 0.24, r * 0.22, r * 0.1, { c: '#5b3d26', y: r * 1.24, n: 8 });
    k.box(r * 0.52, r * 0.56, r * 0.1, { c: RED, z: r * 1.02, ao: 0 });
  });
}

/** Watchtower on four legs. */
function lookout(k: Kit, x: number, y: number, z: number, s: number): void {
  k.at({ x, y, z, s }, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam([a * 0.45, -0.3, b * 0.45], [a * 0.3, 2.2, b * 0.3], 0.09, { c: '#5b4130' });
    k.box(0.95, 0.12, 0.95, { y: 2.1, c: '#6b4e36' }).box(0.9, 0.3, 0.9, { y: 2.2, c: '#4a3424' }).eaves(1.35, 0.5, 1.35, { y: 2.85, c: THATCH, curl: 0.02, ridge: 0.1 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam([a * 0.38, 2.4, b * 0.38], [a * 0.38, 2.9, b * 0.38], 0.06, { c: '#5b4130' });
    k.box(0.16, 0.16, 0.16, { y: 2.55, c: '#ffab4a', glow: 1.4, ao: 0 });
  });
}

/** The great castle of the jito: two stone terraces, corner towers and a keep of five roofs. */
function shimura(ctx: WorldCtx): void {
  const near = ctx.near;
  const k = ctx.kit();
  const g = ctx.h(0.6, -7.2);
  k.at({ x: 0.6, y: g - 0.35, z: -7.2, ry: -24, s: 0.4 }, () => {
    ishigaki(k, { x: 0, z: 0, y0: -2.4, y1: 2.6, w: 15.5, d: 12.5, near, seed: 3 });
    ishigaki(k, { x: -0.8, z: -1.4, y0: 2.5, y1: 5.2, w: 8.6, d: 7.4, near, seed: 5 });
    keep(k, { x: -0.8, y: 5.2, z: -1.4, w: 6.6, d: 5.6, tiers: 5, h: 1.75, near });
    keep(k, { x: 5.9, y: 2.6, z: 4.4, w: 2.9, d: 2.7, tiers: 2, h: 1.25, near });
    keep(k, { x: -6.2, y: 2.6, z: 4.5, w: 2.7, d: 2.5, tiers: 2, h: 1.2, near });
    keep(k, { x: 6, y: 2.6, z: -4.5, w: 2.6, d: 2.5, tiers: 3, h: 1.15, near });
    dobei(k, [[-7.3, 5.8], [7.3, 5.8], [7.3, -5.8], [-7.3, -5.8]], 2.6, { h: 0.8, near, closed: true });
    hall(k, { x: 1.6, y: 2.6, z: 4.6, w: 3.4, d: 1.7, h: 1.4, near });
    stairs(k, [1.6, 2.6, 6.1], [1.6, -1.2, 10.4], 2.2, near);
    if (near) {
      for (let i = 0; i < 9; i++) nobori(k, -6.8 + i * 1.7, 2.6, 6.4, YELLOW, { s: 1.15 });
      for (let i = 0; i < 6; i++) nobori(k, i % 2 ? 0.1 : 3.1, -0.9 + (5 - i) * 0.42, 7 + i * 0.6, YELLOW, { s: 1.1 });
    }
  });
  ctx.mesh(k, {}, { glow: 2.4 });
  if (!near) return;
  const v = ctx.kit();
  const r = mulberry(5);
  for (let i = 0; i < 12; i++) {
    const a = -1.1 + i * 0.24;
    const x = 0.6 + Math.sin(a) * (4.6 + r() * 0.8);
    const z = -7.2 + Math.cos(a) * (4.6 + r() * 0.8);
    if (Math.abs(a - -0.2) < 0.2 || !ctx.dry(x, z)) continue;
    minka(v, x, ctx.h(x, z), z, (a * 180) / Math.PI + r() * 30, 0.44 + r() * 0.14, { roof: i % 3 ? THATCH : '#5c5348' });
  }
  ctx.mesh(v, {}, { glow: 2.4 });
}

/** The occupied fortress on the bay: old walls, new masters. */
function kaneda(ctx: WorldCtx): void {
  const near = ctx.near;
  const k = ctx.kit();
  const g = ctx.h(-13.2, 13.4);
  k.at({ x: -13.2, y: g - 0.2, z: 13.4, ry: -12, s: 0.33 }, () => {
    ishigaki(k, { x: 0.4, z: -1.6, y0: -1.5, y1: 1.9, w: 9.4, d: 6.8, near, seed: 11 });
    keep(k, { x: 1.4, y: 1.9, z: -2.2, w: 4.6, d: 4, tiers: 3, h: 1.6, near, fish: false });
    keep(k, { x: -3.2, y: 1.9, z: -3.4, w: 2.1, d: 2, tiers: 2, h: 1.2, near, fish: false });
    dobei(k, [[-4.2, 1.7], [5, 1.7], [5, -4.9], [-4.2, -4.9]], 1.9, { h: 0.7, near, closed: true });
    stairs(k, [-0.6, 1.9, 1.9], [-0.6, 0, 4.4], 1.6, near);
    if (!near) return;
    // palisade of the camp in front
    for (let i = 0; i < 46; i++) {
      const a = -0.62 + (i / 45) * 4.4;
      const x = Math.cos(a) * 7.4;
      const z = 2.4 + Math.sin(a) * 5.2;
      if (Math.abs(x + 0.6) < 1 && z > 4) continue;
      k.spire(0.17, 1.35, 5, { x, z, y: -0.35, c: i % 3 ? '#6b4e36' : '#5a402c', rx: (i % 5) - 2, rz: (i % 4) - 1.5 });
    }
    for (const [x, z, r] of [[-3.6, 4.9, 1], [2.2, 5.2, 1.15], [4.8, 3.6, 0.85], [-5.4, 2.9, 0.8]] as const) ger(k, x, -0.05, z, r);
    for (const [x, z] of [[-2, 6.8], [1, 7], [6.2, 5], [-6.4, 4.6], [-1.6, 2.9], [0.5, 2.9]] as const) nobori(k, x, 0, z, RED, { s: 1.35, mark: '#d8b36a' });
    lookout(k, -6.6, 0, 1, 1);
    lookout(k, 6.6, 0, 1.2, 1);
  });
  ctx.mesh(k, {}, { glow: 2.4 });
  if (!near) return;
  ctx.fire({ x: -13.4, z: 15.3, size: 0.3 });
  ctx.fire({ x: -12.1, z: 15.6, size: 0.24 });
  ctx.plume({ x: -11.2, z: 12.6, y: g + 1.6, color: '#4a4240', hot: '#ff8a4a', n: 12, size: [0.3, 1.5], height: 5, life: 7, alpha: 0.55, drift: [1.8, 0.5] });
  // the shrine gate that stands in the bay
  const [tx, tz] = [-10.4, 6.4];
  const t = torii(2.5);
  for (const s of [-1, 1]) for (const d of [-1, 1]) t.cyl(0.07, 0.09, 1.5, { x: s * 0.95, z: d * 0.5, n: 6, c: '#a9331f' }).beam([s * 0.95, 1.05, d * 0.5], [s * 0.95, 1.05, 0], 0.07, { c: '#a9331f' });
  ctx.mesh(t, { x: tx, y: -0.35, z: tz, ry: -38 });
}

/** The golden temple among its ginkgo trees. */
function golden(ctx: WorldCtx): void {
  const near = ctx.near;
  const g = ctx.h(-18.4, 23.9);
  const k = ctx.kit();
  k.at({ x: -18.4, y: g, z: 23.9, ry: -34, s: 0.42 }, () => {
    hall(k, { x: 0, y: 0, z: -1.6, w: 5.6, d: 3.4, h: 1.9, near, roof: '#5d4a34' });
    k.box(3.2, 0.9, 1.9, { y: 3.2, z: -1.6, c: '#e8dfca' }).eaves(5, 1.5, 3.6, { y: 4, z: -1.6, c: '#5d4a34', curl: 0.4 }).ball(0.2, { y: 5.6, z: -1.6, c: '#e8b84a', glow: 0.6, n: 8 });
    hall(k, { x: 0.2, y: 0, z: 4.1, w: 2.6, d: 1.1, h: 1.5, near, roof: '#5d4a34', lit: false });
    k.at({ x: 4.4, z: -2.6 }, () => k.add(pagoda({ tiers: 5, w: 2.1, wood: '#93321f', roof: '#5d4a34', wall: '#e8dfca' })));
    if (!near) return;
    hall(k, { x: -4.2, y: 0, z: 0.8, w: 2.4, d: 1.8, h: 1.1, ry: 90, near, roof: '#5d4a34' });
    dobei(k, [[-1.4, 4.1], [-5.4, 4.1], [-5.4, -4.2], [6.4, -4.2], [6.4, 4.1], [1.9, 4.1]], 0, { h: 0.7, near });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) lantern(k, 0.2 + s * 0.8, 0, 3 - i * 0.75);
    k.box(1.1, 0.06, 5, { y: 0.02, z: 2.4, c: '#b7a88a', ao: 0 });
  });
  ctx.mesh(k, {}, { glow: 2.4 });
}

/** Where it all began: the landing beach and the fleet that will not end. */
function komoda(ctx: WorldCtx): void {
  const sails = ['#b8935c', '#a97f4c', '#c2a36c'];
  const spots: [number, number, number, number][] = [
    [-35.6, 23.6, 78, 2.6], [-36.4, 19.6, 96, 2.9], [-39.6, 16, 104, 2.5], [-40.2, 22.6, 88, 3.4], [-40.4, 28, 74, 2.7], [-44.4, 18.6, 98, 2.8],
    [-45.2, 25.2, 86, 3], [-44.6, 31, 72, 2.5], [-49.6, 21.8, 92, 2.7], [-49.4, 28.4, 80, 2.9], [-42.6, 35.4, 66, 2.4], [-48, 14, 106, 2.4],
  ];
  if (!ctx.near) {
    const k = ctx.kit('#8a6a44');
    for (const [x, z, ry, s] of spots) k.at({ x, z, ry, s, y: 0 }, () => k.box(0.3, 0.2, 1, { c: '#4a3020' }).box(0.03, 0.8, 0.5, { y: 0.15, c: '#b8935c' }));
    ctx.mesh(k);
    return;
  }
  spots.forEach(([x, z, ry, s], i) => {
    const g = new Group();
    g.add(ctx.mesh(junk({ s, sail: sails[i % 3], flag: RED, masts: s > 2.8 ? 3 : 2 }), {}, { sway: 0 }));
    g.position.set(x, 0, z);
    g.rotation.y = (ry * Math.PI) / 180;
    ctx.put(g);
    ctx.tick((t) => {
      g.position.y = Math.sin(t * 0.7 + i * 1.9) * 0.06 - 0.02;
      g.rotation.z = Math.sin(t * 0.55 + i) * 0.03;
    });
  });
  const k = ctx.kit();
  const h = (x: number, z: number) => ctx.h(x, z);
  for (const [x, z, r] of [[-30.4, 20, 0.42], [-29.6, 22.6, 0.36], [-31.2, 23.4, 0.34], [-31.4, 19.2, 0.3]] as const) ger(k, x, h(x, z), z, r);
  const r = mulberry(9);
  for (let i = 0; i < 34; i++) {
    const x = -33.4 + r() * 3;
    const z = 18.8 + r() * 5.6;
    if (h(x, z) < 0.08) continue;
    if (i % 3 === 0) nobori(k, x, h(x, z), z, i % 2 ? RED : YELLOW, { s: 0.42, ry: r() * 60 });
    else k.beam([x, h(x, z), z], [x + 0.2 - r() * 0.4, h(x, z) + 0.34, z + 0.16], 0.022, { c: '#3a2a1e' });
  }
  // landing boats
  for (const [x, z, a] of [[-33.6, 20.2, 84], [-33.7, 21.6, 96], [-33.4, 23, 78]] as const) k.at({ x, z, y: 0.04, ry: a, s: 0.8 }, () => k.box(0.26, 0.12, 0.9, { c: '#4a3020', top: 1.25 }).box(0.2, 0.05, 0.74, { y: 0.1, c: '#8a6a45', ao: 0 }));
  ctx.mesh(k, {}, { glow: 2 });
  ctx.fire({ x: -32, z: 20.6, size: 0.3 });
  ctx.fire({ x: -31, z: 22.4, size: 0.24 });
  ctx.fire({ x: -32.6, z: 22.8, size: 0.2 });
  ctx.plume({ x: -32, z: 20.6, y: 0.7, color: '#3c3634', hot: '#ff8a4a', n: 16, size: [0.3, 2], height: 7.5, life: 8, alpha: 0.6, drift: [2.6, 0.6] });
  ctx.plume({ x: -40.2, z: 22.6, y: 1.2, color: '#3c3634', hot: '#ff7a3a', n: 12, size: [0.3, 1.8], height: 6, life: 8, alpha: 0.5, drift: [2.4, 0.5] });
}

/** The smiths' settlement. */
function komatsu(ctx: WorldCtx): void {
  if (!ctx.near) return;
  const k = ctx.kit();
  const h = (x: number, z: number) => ctx.h(x, z);
  for (const [x, z, a, s] of [[-17.2, 29.6, 30, 0.62], [-15.5, 29.7, -34, 0.56], [-15.1, 30.9, -80, 0.5], [-17.6, 31, 74, 0.52], [-16.3, 31.8, 170, 0.5]] as const) minka(k, x, h(x, z), z, a, s, { roof: '#5d5146' });
  for (const [x, z, s] of [[-16.4, 30.3, 1], [-15.9, 30.9, 0.7]] as const) {
    k.at({ x, z, y: h(x, z), s }, () => k.cyl(0.24, 0.42, 0.7, { c: '#5a4a40', n: 10 }).cyl(0.15, 0.2, 0.4, { y: 0.68, c: '#44372f', n: 9 }).cyl(0.13, 0.13, 0.05, { y: 1.06, c: '#ff8a3a', glow: 2.2, n: 9, ao: 0 }).box(0.24, 0.24, 0.06, { z: 0.38, y: 0.04, c: '#ff7a2a', glow: 2.4, ao: 0, rx: -14 }));
    ctx.plume({ x, z, y: h(x, z) + 1.1 * s, color: '#6a5f58', hot: '#ffa050', n: 10, size: [0.16, 0.9], height: 3.4, life: 5.5, alpha: 0.5, drift: [1.1, 0.3] });
  }
  ctx.mesh(k, {}, { glow: 2.2 });
}

/** Village on the lake, rice terraces, the way up to the shrine. */
function omi(ctx: WorldCtx): void {
  if (!ctx.near) return;
  const k = ctx.kit();
  const h = (x: number, z: number) => ctx.h(x, z);
  for (const [x, z, a, s] of [[-5.4, -3.6, 40, 0.54], [-4.6, -4.2, 12, 0.5], [-3.7, -4, -10, 0.52], [-5.8, -2.5, 84, 0.5], [-5.3, -1.6, 110, 0.48], [-4.7, -2.7, 30, 0.6], [-3.9, -2.6, -40, 0.46], [-0.4, 1.5, 200, 0.46], [0.5, 0.6, 240, 0.44]] as const) minka(k, x, h(x, z), z, a, s);
  k.at({ x: -3.4, y: h(-3.4, -1.7), z: -1.7, ry: 50, s: 0.62 }, () => k.add(torii(1.3)));
  ctx.mesh(k, {}, { glow: 2.2 });
  // rice terraces with standing water
  const p = ctx.kit('#6f6a4a');
  const w = ctx.kit('#7fa3a8');
  for (let i = 0; i < 7; i++) {
    const [x, z] = [-7.4 + (i % 3) * 0.95, -4.7 + Math.floor(i / 3) * 0.85];
    const y = h(x, z);
    if (y < 0.1) continue;
    p.box(0.92, 0.3, 0.8, { x, z, y: y - 0.16, ry: 8 });
    w.box(0.8, 0.02, 0.68, { x, z, y: y + 0.145, ry: 8, ao: 0 });
  }
  ctx.mesh(p);
  ctx.mesh(w, {}, { gloss: 1 });
}

/** The temple in the snow, beside its frozen waterfall. */
function jogaku(ctx: WorldCtx): void {
  const near = ctx.near;
  const g = ctx.h(13.3, -26.1);
  const snow = '#cfd8df';
  const k = ctx.kit();
  k.at({ x: 13.3, y: g, z: -26.1, ry: -22, s: 0.42 }, () => {
    hall(k, { x: 0, y: 0, z: -1, w: 5, d: 3, h: 1.7, near, roof: snow, post: '#6b2f22' });
    k.at({ x: 4.4, z: -1.6 }, () => k.add(pagoda({ tiers: 3, w: 2, wood: '#6b2f22', roof: snow })));
    if (!near) return;
    hall(k, { x: -4, y: 0, z: 1.2, w: 2.2, d: 1.6, h: 1, ry: 80, near, roof: snow, post: '#6b2f22' });
    k.at({ z: 4.6, s: 1.9 }, () => k.add(torii(1.2, '#8f2f20')));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) lantern(k, s * 0.9, 0, 1.6 + i * 0.8);
  });
  ctx.mesh(k, {}, { glow: 2.4 });
  if (!near) return;
  // the fall, stopped in mid-air
  const [x0, z0] = [10.2, -28.4];
  const y0 = ctx.h(x0, z0);
  const cliff = ctx.kit('#7b8088');
  for (const [dx, dz, r, up, seed] of [[-0.6, -0.5, 1.3, 1.2, 4], [0.7, -0.6, 1.4, 1.1, 5], [-1.7, -0.1, 1, 0.5, 8], [1.9, -0.2, 1.1, 0.5, 9], [0.1, -1.3, 1.5, 1, 11], [-2.5, -0.7, 0.8, 0.2, 12], [2.8, -0.6, 0.8, 0.2, 14]] as const) {
    cliff.rock(r, { x: x0 + dx, y: y0 + up, z: z0 + dz, seed, squash: 1.35 }).rock(r * 0.74, { x: x0 + dx, y: y0 + up + r * 0.72, z: z0 + dz - 0.1, seed: seed + 20, squash: 0.6, c: '#dfe7ec' });
  }
  ctx.mesh(cliff);
  const ice = ctx.kit('#a9d6e6');
  const r = mulberry(23);
  for (let i = 0; i < 26; i++) {
    const x = x0 - 0.9 + (i / 25) * 1.8;
    const len = 1.5 + r() * 1.5;
    ice.spire(0.1 + r() * 0.1, len, 6, { x, y: y0 + 2.7, z: z0 + 0.95 + r() * 0.3 + Math.sin(i * 0.7) * 0.1, rx: 180, c: i % 3 ? '#a9d6e6' : '#dff3f8' });
  }
  ice.cyl(1.5, 1.6, 0.06, { x: x0, y: y0 + 0.06, z: z0 + 1.5, c: '#bfe2ec', n: 16 });
  ctx.mesh(ice, {}, { gloss: 1, glow: 0.4 });
}

/** The northern harbour, crowded with the invaders' ships. */
function izumi(ctx: WorldCtx): void {
  const spots: [number, number, number, number][] = [[38.4, -36.6, -84, 3], [39.6, -40.6, -96, 2.6], [40.6, -33.4, -70, 2.6]];
  if (!ctx.near) return;
  const k = ctx.kit();
  const h = (x: number, z: number) => ctx.h(x, z);
  const r = mulberry(31);
  for (let i = 0; i < 15; i++) {
    const x = 32 + (i % 5) * 0.85 + r() * 0.3;
    const z = -38.4 + Math.floor(i / 5) * 1.25 + r() * 0.3;
    if (!ctx.dry(x, z)) continue;
    minka(k, x, h(x, z), z, 60 + r() * 40, 0.46 + r() * 0.12, { roof: '#d3dbe0' });
  }
  for (const z of [-38, -36.2]) {
    for (let i = 0; i < 9; i++) k.cyl(0.05, 0.05, 0.8, { x: 35.3 + i * 0.3, z: z + (i % 2 ? 0.14 : -0.14), y: -0.5, c: '#4a3626', n: 5 });
    k.box(2.7, 0.06, 0.4, { x: 36.5, z, y: 0.22, c: '#7a5f42', ao: 0 });
  }
  for (const [x, z] of [[35, -39.2], [34.8, -35]] as const) lookout(k, x, h(x, z), z, 0.46);
  for (const [x, z] of [[35.2, -37.4], [35.1, -36.8], [33.4, -35.2]] as const) nobori(k, x, h(x, z), z, RED, { s: 0.5 });
  ctx.mesh(k, {}, { glow: 2.2 });
  spots.forEach(([x, z, ry, s], i) => {
    const g = new Group();
    g.add(ctx.mesh(junk({ s, flag: RED, masts: 3 })));
    g.position.set(x, 0, z);
    g.rotation.y = (ry * Math.PI) / 180;
    ctx.put(g);
    ctx.tick((t) => {
      g.position.y = Math.sin(t * 0.7 + i * 2.3) * 0.05;
      g.rotation.z = Math.sin(t * 0.5 + i) * 0.025;
    });
  });
}

/** Fort Sakai on Iki, burnt out years ago. */
function sakai(ctx: WorldCtx): void {
  const near = ctx.near;
  const g = ctx.h(24, 28);
  const k = ctx.kit();
  k.at({ x: 24, y: g - 0.1, z: 28, ry: -30, s: 0.36 }, () => {
    ishigaki(k, { x: 0, z: 0, y0: -1.6, y1: 1.6, w: 8, d: 6.4, near, seed: 17 });
    k.box(3.4, 1.7, 2.8, { x: 0.8, y: 1.6, z: -1, c: '#4a413a' }).box(1.1, 2.6, 0.4, { x: -0.6, y: 3.2, z: -2.2, c: '#3b332e', top: 0.6 }).box(0.4, 2, 2.2, { x: 2.3, y: 3.2, z: -1.1, c: '#3b332e', top: 0.5 });
    if (!near) return;
    k.at({ x: 0.2, y: 3.2, z: -0.4, rz: 17, rx: -9 }, () => k.eaves(4.2, 1, 3.6, { c: '#4b4a4c', curl: 0.3 }));
    for (let i = 0; i < 9; i++) k.beam([-1 + i * 0.45, 3.2, 0.4], [-1.2 + i * 0.5, 4.2 + ((i * 7) % 5) * 0.22, 0.2 + (i % 3) * 0.2], 0.12, { c: '#241d19' });
    dobei(k, [[-3.8, 3], [-1, 3]], 1.6, { h: 0.7, near });
    dobei(k, [[3.8, 1.8], [3.8, -2.9], [0.4, -2.9]], 1.6, { h: 0.7, near });
    for (const [x, z, r] of [[-5.4, 3.8, 0.9], [-2.8, 5.8, 1], [5.8, 3.6, 0.85]] as const) ger(k, x, -0.1, z, r);
    for (const [x, z] of [[-4, 5.4], [-1, 5], [4.6, 5]] as const) nobori(k, x, 0, z, '#5a3a78', { s: 1.4, mark: '#d8b36a' });
  });
  ctx.mesh(k, {}, { glow: 2 });
  if (near) ctx.plume({ x: 24.4, z: 27.4, y: g + 1.6, color: '#4a3f58', hot: '#8a6ab0', n: 12, size: [0.3, 1.6], height: 5, life: 7, alpha: 0.5, drift: [1.8, 0.4] });
}

const build: SceneBuilder = (ctx) => {
  ctx.plant('golden', { mask: 'golden', n: 2300, size: [0.3, 0.7] });
  ctx.plant('maple', { mask: 'maple', n: 1300, size: [0.28, 0.62] });
  ctx.plant('broad', { mask: 'broad', n: 5600, size: [0.28, 0.64], tint: ['#ffffff', '#d8e0a8', '#b9c98a'] });
  ctx.plant('snowpine', { mask: 'snow', n: 1700, size: [0.34, 0.8] });
  if (ctx.near) {
    const r = mulberry(17);
    const grass = ctx.kit('#cdbb8c');
    for (let i = 0; i < 7; i++) {
      const [x, z] = [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5];
      const [lx, lz] = [0.1 + r() * 0.2, (r() - 0.5) * 0.2];
      const h = 0.4 + r() * 0.3;
      grass.tris([[x - 0.02, 0, z], [x + 0.02, 0, z], [x + lx, h, z + lz], [x + 0.02, 0, z], [x - 0.02, 0, z], [x + lx, h, z + lz]], { c: '#a8a06a', ao: 0.4 });
      grass.spire(0.055, 0.26, 4, { x: x + lx * 0.9, y: h - 0.08, z: z + lz * 0.9, rz: -24, c: i % 3 ? '#fff8e6' : '#eadfc2' });
    }
    ctx.plant(grass, { mask: 'pampas', n: 3600, size: [0.5, 1], maxSlope: 1.1 });
    const lily = ctx.kit('#d92a1c');
    for (let i = 0; i < 4; i++) {
      const [x, z] = [(r() - 0.5) * 0.5, (r() - 0.5) * 0.5];
      lily.beam([x, 0, z], [x, 0.24, z], 0.018, { c: '#5f7a34' });
      for (let a = 0; a < 6; a++) lily.tris([[x, 0.24, z], [x + Math.cos(a) * 0.05, 0.25, z + Math.sin(a) * 0.05], [x + Math.cos(a + 0.4) * 0.16, 0.36, z + Math.sin(a + 0.4) * 0.16], [x, 0.24, z], [x + Math.cos(a + 0.4) * 0.16, 0.36, z + Math.sin(a + 0.4) * 0.16], [x + Math.cos(a) * 0.05, 0.25, z + Math.sin(a) * 0.05]], { c: a % 2 ? '#e03a22' : '#c0201a', ao: 0 });
    }
    ctx.plant(lily, { mask: 'lily', n: 1500, size: [0.7, 1.15] });
    const heather = ctx.kit('#8a63a8');
    for (let i = 0; i < 5; i++) heather.ball(0.1, { x: (r() - 0.5) * 0.5, z: (r() - 0.5) * 0.5, y: 0.05, n: 5, half: true, c: i % 2 ? '#a07cc0' : '#7a5498' });
    ctx.plant(heather, { mask: 'heather', n: 900, size: [0.6, 1.1] });
  }

  shimura(ctx);
  kaneda(ctx);
  golden(ctx);
  komoda(ctx);
  komatsu(ctx);
  omi(ctx);
  jogaku(ctx);
  izumi(ctx);
  sakai(ctx);

  wind(ctx, [
    { via: [[-36, 40], [-29, 31], [-22, 25], [-15, 17], [-9, 6], [-3, -4], [3, -11]], curl: 0.42 },
    { via: [[-32, 44], [-24, 34], [-16, 27], [-9, 17], [-4, 6], [1, -3]], up: 2, curl: 0.62 },
    { via: [[-40, 27], [-31, 22], [-23, 17], [-14, 9], [-6, 0], [0, -8]], up: 1.8, curl: 0.3 },
    { via: [[-8, 4], [-1, -8], [6, -18], [14, -27], [24, -34], [35, -44]], up: 1.7, curl: 0.55 },
    { via: [[-2, 9], [5, -4], [11, -16], [20, -26], [31, -34]], up: 2.1, curl: 0.35 },
    { via: [[16, 38], [21, 31], [27, 25], [33, 17], [39, 6]], up: 1.6, curl: 0.5 },
  ]);
  ctx.clouds({ y: 17, n: 7, alpha: 0.34 });
  ctx.weather({ kind: 'leaves' });
  ctx.birds({ x: -8, y: 8, z: 8, n: 16 });
  ctx.birds({ x: 30, y: 7, z: -30, n: 12 });
};
export default build;
