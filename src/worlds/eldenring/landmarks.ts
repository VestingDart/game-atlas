import { Group, Mesh } from 'three';
import { solidMaterial } from '../../engine/materials';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];
const LIGHT = '#ffbf5a';
const TAU = Math.PI * 2;

/** The skeleton of the ancient dragon Gransax, fallen into the streets of Leyndell. */
export function gransax(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit('#cdc3a6');
  const spine: P3[] = [[-4.6, 0.15, 1.6], [-3.2, 0.7, 0.6], [-1.6, 1.9, -0.1], [0, 2.4, -0.3], [1.5, 2.1, 0], [2.6, 2.6, 0.7], [3.3, 3.0, 1.5]];
  k.tube(spine, (t) => 0.07 + 0.24 * Math.sin(Math.min(1, t * 1.15) * Math.PI), { n: 7 });
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const px = -2.1 + t * 3.9;
    const py = 1.7 + Math.sin(t * Math.PI) * 0.65;
    for (const s of [-1, 1]) k.tube([[px, py, -0.15], [px + 0.1, py - 0.15, s * 0.85], [px + 0.2, py - 0.9, s * 1.05], [px + 0.25, 0, s * 0.7]], (q) => 0.1 * (1 - q * 0.8), { n: 4 });
  }
  // skull, jaws open
  k.at({ x: 3.6, y: 3.0, z: 1.8, ry: 55, rz: -12 }, () => {
    k.box(0.9, 0.5, 0.65, { x: 0.2, top: 0.75 }).box(0.8, 0.24, 0.4, { x: 0.95, y: 0.08, top: 0.7 }).box(1.0, 0.12, 0.36, { x: 0.7, y: -0.4, rz: -14 });
    for (const s of [-1, 1]) k.tube([[0, 0.4, s * 0.24], [-0.6, 0.85, s * 0.45], [-1.3, 0.95, s * 0.5]], (t) => 0.14 * (1 - t * 0.9), { n: 5 });
    for (let i = 0; i < 5; i++) k.spire(0.045, 0.2, 4, { x: 0.6 + i * 0.17, y: -0.06, z: 0.17, rz: 180 });
  });
  // one wing flung over the roofs
  const elbow: P3 = [-0.6, 3.9, -2.4];
  k.tube([[0, 2.4, -0.3], [-0.2, 3.5, -1.3], elbow], 0.15, { n: 5 });
  for (const tip of [[-4.6, 1.6, -3.4], [-3.4, 0.5, -4.6], [-1.2, 0.3, -5]] as P3[]) k.tube([elbow, [(elbow[0] + tip[0]) / 2, Math.max(elbow[1], tip[1]) - 0.1, (elbow[2] + tip[2]) / 2], tip], (t) => 0.11 * (1 - t * 0.85), { n: 4 });
  ctx.mesh(k, { x, z, ry: -12, s: 0.82, ground: true, y: -0.05 });
}

