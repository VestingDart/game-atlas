import { Group } from 'three';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';
import { LEVEL } from './shape';

/*
 * The contents of the nine realms, each in the units of its own block (about six of them are one world unit).
 */

const LIGHT = '#ffb35c';
const L = LEVEL;

export function midgard(c: WorldCtx): void {
  // Tyr's temple, frozen into the lake
  const k = c.kit('#8796a2');
  k.cyl(1.5, 1.7, 0.4, { n: 16, c: '#5f7080' });
  k.ring(8, 1.15, (q) => q.cyl(0.11, 0.13, 1.2, { y: 0.4, n: 6 }));
  k.lathe([[1.35, 1.6], [1.35, 1.85], [0.9, 2.3], [0.35, 2.55], [0.01, 2.6]], { n: 14, c: '#557a86' });
  k.spire(0.14, 1.1, 6, { y: 2.55, c: '#cfae62' }).hoop(0.55, 0.09, { z: 1.5, y: 0.4, c: '#cfae62' });
  c.mesh(k, { x: 0, z: 8, y: c.h(0, 8) - 0.05 }, { gloss: 0.3 });
  c.glow({ x: 0, y: c.h(0, 8) + 0.95, z: 9.5, color: '#8fdcff', size: 1.2, power: 0.5, pulse: 0.3 });

  c.town({ x: -10.5, z: 14, r: 1.6, n: 7, style: 'norse', size: 0.85, tint: ['#d5dde2', '#bcc8d0'], lights: LIGHT });
  c.fire({ x: -9.2, z: 13.4, size: 0.35 });

  // the wolf sled circling on the ice
  const sled = c.kit('#6a4a30');
  sled.box(0.8, 0.12, 1.3, { y: 0.22, z: -1.2 }).box(0.8, 0.45, 0.12, { y: 0.3, z: -1.82 });
  for (const s of [1, -1]) sled.tube([[s * 0.42, 0.06, -2], [s * 0.42, 0.04, -0.6], [s * 0.42, 0.3, -0.3]], 0.05, { n: 4, c: '#2e241c' });
  sled.box(0.26, 0.55, 0.26, { y: 0.34, z: -1.45, c: '#7a2e24' }).ball(0.14, { y: 0.86, z: -1.45, c: '#d8c0a8', n: 6 });
  sled.box(0.2, 0.34, 0.2, { y: 0.34, z: -0.95, c: '#4f6a4a' }).ball(0.11, { y: 0.66, z: -0.95, c: '#d8c0a8', n: 6 });
  for (const s of [1, -1]) {
    sled.at({ x: s * 0.35, z: 0.55 }, (w) => {
      w.box(0.28, 0.3, 0.78, { y: 0.28, c: s > 0 ? '#aeb6bc' : '#4a525a' });
      w.box(0.24, 0.26, 0.32, { y: 0.48, z: 0.48, c: s > 0 ? '#c4ccd0' : '#59626a' }).box(0.12, 0.12, 0.2, { y: 0.5, z: 0.72, c: '#30363c' });
      for (const e of [1, -1]) w.spire(0.06, 0.16, 4, { x: e * 0.08, y: 0.72, z: 0.42, c: '#30363c' }).box(0.07, 0.3, 0.09, { x: e * 0.09, z: 0.28, c: '#565e66' }).box(0.07, 0.3, 0.09, { x: e * 0.09, z: -0.28, c: '#565e66' });
      w.tube([[0, 0.5, -0.38], [0, 0.66, -0.68]], 0.05, { n: 4, c: '#8a949c' });
    });
    sled.beam([s * 0.3, 0.4, 0.2], [s * 0.3, 0.32, -0.6], 0.03, { c: '#2a1c14' });
  }
  const m = c.mesh(sled, { s: 1.15 });
  const y = L - 0.1;
  c.travel(m, [[-5.5, y, 6], [1, y, 4], [6, y, 8], [3, y, 12], [-3, y, 12.5], [-6.5, y, 10]], { speed: 1.4, bank: 0.2 });

  c.plant('snowpine', { mask: 'pine', n: 1500, size: [0.6, 1.3] });
  c.plant('spruce', { mask: 'pine', n: 700, size: [0.6, 1.2], seed: 4, tint: ['#a8c8d0', '#88a8b8'] });
  c.plant('boulder', { n: 110, size: [0.2, 0.55], maxSlope: 1.3, tint: ['#aac0d0', '#8ca0b0'] });
  c.weather({ kind: 'snow', amount: 0.3, z: 6, reach: 19, height: 12, y: 8, size: 0.7 });
}

