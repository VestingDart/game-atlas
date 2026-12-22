import { boat, bridge } from '../../engine/models';
import type { SceneBuilder } from '../../engine/world';
import { serpent } from './serpent';

const STONE = '#8a8c80';
const DARK = '#59625f';
const GOLD = '#d3a84c';
const WOOD = '#5a3f2a';
const LOG = '#6e4d31';
const THATCH = '#4c4a30';
const LIGHT = '#ffb35c';
const LAKE = 2;

const build: SceneBuilder = (ctx) => {
  serpent(ctx);

  // ---- Tyrs Tempel: rotunda on its island, the ring of bridges around it
  {
    const k = ctx.kit(STONE);
    k.cyl(3.9, 4.1, 0.5, { n: 24, c: DARK }).cyl(3.3, 3.5, 0.35, { n: 24, y: 0.5 });
    k.ring(12, 2.75, (q) => {
      q.cyl(0.2, 0.25, 2.3, { y: 0.85, n: 8 }).box(0.6, 0.2, 0.6, { y: 0.85 }).box(0.6, 0.25, 0.6, { y: 3.1 });
    });
    k.lathe([[3.05, 3.3], [3.05, 3.75], [2.5, 3.75], [2.5, 3.3]], { n: 24, c: '#9a9a8a', smooth: false });
    k.cyl(1.5, 1.7, 3.2, { y: 0.85, n: 12, smooth: false, c: '#9c9a88' });
    k.lathe([[2.0, 4.0], [1.85, 4.6], [1.35, 5.3], [0.6, 5.75], [0.3, 6.1], [0.01, 6.15]], { n: 16, c: '#3f6a62' });
    k.spire(0.28, 2.4, 6, { y: 6, c: GOLD });
    k.hoop(0.8, 0.07, { y: 6.7, c: GOLD, glow: 0.6 });
    k.ring(8, 1.6, (q) => q.windows(0.5, 1.2, 1, 1, { y: 2.0, z: 0.06, c: LIGHT, size: 0.28 }));
    k.ring(6, 3.75, (q) => q.box(0.4, 1.7, 0.4, { y: 0.4, top: 0.7, c: DARK }).spire(0.3, 0.55, 4, { y: 2.1, c: '#3f6a62' }));
    ctx.mesh(k, { x: 0, y: LAKE + 0.25, z: 3 }, { glow: 2.6 });

    // the travel ring in front of the rotunda: Weltentor
    const g = ctx.kit(GOLD);
    g.hoop(1.5, 0.2, { n: 32 }).hoop(1.15, 0.07, { y: 0.35, n: 32, c: '#9fe8ff', glow: 1.4 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.box(0.2, 0.3, 0.45, { x: Math.sin(a) * 1.5, y: 1.35 + Math.cos(a) * 1.5, rz: (-a * 180) / Math.PI, c: i % 3 ? '#a98438' : '#e6c46a' });
    }
    ctx.mesh(g, { x: 0, y: LAKE + 1.1, z: 6.45 }, { glow: 2.4, gloss: 0.5 });
    ctx.glow({ x: 0, y: LAKE + 2.6, z: 6.6, color: '#7fdcff', size: 1.9, power: 0.55, pulse: 0.3 });

    // Bifröst
    ctx.beam({ x: 0, z: 3, y: 6, color: '#9fdcff', height: 46, r: 0.28, power: 0.8 });
    ctx.beam({ x: 0, z: 3, y: 6, color: '#b48cff', height: 30, r: 0.6, power: 0.24 });
    ctx.beam({ x: 0, z: 3, y: 6, color: '#ffd27a', height: 20, r: 1.0, power: 0.12 });

    // circular causeway on piers
    const c = ctx.kit(STONE);
    const R = 7.6;
    const n = ctx.near ? 48 : 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const seg = (Math.PI * 2 * R) / n + 0.08;
      c.at({ x: Math.sin(a) * R, z: Math.cos(a) * R, ry: (a * 180) / Math.PI }, () => {
        c.box(seg, 0.22, 1.0, { y: 0.55 });
        c.box(seg, 0.2, 0.1, { y: 0.77, z: 0.46, c: '#a3a392' }).box(seg, 0.2, 0.1, { y: 0.77, z: -0.46, c: '#a3a392' });
        if (i % (n / 12) === 0) c.box(0.6, 1.5, 0.8, { y: -0.9, c: DARK }).box(0.3, 0.6, 0.3, { y: 0.75, z: 0.45, c: DARK }).box(0.12, 0.16, 0.12, { y: 1.35, z: 0.45, c: LIGHT, glow: 1 });
      });
    }
    ctx.mesh(c, { x: 0, y: LAKE, z: 3 }, { glow: 3 });
    // bridges to the island and out to the shores
    const br = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      ctx.mesh(bridge(len, { h: 0.75, w: 0.8, c: STONE, posts: true, arches: Math.max(2, Math.round(len / 2.4)) }), { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: LAKE - 0.05, ry: (Math.atan2(-(z1 - z0), x1 - x0) * 180) / Math.PI });
    };
    br(0, 10.6, 0, 21.5);
    br(-7.6, 3, -22.5, 3);
    br(0, 6.9, 0, 10.2);
    br(-4, 3, -7.2, 3);
    br(4, 3, 7.2, 3);
  }

  // ---- Haus von Kratos: log house with a steep roof, stump and wood pile
  {
    const x = -10;
    const z = 38;
    const k = ctx.kit(LOG);
    for (let i = 0; i < 6; i++) {
      const y = 0.18 + i * 0.3;
      for (const s of [1, -1]) {
        k.tube([[-1.75, y, s * 1.05], [1.75, y, s * 1.05]], 0.17, { n: 6, c: i % 2 ? LOG : WOOD });
        k.tube([[s * 1.55, y + 0.15, -1.25], [s * 1.55, y + 0.15, 1.25]], 0.17, { n: 6, c: i % 2 ? WOOD : LOG });
      }
    }
    k.roof(3.9, 1.8, 3.2, { c: THATCH, y: 1.85 });
    k.roof(4.0, 0.35, 0.9, { c: '#d8e2e4', y: 3.35 });
    for (const s of [1, -1]) {
      k.beam([s * 1.96, 1.85, 1.65], [s * 1.96, 4.1, -0.35], 0.14, { c: WOOD });
      k.beam([s * 1.96, 1.85, -1.65], [s * 1.96, 4.1, 0.35], 0.14, { c: WOOD });
    }
    k.box(0.75, 1.25, 0.12, { z: 1.2, c: '#2a1c12' }).windows(2.4, 0.5, 2, 1, { y: 0.7, z: 1.25, c: LIGHT, size: 0.3 });
    k.box(0.5, 1.4, 0.5, { x: -1.0, y: 2.5, z: -0.5, c: DARK });
    for (let i = 0; i < 9; i++) k.tube([[2.2, 0.15 + Math.floor(i / 3) * 0.24, -0.6 + (i % 3) * 0.28], [3.0, 0.15 + Math.floor(i / 3) * 0.24, -0.6 + (i % 3) * 0.28]], 0.13, { n: 6 });
    k.cyl(0.4, 0.45, 0.5, { x: 2.3, z: 1.9, n: 9, c: '#a07c4e' });
    k.tube([[-4.4, 0.35, 1.6], [-1.9, 0.4, 2.5]], (t) => 0.34 - t * 0.1, { n: 7, c: '#8a6a44' });
    ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.05, ry: -8, s: 1.15 }, { glow: 3 });
    ctx.plume({ x: x - 1.3, z: z - 0.7, y: ctx.h(x, z) + 4.6, color: '#c9ccc6', n: 16, height: 5, size: [0.35, 1.6], drift: [2.2, 0.6], alpha: 0.45 });
    ctx.fire({ x: x + 0.6, z: z + 3, size: 0.4 });
    ctx.glow({ x, y: ctx.h(x, z) + 1, z: z + 1.8, color: LIGHT, size: 2.4, power: 0.35 });
  }

  // ---- Haus der Hexe: a house under the shell of a giant turtle
  {
    const x = 20;
    const z = 28;
    const y = ctx.h(x, z);
    const k = ctx.kit('#54603f');
    k.lathe([[3.2, 1.3], [3.35, 1.65], [2.9, 2.5], [2.0, 3.25], [0.9, 3.65], [0.01, 3.75]], { n: 14, smooth: false, c: '#56603e' });
    k.lathe([[2.8, 1.0], [3.4, 1.3], [3.2, 1.55]], { n: 14, smooth: false, c: '#8a7a55' });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      k.rock(0.55, { x: Math.sin(a) * 2.3, y: 2.35, z: Math.cos(a) * 2.3, c: i % 2 ? '#6a6f4a' : '#454d33', squash: 0.45, seed: i });
    }
    // head and legs
    k.tube([[-2.6, 1.3, 0.6], [-3.9, 1.5, 1.0], [-4.7, 1.1, 1.3]], (t) => 0.7 - t * 0.2, { n: 8, c: '#6f7458' });
    k.ball(0.75, { x: -4.9, y: 0.45, z: 1.4, n: 10, squash: 0.8, c: '#747a5c' });
    for (const s of [1, -1]) k.box(0.08, 0.12, 0.14, { x: -5.45, y: 1.3, z: 1.4 + s * 0.35, c: '#ffd36a', glow: 0.8 });
    for (const [a, b] of [[-2.3, -2], [2.3, -2], [-2.2, 2.1], [2.4, 2]] as const) k.tube([[a * 0.7, 1.4, b * 0.7], [a, 0.9, b], [a * 1.12, 0, b * 1.12]], (t) => 0.75 - t * 0.2, { n: 8, c: '#5f654b' });
    // house between the legs
    k.box(2.2, 1.3, 1.6, { z: 0.9, c: LOG }).roof(2.5, 0.7, 2.0, { z: 0.9, y: 1.25, c: THATCH });
    k.box(0.55, 0.9, 0.1, { z: 1.72, c: '#2a1c12' }).windows(1.8, 0.4, 2, 1, { y: 0.55, z: 1.75, c: '#ffcf6a', size: 0.28 });
    ctx.mesh(k, { x, z, y: y - 0.05, ry: 20, s: 1.05 }, { glow: 3 });
    const green = ctx.kit('#8a6a24');
    for (const [dx, dz, r, h] of [[0.2, -0.3, 1.0, 3.5], [-1.4, 0.3, 0.7, 2.9], [1.5, 0.5, 0.75, 2.85], [0.6, -1.5, 0.65, 2.8], [-0.7, -1.4, 0.55, 2.8]] as const) {
      green.cyl(0.08, 0.14, r, { x: dx, z: dz, y: h - 0.2, c: '#d8d2c4', n: 5 });
      green.crown(r * 0.8, { x: dx, z: dz, y: h + r * 0.5, c: '#8a5a14', tip: '#e2b24a', squash: 1.1, seed: Math.round(r * 30) });
    }
    ctx.mesh(green, { x, z, y: y - 0.05, ry: 20, s: 1.05 }, { leaf: 1 });
    ctx.glow({ x: x + 0.6, y: y + 1, z: z + 2.2, color: '#ffc46a', size: 2.6, power: 0.45 });
    if (ctx.near) ctx.weather({ kind: 'fireflies', amount: 0.3, x, z: z + 1, y: y, reach: 6, height: 4 });
  }

  // ---- Zwergenschmiede on the western shore
  {
    const x = -23;
    const z = 18;
    const y = ctx.h(x, z);
    const k = ctx.kit(DARK);
    k.box(2.4, 1.5, 1.8, { x: -0.6, top: 0.9 }).roof(2.7, 0.9, 2.2, { x: -0.6, y: 1.5, c: '#3f3128' });
    k.tower(0.55, 3.2, { x: -1.5, z: -0.4, n: 8, c: '#6d6a62', merlons: 6 });
    k.box(1.2, 0.8, 1.0, { x: 1.2, z: 0.3, c: '#6d6a62' }).box(0.6, 0.35, 0.12, { x: 1.2, y: 0.2, z: 0.84, c: '#ff6a18', glow: 1.6 });
    k.box(0.3, 0.45, 0.3, { x: 0.6, z: 1.6, c: '#2c2c2e' }).box(0.8, 0.2, 0.34, { x: 0.65, y: 0.45, z: 1.6, c: '#45474c' });
    k.windows(1.6, 0.4, 3, 1, { x: -0.6, y: 0.6, z: 0.91, c: LIGHT, size: 0.2 });
    for (let i = 0; i < 2; i++) k.box(0.1, 1.8, 0.1, { x: 0.2 + i * 2, z: 2.1, c: WOOD });
    k.roof(2.4, 0.5, 1.2, { x: 1.2, z: 1.8, y: 1.75, c: '#7a3b2c' });
    ctx.mesh(k, { x, z, y: y - 0.05, ry: 55, s: 1.1 }, { glow: 3 });
    ctx.fire({ x: x + 0.6, z: z - 0.6, size: 0.45, y: 0.3 });
    ctx.plume({ x: x - 1.2, z: z + 1.0, y: y + 3.8, color: '#3f3a36', hot: '#ff8a3a', glow: 1.4, n: 18, height: 5, size: [0.4, 1.8], drift: [1.8, 0.4] });
  }

  // ---- ruins around the lake
  {
    const k = ctx.kit('#90907f');
    k.box(0.7, 3.4, 0.7, { x: -1.4, top: 0.85 }).box(0.7, 2.6, 0.7, { x: 1.4, top: 0.85 });
    k.hoop(1.4, 0.3, { y: 1.8, arc: 140, n: 12 }).box(1.0, 0.3, 1.0, { x: -1.4, y: 3.4 }).box(0.6, 0.5, 0.7, { x: 2.3, z: 0.5, ry: 30, rz: 18 });
    for (const [x, z, ry, s] of [[-19, -19, 30, 1.2], [20, 16, -50, 1], [-20, 8, 80, 0.8], [15, -21, -30, 1.3], [8, 24, 10, 0.9]] as const) ctx.mesh(k, { x, z, y: Math.max(ctx.h(x, z), LAKE) - 0.2, ry, s });
  }

  // ---- the path up the Mountain
  {
    const k = ctx.kit('#7a7d78');
    const y = ctx.h(0, -36);
    k.box(0.5, 1.6, 0.4, { top: 0.6 }).box(0.3, 0.9, 0.3, { x: 0.9, top: 0.6 }).box(0.3, 0.7, 0.3, { x: -0.8, top: 0.6 });
    ctx.mesh(k, { x: 0, z: -36, y: y - 0.35, s: 1.2 });
    ctx.glow({ x: 0, y: y + 1.8, z: -36, color: '#cfeaff', size: 3, power: 0.55, pulse: 0.25 });
    ctx.plume({ x: 0.3, z: -36, y: y + 0.5, color: '#eef4f6', n: 24, size: [1.2, 4], height: 2.5, drift: [8, 1], life: 9, alpha: 0.4 });
  }

  // ---- the boat
  {
    const b = ctx.mesh(boat({ s: 2.4, c: '#7a5232' }), {});
    ctx.travel(b, [[-15, LAKE + 0.08, 11], [-10, LAKE + 0.08, 9], [-9, LAKE + 0.08, 13], [-12, LAKE + 0.08, 17], [-17, LAKE + 0.08, 14]], { speed: 0.7, bob: 0.05 });
  }

  if (ctx.near) {
    const rocks = ctx.kit('#515c5e');
    rocks.rock(1, { seed: 3, squash: 1.3, rough: 0.6 });
    const items = [];
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + ctx.rnd() * 0.1;
      let r = 14;
      while (r < 32 && ctx.h(Math.sin(a) * r, Math.cos(a) * r + 1) < LAKE + 0.3) r += 0.4;
      const x = Math.sin(a) * (r - 0.3);
      const z = Math.cos(a) * (r - 0.3) + 1;
      items.push({ x, z, y: LAKE - 0.4, ry: ctx.rnd() * 360, s: 0.4 + ctx.rnd() * 0.8 }, { x: x * 1.05, z: z * 1.05, y: ctx.h(x * 1.05, z * 1.05) - 0.4, ry: ctx.rnd() * 360, s: 0.3 + ctx.rnd() * 0.6 });
    }
    ctx.instances(rocks, items, {}, true);
    ctx.plume({ x: -8, z: -14, y: 2.2, color: '#d6e4e2', n: 20, size: [3, 6], height: 0.6, spread: 9, life: 14, alpha: 0.2, drift: [3, 1] });
    ctx.plume({ x: 10, z: 12, y: 2.2, color: '#d6e4e2', n: 16, size: [2.5, 5], height: 0.6, spread: 7, life: 13, alpha: 0.18, drift: [3, 1] });
    ctx.weather({ kind: 'snow', amount: 0.2, z: 32, reach: 34, height: 16 });
    ctx.weather({ kind: 'leaves', amount: 0.25, x: -20, z: 10, reach: 24, height: 10, color: '#e8b64a' });
  }

  ctx.plant('autumnbirch', { mask: 'birch', n: 3600, size: [0.8, 1.5], tint: ['#ffffff', '#ffe0a0', '#f0b860'] });
  ctx.plant('pine', { mask: 'pine', n: 3000, size: [0.7, 1.5], tint: ['#8fb0b0', '#a8c0bc', '#7d9a9e'] });
  ctx.plant('snowpine', { mask: 'pine', n: 700, size: [0.7, 1.4], seed: 3 });
  ctx.plant('spruce', { mask: 'spruce', n: 3000, size: [0.8, 1.7], tint: ['#c4e0d8', '#a8c4c0'] });
  ctx.plant('boulder', { n: 500, size: [0.2, 0.7], maxSlope: 1.4, tint: ['#aab8b8', '#8c9a9c'] });
  ctx.clouds({ y: 17, n: 7, reach: 70, alpha: 0.34, hole: 0.82 });
  ctx.birds({ x: -8, y: 13, z: -6, n: 10, color: '#26282c' });
  ctx.birds({ x: 0, y: 22, z: -34, n: 7, color: '#2a2c30', r: 8 });
};
export default build;