/** Stormveil: a dark, crowded castle on a cliff under a standing storm. */
export function stormveil(ctx: WorldCtx, x: number, z: number): void {
  const y = ctx.h(x, z);
  const k = ctx.kit('#7b766d');
  const roof = '#33404a';
  k.wall([[-2.3, -1.3], [0.6, -1.9], [2.4, -0.8], [2.1, 1.3], [-0.4, 1.9], [-2.4, 0.9]], 0.95, 0.3, { closed: true, c: '#6e6a61', merlon: 0.13 });
  for (const [px, pz, h] of [[-2.3, -1.3, 1.9], [0.6, -1.9, 2.3], [2.4, -0.8, 1.7], [2.1, 1.3, 2.0], [-0.4, 1.9, 1.6], [-2.4, 0.9, 2.2]] as const) k.tower(0.38, h, { x: px, z: pz, n: 9, merlons: 7 }).cone(0.34, 0.8, { x: px, z: pz, y: h + 0.1, n: 8, c: roof });
  // the keep and Godrick's high hall
  k.box(1.8, 1.7, 1.4, { x: -0.3, z: -0.4, c: '#726d64' }).roof(1.95, 0.75, 1.5, { x: -0.3, z: -0.4, y: 1.7, c: roof });
  k.tower(0.55, 3.6, { x: 0.7, z: -0.7, n: 10, c: '#837d72', merlons: 9 }).cone(0.55, 1.5, { x: 0.7, z: -0.7, y: 3.75, n: 9, c: roof });
  k.tower(0.3, 4.6, { x: -1.2, z: -0.8, n: 8, c: '#878176' }).cone(0.36, 1.3, { x: -1.2, z: -0.8, y: 4.6, n: 8, c: roof });
  for (const [px, pz] of [[0.25, -0.2], [1.15, -0.2], [1.15, -1.15]] as const) k.tower(0.14, 4.3, { x: px, z: pz, n: 6 }).spire(0.2, 0.75, 6, { x: px, z: pz, y: 4.3, c: roof });
  k.windows(1.4, 0.9, 5, 2, { x: -0.3, z: 0.32, y: 0.55, c: LIGHT, size: 0.11 });
  k.windows(0.3, 1.6, 1, 3, { x: 0.7, z: -0.14, y: 1.8, c: LIGHT, size: 0.11 });
  // gatehouse and the causeway up to it
  k.at({ x: 1.0, z: 1.75, ry: 18 }, () => k.box(1.1, 1.4, 0.6, { c: '#77726a' }).box(0.46, 0.75, 0.66, { c: '#231b14', ao: 0 }).roof(1.25, 0.55, 0.75, { y: 1.4, c: roof }));
  k.at({ x: 2.0, z: 3.2, ry: 32 }, () => k.box(0.55, 0.16, 3.0, { y: -0.2, rx: 10 }));
  ctx.mesh(k, { x, y: y - 0.2, z, s: 1.35 }, { glow: 3 });
  // the storm that never leaves
  ctx.plume({ x: x - 0.5, z: z - 0.5, y: y + 6.2, color: '#4b5058', n: ctx.near ? 26 : 10, size: [2.2, 3.6], height: 0.8, spread: 2.6, life: 20, alpha: 0.55, drift: [1.6, 0.4] });
  if (ctx.near) {
    const flash = ctx.glow({ x, y: y + 6.6, z, size: 4.5, color: '#a9c8ff', power: 1.4 });
    ctx.tick((t) => {
      const s = (t * 0.37) % 1;
      flash.visible = s < 0.03 || (s > 0.07 && s < 0.09);
    });
    ctx.weather({ kind: 'leaves', x, z, y: y - 1, reach: 7, height: 8, color: '#9a8a5a', amount: 0.25, speed: 1.8 });
  }
}

/** Raya Lucaria: thin blue-roofed towers around a great hall, under Rennala's moon. */
export function rayaLucaria(ctx: WorldCtx, x: number, z: number): void {
  const y = ctx.h(x, z);
  const k = ctx.kit('#9aa0a2');
  const roof = '#2f5a7a';
  const blue = '#7fd2ff';
  k.cyl(2.5, 2.7, 0.5, { n: 14, y: -0.2, c: '#70767a' });
  k.ring(12, 2.35, (q, i) => q.tower(0.2, i % 3 ? 0.75 : 1.5, { n: 8, roof: i % 3 ? 0.3 : 0.65, roofC: roof }));
  k.box(1.7, 1.5, 1.1, { z: 0.2 }).roof(1.85, 0.8, 1.2, { z: 0.2, y: 1.5, c: roof });
  k.cyl(0.72, 0.8, 2.7, { z: -0.65, n: 14 }).ball(0.78, { z: -0.65, y: 2.7, half: true, squash: 1.25, c: roof }).tower(0.12, 0.6, { z: -0.65, y: 3.6, n: 7, roof: 0.6, roofC: roof });
  for (const [px, pz, h] of [[-1.25, -0.3, 3.4], [1.25, -0.35, 3.9], [-0.95, 0.85, 2.4], [0.95, 0.85, 2.7], [0, -1.6, 4.6]] as const) k.tower(0.26, h, { x: px, z: pz, n: 9 }).cone(0.36, 1.25, { x: px, z: pz, y: h, n: 9, c: roof });
  k.windows(1.3, 0.8, 4, 2, { y: 0.35, z: 0.76, c: blue, size: 0.12 });
  k.windows(0.6, 1.5, 2, 4, { y: 0.7, x: 0, z: 0.08, c: blue, size: 0.09 });
  ctx.mesh(k, { x, y: y - 0.05, z, s: 1.18 }, { glow: 3 });
  const moon = ctx.kit('#cfe6ff');
  moon.ball(0.6, { glow: 1, n: 18, ao: 0 });
  ctx.mesh(moon, { x: x - 0.4, y: y + 9.5, z: z - 1.2 }, { glow: 0.8, paint: 1, noHaze: true });
  ctx.glow({ x: x - 0.4, y: y + 10.1, z: z - 1.2, size: 2.8, color: '#7fbcff', power: 0.4, pulse: 0.15 });
}

