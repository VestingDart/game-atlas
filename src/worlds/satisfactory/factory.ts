/**
 * Machines, belts, ropeway, pylons and the space elevator, all of our own design.
 * Palette: copper amber and petrol on concrete, warm lamps.
 */
import { Matrix4, Object3D, Quaternion, Vector3, type InstancedMesh } from 'three';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

export const COPPER = '#b87a34';
export const PETROL = '#2f6a6e';
export const CONCRETE = '#a39c8f';
export const CONCRETE2 = '#8b857a';
export const STEEL = '#4b4f55';
export const LAMP = '#ffd08a';
export const CYAN = '#86ead9';

type P3 = [number, number, number];

/** Polyline with constant-speed lookup. */
export function track(pts: P3[]) {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1], pts[i]![2] - pts[i - 1]![2]));
  const total = len[len.length - 1]!;
  return {
    pts,
    total,
    at(s: number, out: Vector3): number {
      let u = ((s % total) + total) % total;
      let i = 0;
      while (i < pts.length - 2 && len[i + 1]! < u) i++;
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const t = (u - len[i]!) / Math.max(1e-5, len[i + 1]! - len[i]!);
      out.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      return Math.atan2(b[0] - a[0], b[2] - a[2]);
    },
  };
}

const M = new Matrix4();
const Q = new Quaternion();
const S = new Vector3(1, 1, 1);
const V = new Vector3();
const UP = new Vector3(0, 1, 0);

/**
 * All conveyor belts of the factory in one go: static frames and legs, plus slats and cargo
 * that really travel along the paths.
 */
export function conveyors(ctx: WorldCtx, paths: P3[][], ground: number): void {
  const frame = ctx.kit(STEEL);
  const lines = paths.map(track);
  for (const l of lines) {
    for (let i = 1; i < l.pts.length; i++) {
      const a = l.pts[i - 1]!;
      const b = l.pts[i]!;
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const d = Math.hypot(dx, dz);
      const ry = (Math.atan2(dx, dz) * 180) / Math.PI;
      const rx = (-Math.atan2(b[1] - a[1], d) * 180) / Math.PI;
      const full = Math.hypot(d, b[1] - a[1]);
      frame.at({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, ry }, (k) => {
        k.at({ rx }, (q) => {
          q.box(0.5, 0.08, full, { c: '#2b2d31', y: -0.09, ao: 0 });
          for (const s of [1, -1]) q.box(0.07, 0.13, full, { c: COPPER, x: s * 0.29, y: -0.09, ao: 0 });
        });
      });
      const n = Math.max(1, Math.round(d / 1.7));
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n;
        const y = a[1] + (b[1] - a[1]) * t - 0.09;
        const g = ground;
        frame.box(0.12, Math.max(0.05, y - g), 0.12, { x: a[0] + dx * t, z: a[2] + dz * t, y: g, c: STEEL });
      }
    }
    // splitter boxes at the joints
    for (const p of l.pts) frame.box(0.66, 0.34, 0.66, { x: p[0], y: p[1] - 0.14, z: p[2], c: PETROL, ao: 0 });
  }
  ctx.mesh(frame, {}, { paint: 0.5 });

  if (!ctx.near) return;
  const slat = ctx.kit('#7d8188').box(0.46, 0.025, 0.09, { ao: 0 });
  const loads: { kit: Kit; speed: number }[] = [
    { kit: ctx.kit('#d08a3e').box(0.26, 0.12, 0.3, { ao: 0 }).box(0.18, 0.05, 0.2, { y: 0.12, c: '#e6a554', ao: 0 }), speed: 1 },
    { kit: ctx.kit('#8fa3b2').cyl(0.11, 0.11, 0.3, { n: 7, rx: 90, y: 0.12, z: -0.15 }), speed: 1 },
    { kit: ctx.kit('#5d5550').rock(0.16, { seed: 4 }), speed: 1 },
  ];
  const run = (kit: Kit, spacing: number, speed: number, pick: (i: number) => boolean, lift: number) => {
    const items: { l: ReturnType<typeof track>; s: number }[] = [];
    lines.forEach((l, i) => {
      if (!pick(i)) return;
      const n = Math.floor(l.total / spacing);
      for (let j = 0; j < n; j++) items.push({ l, s: (j * l.total) / n });
    });
    if (!items.length) return;
    const m = ctx.instances(kit, items.map(() => ({ x: 0, z: 0 })), { paint: 0.3 }, true) as InstancedMesh;
    m.frustumCulled = false;
    const move = (t: number) => {
      items.forEach((it, i) => {
        const yaw = it.l.at(it.s + t * speed, V);
        V.y += lift;
        Q.setFromAxisAngle(UP, yaw);
        m.setMatrixAt(i, M.compose(V, Q, S));
      });
      m.instanceMatrix.needsUpdate = true;
    };
    move(0);
    ctx.tick(move);
  };
  run(slat, 0.42, 0.9, () => true, -0.02);
  loads.forEach((o, k) => run(o.kit, 1.35, 0.9 * o.speed, (i) => i % 3 === k, 0.0));
}