function asgard(c: WorldCtx): void {
  // the great wall with its gate towers
  const w = c.kit('#b3a488');
  const n = 36;
  const ring = Array.from({ length: n + 1 }, (_, i) => {
    const a = 0.2 + (i / n) * (Math.PI * 2 - 0.4);
    return [Math.sin(a) * 33, Math.cos(a) * 28] as const;
  });
  for (let i = 0; i < n; i++) {
    const [ax, az] = ring[i]!;
    const [bx, bz] = ring[i + 1]!;
    const base = Math.min(c.h(ax, az), c.h(bx, bz)) - 1;
    w.wall([[ax, az], [bx, bz]], 7.5, 2.2, { y: base, merlon: 1.2 });
    if (i % 4 === 0) w.tower(2.1, 10.5, { x: ax, z: az, y: base, n: 8, merlons: 7, c: '#c4b494' });
  }
  for (const s of [-1, 1]) w.tower(2.7, 14, { x: s * 6.6, z: 27.4, y: c.h(s * 6.6, 27.4) - 1, n: 10, c: '#c4b494', roof: 5, roofC: '#c69a3c' });
  c.mesh(w);
  // Odin's hall: three gabled tiers under golden shingles
  const h = c.kit('#8a6a46');
  h.box(20, 1.4, 14, { c: '#a3937a' });
  for (const [wd, ht, ln, y0] of [[15, 4, 11, 1.4], [11, 7.5, 8.5, 3.4], [6.5, 12, 5, 6]] as const) {
    h.box(wd, ht, ln, { c: '#7a5a3c', y: y0 });
    h.roof(wd * 1.16, ln * 0.8, ln * 1.32, { c: '#d3a63e', y: y0 + ht - 0.3 });
    for (const s of [1, -1]) for (const e of [1, -1]) h.beam([s * wd * 0.58, y0 + ht - 0.2 + ln * 0.62, e * ln * 0.15], [s * wd * 0.66, y0 + ht + ln * 1.25, -e * ln * 0.24], 0.45, { c: '#e8c566' });
    h.windows(wd * 0.8, 1.6, Math.round(wd / 2), 1, { y: y0 + 1.2, z: ln / 2 + 0.05, c: '#ffcf70', size: 0.75 });
  }
  c.mesh(h, { x: 0, z: -4, y: c.h(0, -4) - 0.2 }, { glow: 2.6, gloss: 0.25 });
  c.town({ x: 0, z: 10, r: 15, n: 30, style: 'norse', size: 3, lights: LIGHT, area: (x, z) => (Math.abs(x) < 3 || z < 5 || Math.hypot(x, z * 1.2) > 26 ? 0 : 1) });
  c.glow({ x: 0, y: c.h(0, -4) + 14, z: -4, color: '#ffd27a', size: 13, power: 0.25 });
  c.plant('broad', { mask: 'broad', n: 500, size: [2.6, 4.4], tint: ['#e8e0a0', '#ffffff'] });
  c.plant('golden', { n: 80, size: [2.2, 3.6], area: (x, z) => (Math.hypot(x, z * 1.2) > 13 && Math.hypot(x, z * 1.2) < 29 ? 1 : 0) });
}