/** Volcano Manor, built into the flank of Mount Gelmir, with lava behind it. */
export function volcanoManor(ctx: WorldCtx, x: number, z: number): void {
  const y = ctx.h(x, z);
  const k = ctx.kit('#584a44');
  const roof = '#4a1f1a';
  k.box(3.4, 0.5, 1.9, { y: -0.3, c: '#3a302c' });
  k.box(1.8, 1.35, 1.0, { y: 0.2 }).roof(2.0, 0.9, 1.15, { y: 1.55, c: roof });
  for (const s of [-1, 1]) {
    k.box(0.85, 1.0, 1.3, { x: s * 1.2, y: 0.2, z: 0.15, c: '#64544c' }).roof(1.45, 0.65, 1.0, { x: s * 1.2, y: 1.2, z: 0.15, ry: 90, c: roof });
    k.tower(0.24, 2.5, { x: s * 1.75, z: -0.4, n: 8, roof: 0.8, roofC: roof });
  }
  k.tower(0.34, 2.9, { z: -0.5, n: 9, roof: 1.2, roofC: roof });
  k.windows(1.5, 0.7, 5, 2, { y: 0.45, z: 0.52, c: '#ff8a30', size: 0.12 });
  for (const s of [-1, 1]) k.windows(0.6, 0.6, 2, 2, { x: s * 1.2, y: 0.4, z: 0.82, c: '#ff8a30', size: 0.11 });
  ctx.mesh(k, { x, y: y - 0.05, z, ry: 20, s: 1.05 }, { glow: 3.5 });
  const top = ctx.h(-35, -21);
  ctx.plume({ x: -35, z: -21, y: top + 0.3, color: '#38302e', hot: '#ff7a22', glow: 2.2, n: ctx.near ? 30 : 12, height: 8, size: [1.0, 3.8], drift: [3.5, 1.2], life: 11, alpha: 0.62 });
  ctx.glow({ x: -35, z: -21, y: top + 0.6, size: 3.6, color: '#ff5a10', power: 0.7, pulse: 0.2 });
  for (const [dx, dz] of [[1, 0.35], [-0.45, 0.9], [0.45, -0.9]] as const) {
    const path: P3[] = [0.6, 2.2, 3.8, 5.6, 7.6].map((d) => {
      const px = -35 + dx * d + Math.sin(d * 1.7) * 0.4;
      const pz = -21 + dz * d + Math.cos(d * 1.3) * 0.3;
      return [px, ctx.h(px, pz) + 0.18, pz] as P3;
    });
    ctx.fall(path, { w: 0.55, color: '#ff5a12', glow: 2.1, speed: 0.6 });
  }
}

/** The Forge of the Giants: an iron cauldron as big as a village, held by chains. */
export function forge(ctx: WorldCtx, x: number, z: number): void {
  const y = ctx.h(x, z);
  const k = ctx.kit('#4a4642');
  k.lathe([[1.2, 0], [1.7, 0.35], [1.35, 0.85], [2.55, 1.6], [3.0, 2.5], [2.75, 2.55], [2.4, 1.9], [0.4, 1.35]], { n: 18, open: true });
  k.cyl(2.45, 2.45, 0.1, { y: 1.95, n: 18, c: '#ff7a1c', glow: 1, ao: 0 });
  k.lathe([[3.04, 2.25], [3.18, 2.4], [3.02, 2.62]], { n: 18, open: true, c: '#6a625a' });
  k.ring(5, 4.1, (q) => {
    q.box(0.7, 3.8, 0.55, { top: 0.55, c: '#8b8a86', y: -0.4 }).box(0.5, 0.5, 0.45, { y: 3.4, c: '#9a9994' });
    // chain links down to the rim
    for (let i = 0; i < 7; i++) q.hoop(0.11, 0.035, { z: -0.12 - i * 0.165, y: 3.4 - i * 0.15 - Math.sin((i / 6) * Math.PI) * 0.3, ry: i % 2 ? 90 : 0, rx: i % 2 ? 0 : 60, c: '#2e2b29' });
  });
  ctx.mesh(k, { x, y: y - 0.15, z }, { glow: 2.4, gloss: 0.15 });
  ctx.plume({ x, z, y: y + 2, color: '#ff8a20', hot: '#ffd070', add: true, glow: 2, n: ctx.near ? 20 : 8, size: [1.6, 0.4], height: 3, spread: 1.2, life: 1.7, alpha: 0.75, drift: [0.3, 0.1] });
  ctx.glow({ x, z, y: y + 2.6, size: 6, color: '#ff8424', power: 0.45, pulse: 0.15 });
  if (ctx.near) ctx.weather({ kind: 'snow', x: 27, z: -30, y: y - 4, reach: 14, height: 14, amount: 0.3 });
}