/** Instanced part that spins or bobs about its own centre. */
export function spinners(ctx: WorldCtx, kit: Kit, at: { x: number; y: number; z: number; ry?: number }[], mode: 'roll' | 'yaw' | 'press', speed: number): void {
  if (!ctx.near || !at.length) return;
  const m = ctx.instances(kit, at.map(() => ({ x: 0, z: 0 })), { glow: 3, paint: 0.3 }, true) as InstancedMesh;
  m.frustumCulled = false;
  const o = new Object3D();
  o.rotation.order = 'YXZ';
  const move = (t: number) => {
    at.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, ((p.ry ?? 0) * Math.PI) / 180, 0);
      if (mode === 'roll') o.rotation.x = t * speed + i;
      else if (mode === 'yaw') o.rotation.y += t * speed + i;
      else o.position.y += Math.abs(Math.sin(t * speed + i * 1.7)) * 0.34;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  move(0);
  ctx.tick(move);
}

/** Furnace: squat brick-and-steel drum with a glowing mouth and a chimney. Front +z. */
export function furnace(k: Kit): Kit {
  k.box(1.5, 0.18, 1.8, { c: STEEL });
  k.lathe([[0.72, 0], [0.8, 0.5], [0.62, 1.05], [0.3, 1.25]], { c: '#7d5a44', n: 8, smooth: false, y: 0.18 });
  for (const y of [0.4, 0.85]) k.lathe([[0.83 - y * 0.16, 0], [0.81 - y * 0.16, 0.1]], { c: COPPER, n: 8, smooth: false, y });
  k.box(0.56, 0.5, 0.3, { c: STEEL, z: 0.7, y: 0.18 }).box(0.34, 0.26, 0.06, { c: '#ff7a1f', z: 0.86, y: 0.28, glow: 2, ao: 0 });
  k.cyl(0.15, 0.2, 1.5, { c: STEEL, z: -0.42, y: 0.9, n: 9 }).cyl(0.2, 0.2, 0.14, { c: COPPER, z: -0.42, y: 2.3, n: 9 });
  k.box(0.3, 0.2, 0.7, { c: PETROL, z: 0.95, y: 0.18 });
  return k;
}

/** Constructor: petrol gantry over a work bed; the drum or press inside is animated separately. */
export function gantry(k: Kit): Kit {
  k.box(1.6, 0.34, 1.9, { c: STEEL });
  k.box(1.36, 0.14, 1.6, { c: '#2c2f33', y: 0.34 });
  for (const s of [1, -1]) {
    k.box(0.2, 1.25, 0.34, { c: PETROL, x: s * 0.68, y: 0.34, top: 0.8 });
    k.box(0.22, 0.16, 1.2, { c: PETROL, x: s * 0.68, y: 0.34 });
  }
  k.box(1.6, 0.3, 0.5, { c: COPPER, y: 1.56 });
  k.box(0.5, 0.2, 0.3, { c: PETROL, y: 1.86 });
  k.box(1.2, 0.07, 0.04, { c: CYAN, y: 1.68, z: 0.26, glow: 1.2, ao: 0 });
  k.box(1.0, 0.55, 0.4, { c: PETROL, z: -0.8, y: 0.34, top: 0.85 }).windows(0.8, 0.3, 3, 1, { y: 0.45, z: -0.57, c: LAMP });
  return k;
}