function alfheim(c: WorldCtx): void {
  // the temple and its column of light
  const k = c.kit('#e2d6c4');
  const y = c.h(0, -2);
  k.cyl(9.5, 10.5, 1.2, { n: 20, c: '#b6a6a0' }).cyl(7.5, 8, 1, { n: 20, y: 1.2 });
  k.ring(8, 6.6, (q) => q.box(1.2, 7, 1.2, { y: 2, top: 0.6 }).spire(0.7, 2.6, 4, { y: 9, c: '#8fd8d0' }));
  k.lathe([[4, 2.2], [2.6, 7], [2.1, 13], [1.2, 17], [1.5, 18]], { n: 10, smooth: false });
  k.ring(4, 3.6, (q) => q.tube([[0, 2, 1.6], [0, 9, 0.2], [0, 15, -1.4]], (t) => 0.8 - t * 0.6, { n: 5 }));
  k.ball(1.9, { y: 18.4, c: '#fff6cc', glow: 1.3, n: 12 });
  c.mesh(k, { x: 0, z: -2, y: y - 0.3 }, { glow: 2.6, gloss: 0.3 });
  c.beam({ x: 0, z: -2, y: 18, color: '#ffe9b0', height: 46, r: 1.2, power: 0.55 });
  c.beam({ x: 0, z: -2, y: 16, color: '#a8d8ff', height: 30, r: 2.8, power: 0.16 });
  c.glow({ x: 0, y: y + 19, z: -2, color: '#fff0b8', size: 9, power: 0.5, pulse: 0.15 });
  const ruin = c.kit('#cdbfae');
  ruin.box(1.4, 7, 1.4, { x: -3.5, top: 0.8 }).box(1.4, 5, 1.4, { x: 3.5, top: 0.8 }).hoop(3.5, 0.6, { y: 3.4, arc: 150, n: 12 });
  for (const [x, z, ry] of [[-22, 6, 40], [21, 10, -30], [12, 25, 80], [-12, 24, 10]] as const) c.mesh(ruin, { x, z, ry, y: c.h(x, z) - 0.6 });
  // Hafgufa drifting above the sand
  for (const [x, h, z, s, phase] of [[-21, 23, 6, 1, 0], [23, 29, -6, 0.75, 2.4]] as const) {
    const j = c.kit('#8ae4ff');
    j.lathe([[5.6, 0], [5.2, 1.6], [3.8, 3.2], [1.8, 4.2], [0.01, 4.5]], { n: 16, c: '#7fc8ee', glow: 0.35, open: true });
    j.lathe([[0.01, 2], [3, 1.2], [5.6, 0]], { n: 16, c: '#d8a0e8', glow: 0.5, open: true });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      j.tube([[Math.sin(a) * 4.4, 0.4, Math.cos(a) * 4.4], [Math.sin(a) * 3.4, -3.5, Math.cos(a) * 3.4], [Math.sin(a + 0.4) * 4.4, -7, Math.cos(a + 0.4) * 4.4], [Math.sin(a + 0.2) * 3, -10.5, Math.cos(a + 0.2) * 3]], (t) => 0.34 * (1 - t) + 0.04, { n: 4, c: i % 2 ? '#b8f0ff' : '#e0b0f0', glow: 0.6 });
    }
    const m = c.mesh(j, { x, z, y: L + h, s }, { glow: 1.6, opacity: 0.82 });
    c.tick((t) => (m.position.y = L + h + Math.sin(t * 0.5 + phase) * 2));
  }
  c.plant('crystal', { n: 90, size: [2, 6], area: (x, z) => (Math.hypot(x, z + 2) > 14 ? 1 : 0), tint: ['#a8f0e8', '#d8b8ff'] });
  c.plant('boulder', { n: 90, size: [1, 3], area: (x, z) => (Math.hypot(x, z + 2) > 14 ? 1 : 0), tint: ['#e8b8a0', '#c89890'] });
  c.weather({ kind: 'fireflies', amount: 0.35, color: '#c8fff0', reach: 34, height: 22, y: L, size: 3 });
}