/** Caelid: huge rot fungus, a haze of spores, and the sick red light on the ground. */
export function caelid(ctx: WorldCtx): void {
  // crooked growths of rot: twisted stems that end in ragged, stacked shelves
  const rnd = ctx.rnd;
  const growth = (k: Kit, h: number, r: number, lean: number) => {
    for (let s = 0; s < 3; s++) {
      const a = s * 2.1;
      k.tube([[Math.sin(a) * r * 0.5, -0.3, Math.cos(a) * r * 0.5], [Math.sin(a + 1) * r * 0.16 + lean * 0.2, h * 0.42, Math.cos(a + 1) * r * 0.16], [lean * 0.7 + Math.sin(a + 2) * r * 0.2, h * 0.75, Math.cos(a + 2) * r * 0.2], [lean + Math.sin(a) * r * 0.45, h * (0.88 + s * 0.08), Math.cos(a) * r * 0.45]], (t) => r * 0.17 * (1.2 - t * 0.8), { n: 5, c: s ? '#4a2a22' : '#6a4032' });
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.9 + rnd();
      const y = h * (0.45 + i * 0.18);
      const w = r * (0.55 + rnd() * 0.35) * (i === 3 ? 1.15 : 0.8);
      k.rock(w, { x: lean * (y / h) + Math.sin(a) * r * 0.35, y, z: Math.cos(a) * r * 0.35, squash: 0.2, rough: 0.8, seed: Math.floor(rnd() * 30), c: i % 2 ? '#7e2014' : '#5c150f', tip: '#b4553a' });
      k.ball(w * 0.14, { x: lean * (y / h) + Math.sin(a) * r * 0.55, y: y + w * 0.4, z: Math.cos(a) * r * 0.55, c: '#ff7a4a', glow: 0.4, n: 6 });
    }
  };
  const k = ctx.kit('#7e2014');
  const spots: [number, number, number, number][] = [[18, 14, 3.2, 1.4], [25, 19, 2.2, 1.0], [15.5, 25, 2.4, 1.1], [39, 20, 3.8, 1.6], [27, 35, 2.0, 0.9], [42, 27, 2.4, 1.1], [21, 31, 1.6, 0.8], [36, 12, 1.8, 0.85], [28, 13, 1.4, 0.7]];
  spots.forEach(([x, z, h, r], i) => {
    k.at({ x, z, y: ctx.h(x, z), ry: i * 67 }, () => growth(k, h, r, (i % 2 ? 1 : -1) * h * 0.2));
    for (let j = 0; j < 3; j++) {
      const px = x + Math.sin(j * 2.3 + i) * r * 1.5;
      const pz = z + Math.cos(j * 2.3 + i) * r * 1.5;
      k.at({ x: px, z: pz, y: ctx.h(px, pz), ry: j * 40 }, () => growth(k, h * (0.24 + rnd() * 0.14), r * 0.4, 0.15));
    }
  });
  ctx.mesh(k, {}, { glow: 2, thin: 0.3 });
  ctx.glow({ x: 25, y: 5, z: 21, size: 15, color: '#a81a0c', power: 0.22, pulse: 0.2 });
  if (ctx.near) {
    for (const [x, z] of [[20, 19], [31, 16], [38, 30], [17, 33], [40, 14]] as const) ctx.plume({ x, z, ground: true, y: 0.2, color: '#a8382a', n: 13, size: [1.4, 3.2], height: 2.2, spread: 1.8, life: 13, alpha: 0.26, drift: [1.4, 0.5] });
    ctx.weather({ kind: 'spores', x: 29, z: 21, y: 1, reach: 16, height: 10, color: '#ff6a44', amount: 0.8 });
    ctx.birds({ x: 27, y: 8, z: 18, n: 9, r: 8, size: 0.85, color: '#141010', speed: 0.2 });
    // the rib cage of something very large
    const b = ctx.kit('#b7a590');
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.tube([[i * 0.55, 1.5 - i * 0.06, 0], [i * 0.55, 1.15, s * 0.8], [i * 0.55, 0, s * 0.85]], (t) => 0.1 * (1 - t * 0.7), { n: 4 });
    b.tube([[-0.4, 1.3, 0], [1.4, 1.62, 0], [3.4, 1.1, 0]], 0.14, { n: 5 });
    ctx.mesh(b, { x: 16, z: 20, ry: -35, ground: true });
  }
}

