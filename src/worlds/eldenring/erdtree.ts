import { Mesh } from 'three';
import type { Kit } from '../../engine/kit';
import { solidMaterial } from '../../engine/materials';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];
const TAU = Math.PI * 2;

/**
 * The Erdtree: a tree of light, about 32 units tall. Deep amber bark with white-hot seams, a wide
 * upswept crown, falling sparks. Built here and nowhere else.
 */
export function erdtree(ctx: WorldCtx, x: number, y: number, z: number): void {
  const rnd = ctx.rnd;
  const wood = ctx.kit('#6a3c06');
  const seams = ctx.kit('#ffb52e');
  const leaves = ctx.kit('#7a4304');
  const heart = ctx.kit('#c98208');
  const fine = ctx.near;

  // ---- trunk: strands wound around each other, flaring into roots
  const trunkR = (t: number) => 2.5 * Math.pow(1 - t, 2.2) + 1.25 - t * 0.35;
  wood.lathe([[3.3, -0.6], [2.3, 1.2], [1.75, 4], [1.55, 9], [1.25, 14], [0.8, 17], [0.2, 19]], { n: 14, c: '#5c3304', tip: '#9a5c08', glow: 0.22, ao: 0 });
  const strands = 9;
  for (let s = 0; s < strands; s++) {
    const a0 = (s / strands) * TAU;
    const path: P3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const a = a0 + t * 2.1;
      const q = trunkR(t) * (0.86 + 0.1 * Math.sin(t * 9 + s));
      path.push([Math.sin(a) * q, t * 17 - 0.3, Math.cos(a) * q]);
    }
    wood.tube(path, (t) => 0.66 - t * 0.34, { n: fine ? 7 : 5, c: s % 2 ? '#7c4806' : '#64380a', glow: 0.2 });
    // the seam between two strands burns
    const seam: P3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const a = a0 + TAU / strands / 2 + t * 2.1;
      const q = trunkR(t) * 0.99;
      seam.push([Math.sin(a) * q, t * 17 - 0.2, Math.cos(a) * q]);
    }
    seams.tube(seam, (t) => (s % 3 === 0 ? 0.14 : 0.075) * (1 - t * 0.5), { n: 4, glow: 1 });
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + rnd() * 0.35;
    const l = 4.6 + rnd() * 3.2;
    const path: P3[] = [
      [Math.sin(a) * 1.6, 3.4, Math.cos(a) * 1.6],
      [Math.sin(a) * 3.1, 1.1, Math.cos(a) * 3.1],
      [Math.sin(a + 0.16) * l * 0.75, 0.35, Math.cos(a + 0.16) * l * 0.75],
      [Math.sin(a + 0.3) * l, -0.3, Math.cos(a + 0.3) * l],
    ];
    wood.tube(path, (t) => 0.85 - t * 0.74, { n: 6, c: '#5e3605', glow: 0.18 });
    seams.tube(path.map(([px, py, pz]) => [px * 1.02, py + 0.34 - Math.hypot(px, pz) * 0.04, pz * 1.02] as P3), (t) => 0.09 * (1 - t), { n: 3, glow: 0.8 });
  }

  // ---- crown: a broad, airy dome of light on great upswept limbs that fork twice
  const mist = ctx.kit('#b97a0a');
  const clump = (p: P3, r: number) => {
    const n = fine ? 17 : 4;
    for (let i = 0; i < n; i++) {
      const k = r * (fine ? 0.19 + rnd() * 0.2 : 0.5 + rnd() * 0.3);
      const a = rnd() * TAU;
      const d = Math.sqrt(rnd()) * r * 1.2;
      const top = rnd();
      const kit: Kit = top > 0.86 ? heart : leaves;
      kit.crown(k, {
        x: p[0] + Math.sin(a) * d,
        y: p[1] - k * 0.5 + (rnd() - 0.42) * r * 0.85 - (d / r) * r * 0.16,
        z: p[2] + Math.cos(a) * d,
        squash: 0.45 + rnd() * 0.3,
        lumps: 0.8,
        seed: Math.floor(rnd() * 50),
        c: top > 0.86 ? '#a67604' : top > 0.45 ? '#583602' : '#422601',
        tip: top > 0.86 ? '#ffd23c' : top > 0.45 ? '#bf8c08' : '#8e6004',
        glow: top > 0.86 ? 0.6 : 0.12 + rnd() * 0.16,
        ao: 0.2,
        n: fine ? 1 : 0,
      });
    }
    // a veil of light around every bough
    if (fine) mist.crown(r * 1.3, { x: p[0], y: p[1] - r * 0.8, z: p[2], squash: 0.6, lumps: 0.7, seed: Math.floor(rnd() * 50), glow: 0.5, ao: 0, n: 2 });
    if (fine)
      for (let i = 0; i < 4; i++) {
        const a = rnd() * TAU;
        const e: P3 = [p[0] + Math.sin(a) * r * 1.35, p[1] + (rnd() - 0.2) * r * 1.2, p[2] + Math.cos(a) * r * 1.35];
        seams.tube([p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 + 0.6, (p[2] + e[2]) / 2], e], (t) => 0.055 * (1 - t * 0.9), { n: 3, glow: 0.8 });
      }
  };
  const limb = (from: P3, ang: number, out: number, up: number, r: number) => {
    const mid: P3 = [from[0] + Math.sin(ang) * out * 0.4, from[1] + up * 0.66, from[2] + Math.cos(ang) * out * 0.4];
    const end: P3 = [from[0] + Math.sin(ang + 0.14) * out, from[1] + up, from[2] + Math.cos(ang + 0.14) * out];
    wood.tube([from, mid, end], (t) => r * (1 - t * 0.66), { n: fine ? 7 : 5, c: '#7a4706', glow: 0.26 });
    seams.tube([from, mid, end].map(([px, py, pz]) => [px, py + r * 0.8, pz] as P3), (t) => r * 0.16 * (1 - t * 0.8), { n: 3, glow: 0.85 });
    return { mid, end };
  };
  const big = 11;
  for (let i = 0; i < big; i++) {
    const ang = (i / big) * TAU + rnd() * 0.3;
    const lift = i % 3;
    const from: P3 = [Math.sin(ang) * 0.6, 10.5 + lift * 2.4 + rnd(), Math.cos(ang) * 0.6];
    const { mid, end } = limb(from, ang, 14.5 - lift * 3 + rnd() * 1.5, 7.2 + lift * 2.7 + rnd() * 1.4, 0.8 - lift * 0.08);
    for (let q = -1; q <= 1; q += 2) {
      const a2 = ang + q * (0.5 + rnd() * 0.25);
      const twig = limb(mid, a2, 5 + rnd() * 2, 3 + rnd() * 2.4, 0.28);
      clump(twig.end, 2.1 + rnd() * 0.5);
    }
    clump(end, 2.4 + rnd() * 0.5);
  }
  // the top of the dome
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * TAU + 0.4;
    const { end } = limb([0, 15.5, 0], ang, 4 + rnd() * 3.2, 10.5 + rnd() * 2.6, 0.45);
    clump(end, 2.5);
  }
  clump([0, 28.5, 0], 3.2);

  const place = (kit: Kit, glow: number, leaf: number, noHaze: boolean) => {
    const m = new Mesh(kit.build(), solidMaterial(ctx.air, { glow, leaf, noHaze, paint: 0.6 }));
    m.position.set(x, y, z);
    // light does not cast shadows
    ctx.put(m, false);
  };
  place(wood, 1.5, 0, true);
  place(seams, 2.3, 0, true);
  place(leaves, 1.8, 0.95, true);
  place(heart, 1.9, 0.95, true);
  if (fine) {
    const m = new Mesh(mist.build(), solidMaterial(ctx.air, { glow: 1.1, leaf: 1, noHaze: true, opacity: 0.2 }));
    m.position.set(x, y, z);
    ctx.put(m, false);
  }

  ctx.glow({ x, y: y + 23, z, size: 27, color: '#d9890c', power: 0.3 });
  ctx.glow({ x, y: y + 25, z, size: 14, color: '#ffb52a', power: 0.2, pulse: 0.12 });
  ctx.glow({ x, y: y + 4, z, size: 11, color: '#ffa41c', power: 0.34 });
  if (ctx.near) {
    ctx.beam({ x, z, y: 20, r: 2.4, height: 34, color: '#ffc14a', power: 0.22 });
    ctx.weather({ kind: 'embers', x, z, y: y - 1, reach: 17, height: 32, speed: -0.55, color: '#ffbe34', amount: 1.7, size: 1.25 });
    ctx.weather({ kind: 'fireflies', x, z, y: y + 4, reach: 19, height: 24, color: '#ffd062', amount: 0.9, size: 0.8 });
  }
}