function vanaheim(c: WorldCtx): void {
  // Freyr's camp
  const x = -8;
  const z = 17;
  const y = c.h(x, z);
  const k = c.kit('#b89a66');
  for (const [dx, dz, ry, col] of [[-4.6, -1, 30, '#b89a66'], [4.4, -1.6, -35, '#8a4a34'], [0.4, -5, 0, '#a8884c']] as const)
    k.at({ x: dx, z: dz, ry }, (q) => {
      q.roof(4.4, 3.4, 4.2, { c: col, ry: 90 });
      q.beam([0, 2.6, 2.3], [0, 4.6, 2.3], 0.24, { c: '#4a3424' });
    });
  for (const s of [1, -1]) k.box(0.3, 5, 0.3, { x: s * 3, z: 4, c: '#4a3424' });
  k.box(6.4, 0.3, 0.3, { z: 4, y: 4.7, c: '#4a3424' }).box(1.4, 2.4, 0.1, { x: -1.4, z: 4.05, y: 2.2, c: '#3f7a4a' }).box(1.4, 2.4, 0.1, { x: 1.4, z: 4.05, y: 2.2, c: '#c9a03c' });
  c.mesh(k, { x, z, y: y - 0.1 });
  c.fire({ x, z: z + 1, size: 1.7 });
  c.plume({ x, z: z + 1, y: y + 3, color: '#c8ccc0', n: 14, size: [1, 4], height: 7, drift: [4, 1], alpha: 0.4 });
  // ruined gate on the hill and giant blossoms
  const r = c.kit('#8c8c70');
  r.box(1.8, 11, 1.8, { x: -4, top: 0.8 }).box(1.8, 8, 1.8, { x: 4, top: 0.8 }).hoop(4, 0.85, { y: 6.5, arc: 160, n: 14 });
  c.mesh(r, { x: -17, z: -3, ry: 25, y: c.h(-17, -3) - 1 }, { leaf: 0.3 });
  const f = c.kit('#3f6a2c');
  f.tube([[0, 0, 0], [0.8, 3, 0], [0.4, 6, 0.6]], 0.45, { n: 6 });
  for (let i = 0; i < 6; i++) f.at({ x: 0.4, y: 6, z: 0.6, ry: i * 60 }, (q) => q.tris([[0, 0, 0], [1.7, 1.4, 3], [0, 2.6, 4.6], [0, 0, 0], [0, 2.6, 4.6], [-1.7, 1.4, 3], [1.7, 1.4, 3], [0, 0, 0], [0, 2.6, 4.6], [0, 2.6, 4.6], [0, 0, 0], [-1.7, 1.4, 3]], { c: i % 2 ? '#c8456a' : '#e06a7c', tip: '#ffc0a0' }));
  f.ball(1, { x: 0.4, y: 6.3, z: 0.6, c: '#ffe07a', glow: 0.5, n: 8 });
  for (const [fx, fz, s] of [[-24, 13, 1], [3, 27, 0.8], [-20, -10, 0.9], [25, 17, 0.75], [7, -20, 1.1]] as const) c.mesh(f, { x: fx, z: fz, s, ry: fx * 9, y: c.h(fx, fz) - 0.3 }, { glow: 2 });
  c.fall([[-19.5, c.h(-20, -9) + 1, -8], [-18.6, c.h(-18, -5), -5.5], [-17, c.h(-17, -4) - 1, -3]], { w: 2.4 });
  c.plant('jungle', { mask: 'jungle', n: 1500, size: [2.4, 5], tint: ['#ffffff', '#c8e8a0', '#a8d8b0'] });
  c.plant('palm', { n: 90, size: [3, 5.5], area: (px, pz) => (pz > 4 && Math.hypot(px + 8, pz - 17) > 9 ? 1 : 0) });
  c.plant('bush', { n: 260, size: [1.2, 2.6], area: (px, pz) => (Math.hypot(px + 8, pz - 17) > 8 ? 1 : 0) });
  c.weather({ kind: 'spores', amount: 0.3, reach: 34, height: 16, y: L, size: 3 });
}

