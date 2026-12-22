import { bridge, castle, dragon, longship, rockArch, statue } from '../../engine/models';
import type { SceneBuilder } from '../../engine/world';

const STONE = '#7d7a73';
const DARK = '#55565a';
const WOOD = '#5b4431';
const THATCH = '#776536';
const LIGHT = '#ffb35c';

const build: SceneBuilder = (ctx) => {
  // ---- Weißlauf: walled hill, three districts, Dragonsreach on top
  {
    const y = ctx.h(-2, 2);
    const k = ctx.kit(STONE);
    const ring = (r: number, n: number, from = 0) => Array.from({ length: n }, (_, i) => [Math.sin(((i + from) / n) * 6.283) * r, Math.cos(((i + from) / n) * 6.283) * r] as const);
    k.wall(ring(3.35, 12), 0.62, 0.2, { closed: true, c: '#8a8272' });
    ring(3.35, 12).forEach(([x, z], i) => k.tower(0.23, i % 3 === 1 ? 1.35 : 0.95, { x, z, c: '#8a8272', n: 9, merlons: 6 }));
    k.at({ x: 0, z: 3.35 }, () => k.box(0.9, 0.85, 0.5).box(0.4, 0.55, 0.54, { c: '#2a211b', ao: 0 }));
    // terrace for the keep
    k.slab([[-1.5, -2.3], [1.7, -2.4], [2.1, -0.6], [1.2, 0.3], [-1, 0.2]], 1.15, { c: '#6f6a61' });
    ctx.mesh(k, { y: y - 0.15 });
    const d = ctx.kit(WOOD);
    d.at({ x: 0.3, y: 1.0, z: -1.15, ry: 8 }, () => {
      d.box(1.5, 0.35, 2.1, { c: STONE, top: 0.95 });
      // three stacked halls with steep dragon-gabled roofs
      for (const [w, h, l, y0, z0] of [[1.35, 0.55, 2.0, 0.35, 0], [1.0, 0.95, 1.6, 0.75, -0.1], [0.62, 1.5, 1.0, 1.1, -0.25]] as const) {
        d.box(w, h, l, { c: '#6d5239', y: y0, z: z0 });
        d.roof(l * 1.16, w * 0.92, w * 1.34, { c: '#4b4633', y: y0 + h * 0.94, z: z0, ry: 90 });
        for (const s of [1, -1])
          for (const e of [1, -1]) d.beam([s * w * 0.05, y0 + h + w * 0.8, z0 + (e * l * 1.16) / 2], [-s * w * 0.2, y0 + h + w * 1.35, z0 + (e * l * 1.3) / 2], 0.05, { c: '#8a6a43' });
      }
      d.windows(0.8, 0.35, 5, 1, { y: 0.5, z: 1.01, c: LIGHT });
      d.windows(1.6, 0.3, 6, 1, { y: 0.5, x: 0.69, ry: 90, c: LIGHT }).windows(1.6, 0.3, 6, 1, { y: 0.5, x: -0.69, ry: -90, c: LIGHT });
      d.box(0.7, 0.12, 0.9, { c: '#7a6a55', z: 1.5 }).tower(0.2, 1.5, { x: 0.85, z: -0.9, c: STONE, n: 10, roof: 0.5, roofC: '#4b4633' });
    });
    ctx.mesh(d, { y: y - 0.1 }, { glow: 3 });
    ctx.town({ x: 0, z: 1.1, r: 2.9, n: 60, style: 'norse', size: 0.44, pattern: 'rings', lights: LIGHT, area: (x, z) => (Math.hypot(x, z) < 3 && z > 0.35 ? 1 : 0) });
    if (ctx.near) {
      ctx.fire({ x: 0, z: 0.9, size: 0.3 });
      for (const [x, z] of [[-4.6, 2.2], [4.4, 3], [-3.4, 4.8]] as const) ctx.mesh(ctx.kit(THATCH).box(0.7, 0.3, 0.5, { c: WOOD }).roof(0.9, 0.5, 0.75, { y: 0.28 }), { x, z, ry: x * 30, ground: true });
      // the giants' camps outside the gates
      ctx.fire({ x: -9, z: 3.5, size: 0.8 });
      ctx.fire({ x: -13.5, z: -5.5, size: 0.8 });
    }
  }

  // ---- Einsamkeit on its arch
  {
    const x = -20.6;
    const z = -37.3;
    ctx.mesh(rockArch(9.5, 5.2, { c: '#6d6a66', thick: 1.35, seed: 8 }), { x: x + 1.4, z: z + 0.9, ry: 28 });
    const k = ctx.kit('#8f897c');
    k.slab([[-3.6, -0.9], [-1, -1.35], [2.5, -1.1], [4, -0.3], [3.4, 0.9], [0, 1.2], [-3.4, 0.95]], 0.7, { c: '#6b6863' });
    k.at({ y: 0.7 }, () => {
      k.wall([[-3.4, -0.75], [-1, -1.15], [2.4, -0.95], [3.7, -0.25], [3.1, 0.75], [0, 1.0], [-3.2, 0.8]], 0.5, 0.14, { closed: true });
      k.at({ x: 2.7, s: 0.62 }, () => k.add(castle({ r: 1.3, h: 0.9, towers: 5, c: '#8f897c', roof: '#46525c' }).build()));
      k.box(1.1, 0.7, 0.7, { x: -2.3, c: '#9b9485' }).roof(1.2, 0.5, 0.86, { c: '#3f5a6b', x: -2.3, y: 0.7 }).tower(0.2, 1.9, { x: -2.95, n: 10, roof: 0.65, roofC: '#3f5a6b' }).tower(0.17, 1.5, { x: -1.7, z: 0.3, n: 10, roof: 0.55, roofC: '#3f5a6b' });
      k.tower(0.24, 2.4, { x: 0.5, z: -0.55, n: 12, roof: 0.8, roofC: '#46525c' });
      for (let i = 0; i < 12; i++) k.box(0.34, 0.34 + (i % 3) * 0.1, 0.3, { c: ['#9b8f77', '#857b69', '#a3977f'][i % 3], x: -1.3 + (i % 6) * 0.55, z: i > 5 ? 0.45 : -0.2 }).roof(0.4, 0.24, 0.38, { c: '#4e4a47', x: -1.3 + (i % 6) * 0.55, z: i > 5 ? 0.45 : -0.2, y: 0.34 + (i % 3) * 0.1 });
      k.windows(3, 0.2, 9, 1, { y: 0.35, z: 0.62, c: LIGHT, size: 0.07 });
    });
    ctx.mesh(k, { x: x + 1.2, y: 4.4, z: z + 0.8, ry: 28 }, { glow: 3 });
    if (ctx.near) {
      const s = ctx.mesh(longship({ s: 1.8 }), {});
      ctx.travel(s, [[-24, 0, -45], [-12, 0, -43], [-13, 0, -47], [-26, 0, -48]], { speed: 0.35, bob: 0.03 });
      ctx.mesh(longship({ s: 1.5, stripe: '#31505c' }), { x: -17, z: -40.4, ry: 70 });
    }
  }

  // ---- Windhelm: long bridge, black walls, Palast der Könige
  {
    const y = ctx.h(28, -14);
    const k = ctx.kit(DARK);
    k.wall([[-2.7, -1.6], [2.4, -1.9], [2.9, 1.3], [-2.4, 1.7]], 0.95, 0.32, { closed: true, merlon: 0.2 });
    for (const [x, z] of [[-2.7, -1.6], [2.4, -1.9], [2.9, 1.3], [-2.4, 1.7], [-0.5, 1.6], [0.7, 1.55]] as const) k.tower(0.36, 1.6, { x, z, n: 8, merlons: 7 });
    k.box(1.5, 1.35, 1.2, { z: -1.0, c: '#4b4c50' }).box(1.0, 2.1, 0.8, { z: -1.15, c: '#505155', top: 0.9 }).spire(0.62, 0.7, 4, { y: 2.1, z: -1.15, c: '#3b3c41', ry: 45 });
    for (const s of [1, -1]) k.tower(0.24, 2.0, { x: s * 0.95, z: -0.75, n: 8, roof: 0.55, roofC: '#3b3c41' });
    k.windows(1.2, 0.6, 5, 2, { y: 0.55, z: -0.39, c: LIGHT });
    ctx.mesh(k, { x: 28, y: y - 0.1, z: -14 }, { glow: 3 });
    ctx.mesh(bridge(5.4, { h: 1.15, w: 0.6, c: '#5a5b5f', posts: true }), { x: 28.1, z: -9.7, y: 0.1, ry: 90 });
    ctx.town({ x: 28, z: -13.6, r: 2.2, n: 26, style: 'norse', size: 0.5, tint: ['#c9d4dc', '#dfe7ec', '#aeb9c2'], lights: LIGHT, area: (x, z) => (z > -14.6 && z < -12.6 && Math.abs(x - 28) < 2.2 ? 1 : 0) });
  }

  // ---- Winterfeste: college on its pillar
  {
    const k = ctx.kit('#6f757c');
    k.rock(1.25, { c: '#666a6e', y: -0.4, seed: 4 }).cyl(1.25, 0.85, 3.3, { c: '#666a6e', y: -0.6, n: 9, smooth: false });
    k.at({ y: 2.7 }, () => {
      k.cyl(1.35, 1.25, 0.16, { n: 12 });
      k.wall(Array.from({ length: 12 }, (_, i) => [Math.sin(i * 0.5236) * 1.2, Math.cos(i * 0.5236) * 1.2] as const), 0.42, 0.1, { closed: true, merlon: 0.08 });
      k.tower(0.62, 1.55, { z: -0.6, n: 12, merlons: 8 }).tower(0.34, 1.25, { x: 0.95, z: 0.1, n: 10, merlons: 6 }).tower(0.34, 1.25, { x: -0.95, z: 0.1, n: 10, merlons: 6 });
      k.cyl(0.09, 0.09, 0.05, { c: '#7fd4ff', y: 0.42, n: 10, glow: 2 });
    });
    ctx.mesh(k, { x: 26.4, z: -36.4, y: 0.4 }, { glow: 3 });
    ctx.beam({ x: 26.4, z: -36.4, y: 3.4, color: '#6fc8ff', height: 5, r: 0.12, power: 0.8 });
    const b = ctx.kit('#6f757c');
    for (let i = 0; i < 6; i++) b.box(0.3, 0.1, 0.34, { z: i * 0.36, y: i * 0.13 });
    ctx.mesh(b, { x: 26.3, z: -34.0, y: ctx.h(26.3, -34) + 0.4, ry: 180 });
    ctx.town({ x: 25.6, z: -31.8, r: 1.6, n: 9, style: 'norse', size: 0.55, tint: ['#d5dde2'], lights: LIGHT });
  }

  // ---- Markarth: houses in the rock, brass domes, waterfalls
  {
    const y = ctx.h(-39.8, -2);
    const k = ctx.kit('#93866d');
    for (const [x, z, h, r] of [[-1.7, -1.4, 2.3, 0.75], [-2.0, 1.2, 1.9, 0.65], [-2.6, -0.1, 3.0, 0.8]] as const) {
      k.lathe([[r * 1.2, 0], [r, h * 0.3], [r * 0.95, h * 0.95], [r * 1.12, h]], { x, z, n: 8, smooth: false, c: '#8b8069' });
      k.ball(r * 0.82, { x, z, y: h, half: true, n: 12, c: '#b98b3e', squash: 0.8 }).spire(0.05, 0.5, 6, { x, z, y: h + r * 0.62, c: '#d3a650' });
      k.windows(r * 1.1, h * 0.6, 3, 3, { x: x + r * 0.99, z, y: h * 0.25, ry: 90, c: LIGHT, size: 0.09 });
    }
    k.wall([[1.2, -2.2], [1.5, 0], [1.2, 2.2]], 0.9, 0.3, { c: '#857a64' }).tower(0.3, 1.4, { x: 1.5, z: -0.5, c: '#857a64', n: 8, merlons: 6 }).tower(0.3, 1.4, { x: 1.5, z: 0.5, c: '#857a64', n: 8, merlons: 6 });
    for (let i = 0; i < 16; i++) k.box(0.45, 0.4, 0.4, { x: -1.0 + (i % 4) * 0.55, z: -1.5 + Math.floor(i / 4) * 0.95, y: (3 - (i % 4)) * 0.28, c: i % 2 ? '#9a8d74' : '#877b66' });
    ctx.mesh(k, { x: -40, y: y - 0.2, z: -2 }, { glow: 3, gloss: 0.12 });
    if (ctx.near) for (const z of [-3.4, -0.7]) ctx.fall([[-43.2, y + 3.6, z], [-42.2, y + 3.2, z], [-41.4, y + 1.0, z + 0.1], [-40.6, y + 0.2, z + 0.2]], { w: 0.4 });
  }

  // ---- Hoch-Hrothgar below the summit
  {
    const x = 8.4;
    const z = 8.4;
    const k = ctx.kit('#5e6066');
    k.box(1.6, 0.5, 1.0).box(1.1, 0.8, 0.7, { z: -0.05 }).box(0.5, 1.15, 0.5, { z: -0.1 });
    for (const s of [1, -1]) k.box(0.34, 0.95, 0.4, { x: s * 0.72, z: 0.25 }).spire(0.24, 0.3, 4, { x: s * 0.72, z: 0.25, y: 0.95, ry: 45 });
    k.windows(0.9, 0.3, 3, 1, { y: 0.15, z: 0.51, c: LIGHT });
    ctx.mesh(k, { x, z, ry: -70, ground: true, y: -0.1 }, { glow: 3 });
    if (ctx.near) {
      ctx.clouds({ y: 8.8, n: 7, reach: 17, size: 0.42, alpha: 0.42, hole: 0.3 });
      ctx.weather({ kind: 'snow', amount: 0.5, x: 12, z: 9, reach: 14, height: 12, y: 6 });
    }
  }

  // ---- Rifton on the lake, small villages
  {
    const k = ctx.kit(WOOD);
    k.wall([[-2.2, -1.9], [2.1, -2.0], [2.6, 1.2], [-2.4, 1.3]], 0.55, 0.16, { closed: true, c: '#7d6b52' });
    k.box(3.6, 0.1, 1.7, { z: 2.0, y: 0.12, c: '#6b5138' });
    for (let i = 0; i < 9; i++) k.cyl(0.05, 0.05, 0.6, { x: -1.7 + i * 0.42, z: 2.8, y: -0.3, n: 5 });
    k.box(1.2, 0.75, 0.8, { x: 0.8, z: -1.0, c: '#7d6b52' }).roof(1.4, 0.6, 1.05, { x: 0.8, z: -1.0, y: 0.75, c: '#5f4a2b' });
    ctx.mesh(k, { x: 37, z: 25.4, ground: true, y: -0.05 });
    ctx.town({ x: 37, z: 25.2, r: 2.1, n: 26, style: 'norse', size: 0.52, lights: LIGHT });
  }
  ctx.town({ x: -16, z: 21, r: 2.5, n: 11, style: 'norse', size: 0.5, lights: LIGHT });
  ctx.town({ x: 1.5, z: 11.6, r: 1.3, n: 8, style: 'norse', size: 0.5, lights: LIGHT });
  ctx.town({ x: 4, z: -31.3, r: 2.5, n: 11, style: 'norse', size: 0.5, tint: ['#dbe3e8'], lights: LIGHT });
  ctx.town({ x: -15, z: -24.5, r: 1.5, n: 8, style: 'norse', size: 0.5, tint: ['#b8c0b4'], lights: LIGHT });
  // the graveyard of Falkenring
  if (ctx.near) {
    const k = ctx.kit('#83857f');
    for (let i = 0; i < 30; i++) {
      const [x, z] = [(i % 6) * 0.42 - 1.05 + ctx.rnd() * 0.12, Math.floor(i / 6) * 0.36 + ctx.rnd() * 0.1];
      k.at({ x, z, ry: (ctx.rnd() - 0.5) * 24, rz: (ctx.rnd() - 0.5) * 12 }, () => k.box(0.13, 0.2 + ctx.rnd() * 0.1, 0.05, { y: -0.04 }));
    }
    ctx.mesh(k, { x: -17.2, z: 22.7, ry: -20, ground: true });
  }
  // Helgen still burns
  ctx.mesh(castle({ r: 1.0, h: 0.45, towers: 5, c: '#5f5a54', roof: '#2d2a29', keep: 0.7, lights: null }), { x: 3, z: 20, ground: true });
  ctx.fire({ x: 3.3, z: 20.5, size: 0.5 });
  ctx.plume({ x: 3, z: 20, y: 0.8, ground: true, color: '#4a4643', n: 22, height: 6, size: [0.5, 2.2], drift: [3, 1] });

  // hot springs of Ostmarsch
  if (ctx.near)
    for (const [x, z] of [[28, 1], [31, 4], [34, 0], [30, 6.5], [36, 5]] as const) ctx.plume({ x, z, ground: true, color: '#e6e8e4', n: 12, height: 2.6, size: [0.3, 1.2], alpha: 0.32 });

  // standing stones and a dragon wall on the plain
  const stones = ctx.kit('#77756f');
  stones.ring(3, 0.55, (q) => q.box(0.2, 1.0, 0.12, { top: 0.7 }));
  for (const [x, z] of [[-2.5, 15], [-26, -6], [17, -12]] as const) ctx.mesh(stones, { x, z, ground: true });
  ctx.mesh(statue({ h: 2.6, c: '#6f6d68', sword: true }), { x: -23, z: -4.5, ry: 60, ground: true });

  // no tree grows through a roof
  const VILLAGES = [[-16, 21, 3.1], [1.5, 11.6, 2], [4, -31.3, 3.1], [-15, -24.5, 2.1], [3, 20, 2.2], [37, 25.2, 2.6], [25.6, -31.8, 2.1]] as const;
  const open = (x: number, z: number): number => (VILLAGES.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) ? 0 : 1);
  ctx.plant('pine', { area: open, mask: 'pine', n: 7200, size: [0.45, 1.05], tint: ['#ffffff', '#cfd9b8', '#aebf9d'], maxH: 7 });
  ctx.plant('snowpine', { area: open, mask: 'snowpine', n: 3000, size: [0.45, 1.0] });
  ctx.plant('autumnbirch', { area: open, mask: 'birch', n: 3400, size: [0.45, 0.95], tint: ['#ffffff', '#ffd9a0', '#e8b070'] });
  ctx.plant('boulder', { n: 420, size: [0.15, 0.5], maxSlope: 1.2, tint: ['#ffffff', '#c9c4ba'] });
  ctx.plant('reed', { n: 500, size: [0.5, 0.8], area: (x, z) => (Math.hypot(x + 15, z + 27) < 6 ? 1 : 0) });
  ctx.weather({ kind: 'snow', amount: 0.8, z: -36, reach: 36, height: 16 });
  ctx.clouds({ y: 15.5, n: 7, reach: 66, alpha: 0.4 });
  ctx.birds({ x: -4, y: 9, z: 4, n: 12, color: '#3a3a3c' });

  // Alduin on his rounds
  const d = dragon(ctx.air, { s: 6.2, c: '#1f1d1e', wing: '#322b2b', glow: '#ff4a1a' });
  ctx.put(d.object, true);
  ctx.tick(d.tick);
  ctx.travel(d.object, [[-14, 13, 14], [4, 15.5, 22], [22, 17, 12], [17, 18.5, -6], [2, 14, -11], [-16, 11.5, -5]], { speed: 3.4, bank: 0.5 });
};
export default build;