/** Assembly hall: long shed with sawtooth roof, ribbed walls and lit windows. */
export function hall(k: Kit, w: number, d: number, h = 1.6): Kit {
  k.box(w, 0.22, d, { c: STEEL });
  k.box(w - 0.2, h, d - 0.2, { c: '#b9b2a4', y: 0.22 });
  for (let x = -w / 2 + 0.3; x <= w / 2 - 0.25; x += 0.85) k.box(0.14, h + 0.06, d - 0.08, { c: CONCRETE2, x, y: 0.22 });
  k.box(w - 0.1, 0.22, d - 0.1, { c: COPPER, y: h * 0.72 });
  const teeth = Math.max(2, Math.round(w / 1.3));
  const tw = (w - 0.2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const x = -w / 2 + 0.1 + i * tw;
    k.at({ x: x + tw / 2, y: h + 0.22 }, (q) => {
      q.extrude([[-tw / 2, 0], [tw / 2, 0], [tw / 2, 0.55]], d - 0.2, { c: '#5b5f64' });
      q.box(0.03, 0.34, d - 0.5, { c: LAMP, x: tw / 2 + 0.01, y: 0.08, glow: 0.8, ao: 0 });
    });
  }
  for (const s of [1, -1]) k.windows(w - 0.7, 0.45, Math.round(w * 1.6), 1, { y: 0.45, z: s * (d / 2 - 0.02), ry: s > 0 ? 0 : 180, c: LAMP });
  k.box(0.7, 0.75, 0.1, { c: '#2c2e31', y: 0.22, z: d / 2 - 0.04 });
  return k;
}

/** Storage tank with bands and a ladder. */
export function tank(k: Kit, r: number, h: number, c = '#c9c2b2'): Kit {
  k.cyl(r, r, h, { c, n: 14 });
  k.ball(r, { c, y: h, half: true, squash: 0.45, n: 14 });
  for (const f of [0.25, 0.7]) k.cyl(r * 1.04, r * 1.04, 0.12, { c: COPPER, y: h * f, n: 14 });
  k.box(0.12, h + 0.2, 0.08, { c: STEEL, z: r + 0.02 });
  return k;
}

/** Catenary cables between lit poles. */
export function powerLine(ctx: WorldCtx, pts: [number, number][], h = 2.6): void {
  const k = ctx.kit(STEEL);
  const tops: P3[] = pts.map(([x, z]) => [x, ctx.h(x, z) + h, z]);
  tops.forEach(([x, y, z], i) => {
    const next = pts[i + 1] ?? pts[i - 1]!;
    const ry = (Math.atan2(next[0] - x, next[1] - z) * 180) / Math.PI;
    k.at({ x, y: y - h, z, ry }, (q) => {
      q.cyl(0.07, 0.13, h, { c: CONCRETE2, n: 6 }).box(0.9, 0.09, 0.09, { c: COPPER, y: h - 0.12 });
      q.ball(0.09, { c: CYAN, y: h - 0.02, glow: 2, n: 6 });
    });
  });
  for (let i = 1; i < tops.length; i++) {
    const a = tops[i - 1]!;
    const b = tops[i]!;
    const d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const nx = (b[2] - a[2]) / d;
    const nz = -(b[0] - a[0]) / d;
    for (const s of [0.4, -0.4])
      k.tube(
        Array.from({ length: 11 }, (_, j) => {
          const t = j / 10;
          return [a[0] + (b[0] - a[0]) * t + nx * s, a[1] + (b[1] - a[1]) * t - 0.1 - Math.sin(t * Math.PI) * d * 0.075, a[2] + (b[2] - a[2]) * t + nz * s] as P3;
        }),
        0.022,
        { c: '#22242a', n: 3 },
      );
  }
  ctx.mesh(k, {}, { glow: 3, paint: 0.3 });
}

/** Material ropeway: two ropes on lattice masts, buckets going out on one and back on the other. */
export function ropeway(ctx: WorldCtx, pts: P3[], speed = 1.6): void {
  const k = ctx.kit(STEEL);
  pts.forEach(([x, y, z], i) => {
    const n = pts[i + 1] ?? pts[i - 1]!;
    const ry = (Math.atan2(n[0] - x, n[2] - z) * 180) / Math.PI;
    const g = Math.max(-0.5, ctx.h(x, z));
    k.at({ x, z, y: g, ry }, (q) => {
      for (const s of [1, -1]) q.beam([s * 0.55, 0, 0], [s * 0.14, y - g, 0], 0.12, { c: STEEL });
      for (let h = 0.8; h < y - g; h += 1.1) q.beam([-0.45, h, 0], [0.45, h + 0.5, 0], 0.06, { c: STEEL });
      q.box(1.4, 0.14, 0.2, { c: COPPER, y: y - g });
      q.ball(0.1, { c: LAMP, y: y - g + 0.14, glow: 2, n: 6 });
    });
  });
  const lane = (s: number) =>
    pts.map(([x, y, z], i): P3 => {
      const a = pts[Math.max(0, i - 1)]!;
      const b = pts[Math.min(pts.length - 1, i + 1)]!;
      const d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      return [x + (((b[2] - a[2]) / d) * s), y, z - (((b[0] - a[0]) / d) * s)];
    });
  const out = lane(0.55);
  const back = lane(-0.55).reverse();
  for (const l of [out, back]) k.tube(l, 0.03, { c: '#1f2126', n: 3 });
  ctx.mesh(k, {}, { glow: 3, paint: 0.3 });
  if (!ctx.near) return;
  const loop = track([...out, ...back, out[0]!]);
  const n = Math.floor(loop.total / 5.5);
  const bucket = ctx.kit(STEEL).box(0.05, 0.45, 0.05, { y: -0.45, ao: 0 }).box(0.55, 0.36, 0.42, { c: COPPER, y: -0.8, top: 1.2 }).rock(0.19, { c: '#54505c', y: -0.55, seed: 3 });
  const m = ctx.instances(bucket, Array.from({ length: n }, () => ({ x: 0, z: 0 })), { paint: 0.3 }, true) as InstancedMesh;
  m.frustumCulled = false;
  const move = (t: number) => {
    for (let i = 0; i < n; i++) {
      const yaw = loop.at((i * loop.total) / n + t * speed, V);
      Q.setFromAxisAngle(UP, yaw);
      m.setMatrixAt(i, M.compose(V, Q, S));
    }
    m.instanceMatrix.needsUpdate = true;
  };
  move(0);
  ctx.tick(move);
}