function jotunheim(c: WorldCtx): void {
  // the stone giants: a sleeper's head and a raised hand
  const k = c.kit('#9a909e');
  k.rock(6, { y: -2, squash: 1.1, seed: 4, rough: 0.2 });
  k.box(8, 1.6, 2.4, { y: 6.2, z: 4.2, c: '#7d7486' }).box(1.8, 3.8, 2.2, { y: 3, z: 5.4, c: '#8a8092', top: 0.6 });
  for (const s of [1, -1]) k.box(1.7, 0.5, 0.4, { x: s * 2.1, y: 5.6, z: 5.6, c: '#2a2432' });
  k.box(4.2, 0.6, 0.6, { y: 2.2, z: 5.4, c: '#3a3344' });
  for (let i = 0; i < 9; i++) k.cone(0.8, 4 + (i % 3), { x: -4 + i, y: 2.2, z: 4.8, rx: 172, n: 5, c: i % 2 ? '#c8c0c8' : '#b0a8b4' });
  c.mesh(k, { x: -13, z: 11, ry: 18, y: c.h(-13, 11) - 0.4, s: 1.15 });
  const hand = c.kit('#8c8294');
  hand.box(6, 6, 2.6, { top: 1.15 });
  for (let i = 0; i < 4; i++) hand.tube([[-2.4 + i * 1.6, 5.5, 0], [-2.7 + i * 1.8, 9 + (i % 3 === 0 ? 0 : 1.4), 0.3], [-2.8 + i * 1.85, 11 + (i % 3 === 0 ? 0 : 1.8), 1.8]], (t) => 0.75 - t * 0.2, { n: 6 });
  hand.tube([[2.8, 2, 0], [4.8, 4.5, 0.6], [5.2, 7, 1.6]], (t) => 0.9 - t * 0.3, { n: 6 });
  c.mesh(hand, { x: 22, z: 13, ry: -35, rz: -8, y: c.h(22, 13) - 1 });
  // Angrboda's house
  const h = c.kit('#8a5a48');
  h.box(7, 3.4, 5).roof(8.4, 3.4, 6.6, { y: 3.2, c: '#5c3a50' }).box(1.4, 2.2, 0.2, { z: 2.55, c: '#2a1a1c' }).windows(5, 1.2, 2, 1, { y: 1.4, z: 2.56, c: '#ffcf80', size: 0.9 });
  for (let i = 0; i < 5; i++) h.box(0.5, 1 + (i % 2), 0.5, { x: -6 + i * 3, z: 6, c: '#b0a0a8' });
  const y = c.h(8, 12);
  c.mesh(h, { x: 8, z: 12, y: y - 0.1, ry: -10 }, { glow: 3 });
  c.plume({ x: 9.8, z: 11, y: y + 7, color: '#d8c8cc', n: 14, size: [1, 3.6], height: 7, drift: [4, 1], alpha: 0.4 });
  c.plant('birch', { n: 120, size: [3, 5.5], area: (x, z) => (z > 0 && Math.hypot(x - 8, z - 12) > 8 && Math.hypot(x + 13, z - 11) > 10 ? 1 : 0), tint: ['#ffc8d0', '#f0a8b8', '#e8d0a0'] });
  c.plant('boulder', { n: 90, size: [1, 3.4], area: (x, z) => (Math.hypot(x - 8, z - 12) > 8 ? 1 : 0), tint: ['#b8a8c0', '#d0c0c8'] });
}

function svartalfheim(c: WorldCtx): void {
  // Nidavellir: stone houses with copper roofs, chimneys, gears
  const k = c.kit('#8a6450');
  const house = (x: number, z: number, w: number, h: number, roof: string) => {
    const y = c.h(x, z) - 0.3;
    k.box(w, h, w * 0.8, { x, z, y }).roof(w * 1.15, w * 0.45, w * 1.0, { x, z, y: y + h, c: roof });
    k.windows(w * 0.75, 1.2, 2, 1, { x, z: z + w * 0.4 + 0.05, y: y + h * 0.35, c: LIGHT, size: 0.75 });
  };
  for (const [x, z, w, h, r] of [[-6, -1, 5, 5, '#3f8a7a'], [1, -4, 6.5, 8, '#b06a2c'], [9, -1, 5, 5.5, '#3f8a7a'], [-8, 8, 4, 3.6, '#b06a2c'], [-1, 6, 4.4, 4, '#4a6a60'], [8, 8, 4.6, 4.2, '#b06a2c'], [14, 4, 3.6, 3.4, '#3f8a7a'], [3, 13, 3.6, 3, '#4a6a60']] as const) house(x, z, w, h, r);
  for (const [x, z, h] of [[-3, -7, 14], [6, -7, 17], [13, -5, 11]] as const) {
    const y = c.h(x, z) - 0.3;
    k.cyl(0.9, 1.3, h, { x, z, y, n: 8, c: '#5c4034' }).cyl(1.15, 1.15, 0.8, { x, z, y: y + h, n: 8, c: '#c08a3c' });
    c.plume({ x, z, y: y + h + 1, color: '#e8dcd0', hot: '#ffb070', n: 16, size: [1.2, 5], height: 8, drift: [6, 2], alpha: 0.45 });
  }
  c.mesh(k, {}, { glow: 3, gloss: 0.15 });
  // turning wheels
  const wheel = (x: number, y: number, z: number, r: number, ry: number, speed: number, col: string) => {
    const g = c.kit(col);
    g.hoop(r, r * 0.09, { y: -r, n: 24 });
    for (let i = 0; i < 6; i++) g.at({ rz: i * 30 }, (q) => q.box(r * 0.11, r * 2, r * 0.11, { y: -r }));

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.box(r * 0.2, r * 0.22, r * 0.5, { x: Math.sin(a) * r, y: Math.cos(a) * r - r * 0.11, rz: (-a * 180) / Math.PI, c: '#6a4a30' });
    }
    const m = c.mesh(g, {}, { gloss: 0.35 });
    const rig = new Group();
    rig.position.set(x, y, z);
    rig.rotation.y = ry;
    rig.add(m);
    c.put(rig, true);
    c.tick((t) => (m.rotation.z = t * speed));
  };
  wheel(-14.5, c.h(-15, 6) + 3.4, 6, 4.4, 0.35, 0.5, '#8a6038');
  wheel(17, c.h(18, 10) + 3, 10, 3.8, -0.5, -0.65, '#8a6038');
  wheel(1, c.h(1, -4) + 10.5, -1, 2.4, 0, 0.8, '#d0a04c');
  for (const [x, z] of [[-27, 6], [27, -2], [-14, 24], [16, 26]] as const) c.plume({ x, z, y: c.h(x, z), color: '#f4f0ea', n: 16, size: [1, 4.5], height: 9, life: 4, alpha: 0.55, drift: [1.5, 0.5] });
  c.plant('boulder', { n: 140, size: [1, 3.6], area: (x, z) => (Math.hypot(x - 3, z - 4) > 15 ? 1 : 0), tint: ['#d8866a', '#b05a44'] });
  c.plant('bush', { n: 90, size: [1.2, 2.4], area: (x, z) => (Math.hypot(x - 3, z - 4) > 15 ? 1 : 0), tint: ['#d8c870'] });
}