/** Crumbling Farum Azula: temple ruins turning slowly in a storm above the eastern sea. */
export function farumAzula(ctx: WorldCtx, x: number, y: number, z: number): void {
  const root = new Group();
  root.position.set(x, y, z);
  const mat = solidMaterial(ctx.air, { glow: 2 });
  const rnd = ctx.rnd;
  const stone = '#8d8677';
  const island = (k: Kit, r: number) => {
    k.cyl(r, r * 0.85, 0.35, { c: stone, n: 9, smooth: false });
    k.lathe([[0.05, -r * 1.5], [r * 0.45, -r * 0.8], [r * 0.85, 0]], { c: '#5d564a', n: 8, smooth: false });
  };
  const core = ctx.kit(stone);
  island(core, 2.2);
  core.at({ y: 0.35 }, () => {
    for (let i = 0; i < 6; i++) core.cyl(0.13, 0.16, i === 4 ? 0.7 : 1.6, { x: -1.25 + i * 0.5, z: -0.7, n: 8, c: '#a69d8a' }).cyl(0.13, 0.16, i % 3 === 1 ? 0.9 : 1.6, { x: -1.25 + i * 0.5, z: 0.7, n: 8, c: '#a69d8a' });
    core.box(3.0, 0.22, 0.4, { z: -0.7, y: 1.6, c: '#b0a793' }).roof(1.6, 0.5, 1.9, { x: -0.7, y: 1.82, c: '#5a5448' });
    core.tower(0.3, 2.6, { x: 0.3, n: 9, c: '#9a9280' }).cone(0.34, 0.9, { x: 0.3, y: 2.6, n: 9, c: '#5a5448' });
  });
  root.add(new Mesh(core.build(), mat));
  const debris = new Group();
  const n = ctx.near ? 22 : 8;
  for (let i = 0; i < n; i++) {
    const k = ctx.kit(stone);
    const r = i < 5 ? 0.7 + rnd() * 0.3 : 0.18 + rnd() * 0.3;
    island(k, r);
    if (i < 5) k.cyl(0.08, 0.1, 0.9, { y: 0.35, x: r * 0.4, c: '#a69d8a', n: 7 }).hoop(r * 0.45, 0.07, { y: 0.35, x: -r * 0.2, arc: 180, c: '#a69d8a' });
    const m = new Mesh(k.build(), mat);
    const a = (i / n) * TAU + rnd() * 0.4;
    const d = 3.2 + (i < 5 ? 0.4 : rnd() * 2.4);
    m.position.set(Math.sin(a) * d, (rnd() - 0.55) * 4, Math.cos(a) * d);
    m.rotation.set((rnd() - 0.5) * 0.7, rnd() * TAU, (rnd() - 0.5) * 0.7);
    debris.add(m);
  }
  root.add(debris);
  ctx.put(root, true);
  ctx.tick((t) => {
    debris.rotation.y = t * 0.09;
    root.position.y = y + Math.sin(t * 0.4) * 0.3;
  });
  ctx.plume({ x, z, y: y - 6, color: '#b9b2a2', n: ctx.near ? 26 : 8, size: [0.8, 3.4], height: 6, spread: 0.6, life: 9, alpha: 0.28, drift: [0.4, 0.2] });
}