/**
 * The space elevator: octagonal base with four buttresses, a lattice shaft, and a cable that leaves the picture.
 * Two cargo pods pass each other on the way to orbit.
 */
export function spaceElevator(ctx: WorldCtx, x: number, z: number): void {
  const ORANGE = '#e8862e';
  const PALE = '#d8d2c4';
  const H = 15;
  const k = ctx.kit(CONCRETE);
  k.cyl(4.7, 5.1, 0.7, { n: 8, smooth: false, c: CONCRETE2 }).cyl(4.0, 4.3, 0.5, { y: 0.7, n: 8, smooth: false, c: PALE });
  k.lathe([[4.32, 0.72], [4.36, 0.98]], { n: 8, smooth: false, c: ORANGE, open: true, ao: 0 });
  k.ring(8, 4.52, (q, i) => {
    q.box(0.9, 0.34, 0.5, { y: 0.7, c: i % 2 ? STEEL : ORANGE }).box(0.4, 0.12, 0.06, { y: 0.86, z: 0.27, c: LAMP, glow: 2, ao: 0 });
  });
  // buttresses: broad feet, bending into the shaft
  k.ring(4, 0, (q) => {
    q.tube([[0, 0.6, 4.3], [0, 3.4, 3.7], [0, 6.6, 2.5], [0, 9.6, 1.5], [0, 12.4, 1.15]], (t) => 0.78 - t * 0.42, { n: 6, c: PALE });
    q.tube([[0, 1.0, 4.75], [0, 3.8, 4.15], [0, 7.0, 2.9], [0, 9.8, 1.85]], (t) => 0.2 - t * 0.08, { n: 5, c: ORANGE });
    q.box(1.9, 1.5, 1.7, { y: 1.1, z: 3.9, c: PALE, top: 0.8 }).box(1.5, 0.36, 0.08, { y: 1.7, z: 4.72, c: CYAN, glow: 1.4, ao: 0 });
    for (let i = 0; i < 4; i++) q.beam([-0.2, 3 + i * 2.2, 3.5 - i * 0.75], [0.2, 3.4 + i * 2.2, 1.0], 0.14, { c: STEEL });
  }, 45);
  // shaft: four rails with rings and diagonals
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) k.box(0.3, H, 0.3, { x: sx * 0.95, z: sz * 0.95, y: 1, c: STEEL });
  for (let i = 0; i < 9; i++) {
    const y = 1.6 + i * 1.65;
    for (let q = 0; q < 4; q++)
      k.at({ ry: q * 90 }, () => {
        k.box(2.2, 0.16, 0.2, { y, z: 0.95, c: i % 3 ? STEEL : ORANGE });
        k.beam([-0.95, y, 0.95], [0.95, y + 1.6, 0.95], 0.08, { c: '#6a7076' });
      });
    if (i % 3 === 1) k.hoop(1.75, 0.09, { rx: 90, y, z: -1.75, c: CYAN, glow: 1.5, n: 28 });
  }
  // head: a crown the cable runs out of
  k.at({ y: H + 1 }, () => {
    k.cyl(2.5, 1.5, 0.8, { n: 8, smooth: false, c: PALE }).cyl(2.6, 2.6, 0.3, { y: 0.8, n: 8, smooth: false, c: ORANGE });
    k.ring(4, 1.9, (q) => q.box(0.5, 1.7, 0.4, { y: 1.1, c: STEEL, top: 0.5 }).ball(0.12, { y: 2.75, c: '#ff5a3c', glow: 3, n: 6, ao: 0 }), 45);
    k.cyl(0.34, 0.6, 1.4, { y: 1.1, c: STEEL, n: 8 });
  });
  const TOP = 118;
  for (const [sx, sz] of [[0.28, 0], [-0.28, 0], [0, 0.28]] as const) k.cyl(0.05, 0.07, TOP, { x: sx, z: sz, y: H + 2, c: '#c9c4ba', n: 4, ao: 0 });
  for (let y = H + 8; y < TOP; y += 7) k.box(0.66, 0.1, 0.5, { y, c: STEEL, ao: 0 }).ball(0.09, { y: y + 0.1, c: LAMP, glow: 2.4, n: 6, ao: 0 });
  const y0 = ctx.h(x, z) - 0.1;
  ctx.mesh(k, { x, z, y: y0, ry: 12 }, { glow: 2.6, paint: 0.5 });
  if (ctx.near) {
    ctx.glow({ x, z, y: y0 + 2.4, color: LAMP, size: 11, power: 0.22 });
    ctx.plume({ x, z, y: y0 + 1, color: '#d8d4cc', n: 16, height: 2.6, size: [0.5, 2.4], spread: 4.2, alpha: 0.28, drift: [0.8, 0.2], life: 7 });
  }

  // cargo pods: brake at the crown, race up the cable
  const pod = ctx.kit(PALE);
  pod.lathe([[0.3, -1.1], [0.72, -0.7], [0.78, 0.5], [0.4, 1.15], [0.2, 1.25]], { n: 10, smooth: false });
  pod.lathe([[0.8, -0.2], [0.81, 0.15]], { n: 10, smooth: false, c: ORANGE, open: true, ao: 0 });
  for (let i = 0; i < 4; i++) pod.at({ ry: i * 90 }, () => pod.box(0.3, 0.16, 0.06, { z: 0.72, y: 0.55, c: CYAN, glow: 2.2, ao: 0 }));
  pod.cyl(0.34, 0.2, 0.25, { y: -1.35, c: CYAN, glow: 2.6, n: 8, ao: 0 });
  const geo = pod.build();
  for (let i = 0; i < 2; i++) {
    const m = ctx.mesh(geo, { x, z, ry: 12 }, { glow: 3, paint: 0.3 });
    const halo = ctx.near ? ctx.glow({ color: CYAN, size: 2.6, power: 0.45 }) : null;
    const move = (t: number) => {
      const u = (t / 22 + i * 0.5) % 1;
      const w = Math.abs(u * 2 - 1);
      const y = y0 + 2.4 + (1 - w) ** 2.4 * 95;
      m.position.y = y;
      if (halo) halo.position.set(x, y - 1.2, z);
    };
    move(5);
    ctx.tick(move);
  }
}