function niflheim(c: WorldCtx): void {
  // the arena: a ring of frozen pillars around a cold light
  const k = c.kit('#8cc0d8');
  k.ring(9, 12, (q, i) => q.box(2.2, 7 + (i % 3) * 2.5, 1.6, { top: 0.55, c: i % 2 ? '#7aa8c8' : '#98c8dc' }).spire(0.9, 2.5, 4, { y: 7 + (i % 3) * 2.5, c: '#d8f4ff' }));
  k.cyl(3.2, 4, 1.2, { n: 10, c: '#46688c' }).spire(1.4, 7, 6, { y: 1.2, c: '#a8f0ff' });
  const y = c.h(0, 0);
  c.mesh(k, { y: y - 0.3 }, { gloss: 0.6 });
  c.glow({ y: y + 6, color: '#7ff0ff', size: 8, power: 0.45, pulse: 0.3 });
  c.plant('crystal', { n: 130, size: [2, 7], area: (x, z) => (Math.hypot(x, z) > 16 ? 1 : 0), tint: ['#a8e8ff', '#d8f8ff'] });
  for (const [x, z] of [[-18, 8], [16, 12], [0, -18], [8, 24], [-14, -12]] as const) c.plume({ x, z, y: c.h(x, z) + 1, color: '#b8e4dc', n: 16, size: [5, 12], height: 2, spread: 7, life: 11, alpha: 0.28, drift: [3, 1] });
  c.weather({ kind: 'snow', amount: 0.14, reach: 34, height: 22, y: L, size: 3 });
}

function garm(k: Kit): void {
  const fur = '#27303a';
  k.ball(3.6, { y: 2.4, z: -2, c: fur, squash: 0.95, n: 10 }).ball(3.4, { y: 3.8, z: 1.4, c: '#303b46', n: 10 });
  k.tube([[0, 6.4, 2.6], [0, 9.6, 4.2], [0, 10.4, 5.6]], (t) => 2.3 - t * 0.8, { n: 8, c: fur });
  k.box(3, 2.6, 3, { y: 9.2, z: 5.8, c: '#303b46' }).box(1.7, 1.2, 2.8, { y: 9.9, z: 8, c: fur, top: 0.8 }).box(1.5, 0.6, 2.4, { y: 8.5, z: 7.8, rx: 16, c: '#1c232c' });
  for (const s of [1, -1]) {
    k.spire(0.8, 2.4, 4, { x: s * 1.1, y: 11.6, z: 5, c: '#1c232c' });
    k.box(0.5, 0.3, 0.2, { x: s * 0.8, y: 10.9, z: 7.35, c: '#ff5a3a', glow: 1.4 });
    k.tube([[s * 2.2, 4, 2.6], [s * 2.6, 1.8, 3.6], [s * 2.6, 0, 4.6]], (t) => 1.2 - t * 0.45, { n: 7, c: fur });
    k.tube([[s * 2.8, 2.6, -2.6], [s * 3.8, 1.2, -1], [s * 3.4, 0, 0]], (t) => 1.6 - t * 0.9, { n: 7, c: fur });
    for (let i = 0; i < 4; i++) k.cone(0.2, 0.8, { x: s * (0.25 + i * 0.16), y: 9.2, z: 9.2 - i * 0.5, rx: 180, n: 4, c: '#d8d0c0' });
  }
  for (let i = 0; i < 8; i++) k.spire(0.6, 1.8, 4, { y: 6.6 - i * 0.35 + (i < 3 ? 1.6 - i * 0.5 : 0), z: 2.6 - i * 0.85, rx: -35, c: '#1c232c' });
  k.tube([[0, 3, -5], [1.6, 2, -7.6], [3.8, 2.6, -8]], (t) => 1.1 - t * 0.9, { n: 6, c: fur });
}

function helheim(c: WorldCtx): void {
  // Garm in chains
  const k = c.kit('#27303a');
  garm(k);
  const y = c.h(-10, -5);
  c.mesh(k, { x: -10, z: -5, ry: 30, y: y - 0.3, s: 1.15 }, { glow: 2.6 });
  const ch = c.kit('#8a9aa4');
  for (const [x, z] of [[-23, -1], [-1, -12], [-4, 4]] as const) {
    const top: [number, number, number] = [-10, y + 7, -2];
    const foot: [number, number, number] = [x, c.h(x, z) + 1.5, z];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      ch.hoop(0.6, 0.18, { x: top[0] + (foot[0] - top[0]) * t, y: top[1] + (foot[1] - top[1]) * t - Math.sin(t * Math.PI) * 1.6 - 0.6, z: top[2] + (foot[2] - top[2]) * t, ry: (i % 2) * 90, n: 8 });
    }
    ch.box(1.4, 3, 1.4, { x, z, y: c.h(x, z) - 0.5, c: '#3c4a56', top: 0.7 });
  }
  c.mesh(ch, {}, { gloss: 0.4 });
  // the bridge over the river of souls
  const b = c.kit('#66788a');
  const by = c.h(0, 17) + 0.2;
  for (let i = -3; i <= 3; i++) {
    const h = 1.2 - Math.abs(i) * 0.35;
    b.box(4.2, 0.6, 2.1, { z: 11 + i * 2, y: by + h });
    for (const s of [1, -1]) b.box(0.45, 1.7, 0.45, { x: s * 2, z: 11 + i * 2, y: by + h, c: '#3c4a58' }).box(0.3, 0.4, 0.3, { x: s * 2, z: 11 + i * 2, y: by + h + 1.7, c: '#7fffd0', glow: 1 });
  }
  b.box(2, 4, 2, { z: 11, y: by - 4, c: '#3c4a58' });
  for (const s of [1, -1]) b.box(2.4, 13, 2.4, { x: s * 5, z: -17, y: c.h(s * 5, -17) - 0.5, top: 0.6, c: '#465664' }).spire(1.3, 4, 4, { x: s * 5, z: -17, y: c.h(s * 5, -17) + 12, c: '#232e38' });
  b.hoop(5, 1.1, { z: -17, y: c.h(0, -17) + 6, arc: 180, c: '#3c4a58' });
  c.mesh(b, {}, { glow: 3 });
  c.glow({ x: 0, y: c.h(0, -17) + 6, z: -17, color: '#6fffc8', size: 6, power: 0.4, pulse: 0.3 });
  for (const x of [-24, -13, 2, 14, 26]) c.plume({ x, z: 11 + Math.sin(x) * 1.5, y: c.h(x, 11) + 0.5, color: '#4fd8a8', hot: '#c8ffe8', n: 14, size: [1.4, 3], height: 3, spread: 3, life: 6, alpha: 0.4, add: true, glow: 1.2, drift: [5, 0] });
  c.plant('dead', { n: 60, size: [3, 6], area: (x, z) => (Math.hypot(x + 10, z + 5) > 14 && Math.abs(x) > 6 ? 1 : 0), tint: ['#c8d8e0'] });
  c.plant('boulder', { n: 80, size: [1, 3], tint: ['#8ca8b8', '#6a8494'] });
}