/** Mushroom giants of the crater: up to three caps on one stem, hollow below, lit from within. */
export function stackedCaps(k: Kit, h: number, caps: number, c: string, rim: string): Kit {
  k.tube([[0, -0.3, 0], [0.12 * h, h * 0.35, 0.05], [0.02, h * 0.7, 0], [0.08, h, 0]], (t) => h * (0.075 - t * 0.035), { c: '#aab4c4', tip: '#d8e4ea', n: 7 });
  for (let i = 0; i < caps; i++) {
    const y = h * (1 - i * 0.33);
    const r = h * [0.3, 0.24, 0.33][i]!;
    const x = h * [0.07, -0.06, 0.05][i]!;
    k.lathe([[r * 0.18, y - r * 0.24], [r, y - r * 0.16], [r * 0.9, y + r * 0.1], [r * 0.5, y + r * 0.3], [0.04, y + r * 0.36]], { x, n: 14, smooth: true, c, glow: 0.12, ao: 0.2 });
    k.hoop(r * 0.99, h * 0.012, { x, y: y - r * 0.15, z: -r * 0.99, rx: 90, c: rim, glow: 1.4, n: 18 });
    for (let j = 0; j < 6; j++) k.ball(r * 0.06, { x: x + Math.sin(j * 2.4) * r * 0.55, z: Math.cos(j * 2.4) * r * 0.55, y: y + r * 0.13, c: rim, glow: 0.9, n: 6, ao: 0 });
  }
  return k;
}