function muspelheim(c: WorldCtx): void {
  // Surtr, a giant of embers with his sword
  const k = c.kit('#1c1210');
  for (const s of [1, -1]) {
    k.tube([[s * 2, 0, 0], [s * 2.3, 4, 0.6], [s * 1.2, 8, 0]], (t) => 1.6 - t * 0.2, { n: 7 });
    k.box(0.35, 5, 0.3, { x: s * 2.2, y: 1.5, z: 1.9, rz: s * 6, c: '#ff6a14', glow: 1.2 });
    k.tube([[s * 3.4, 15, 0], [s * 5.8, 12, 1], [s * 5, 9.5, 3.6]], (t) => 1.4 - t * 0.5, { n: 7 });
    k.spire(0.9, 5, 5, { x: s * 1.6, y: 19.4, rz: -s * 42, c: '#2a1a14' });
    k.ball(1.9, { x: s * 3.3, y: 13.6, c: '#241612', n: 8 });
    k.box(0.55, 0.35, 0.2, { x: s * 0.65, y: 18.6, z: 1.55, c: '#ffd24a', glow: 1.6 });
  }
  k.box(4.2, 3, 2.6, { y: 7.4 }).box(6.6, 6.4, 3.4, { y: 10, top: 1.05 }).box(3, 3, 3, { y: 16.8, c: '#2a1a14' });
  for (const [x, y, w, h, r] of [[0, 10.5, 0.5, 5, 0], [-1.4, 12, 0.35, 3.4, 35], [1.4, 12, 0.35, 3.4, -35], [0, 8, 3, 0.4, 0]] as const) k.box(w, h, 0.25, { x, y, z: 1.75, rz: r, c: '#ff8a1e', glow: 1.3 });
  for (let i = 0; i < 5; i++) k.spire(0.45, 2.4 + (i % 2), 4, { x: -1.4 + i * 0.7, y: 19.6, c: '#ff9a2a', glow: 1.4 });
  k.at({ x: 5, y: 9.5, z: 3.8, rz: -18, rx: 8 }, (q) => {
    q.cyl(0.4, 0.4, 3, { y: -2, n: 6, c: '#3a2820' }).box(3.2, 0.7, 0.9, { y: 1, c: '#4a3020' }).box(1.5, 15, 0.45, { y: 1.6, c: '#ff5a10', tip: '#ffc040', glow: 1.3, top: 0.7 }).spire(0.75, 2.4, 4, { y: 16.6, c: '#ffd060', glow: 1.4 });
  });
  const y = c.h(12, 13);
  c.mesh(k, { x: 12, z: 13, ry: -12, y: y - 0.3 }, { glow: 2.4, flicker: 0.25 });
  c.glow({ x: 12, y: y + 13, z: 15, color: '#ff6a18', size: 14, power: 0.35, pulse: 0.2 });
  const top = c.h(-8, -14);
  c.plume({ x: -8, z: -14, y: top + 2, color: '#241a1a', hot: '#ff7a20', glow: 2, n: 34, size: [4, 13], height: 16, drift: [-9, -3], spread: 3, life: 11, alpha: 0.75 });
  c.glow({ x: -8, y: top + 4, z: -14, color: '#ff6a14', size: 10, power: 0.7, pulse: 0.25 });
  for (const [x, z] of [[5, 8], [19, 8], [6, 20], [20, 20]] as const) c.fire({ x, z, size: 1.8 });
  c.plant('rock', { n: 110, size: [1.5, 5], area: (x, z) => (Math.hypot(x - 12, z - 13) > 12 ? 1 : 0), tint: ['#4a3430', '#2c2020'] });
  c.weather({ kind: 'embers', amount: 0.45, reach: 34, height: 30, y: L, size: 3 });
}

export const REALM_BUILDERS: Record<string, (c: WorldCtx) => void> = { asgard, alfheim, vanaheim, jotunheim, svartalfheim, niflheim, helheim, muspelheim };
