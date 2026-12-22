/**
 * Eigene Entwürfe für Kupferholm: Maschinen, Förderbänder, Seilbahn, Masten und die Himmelsschleuder.
 * Palette: Kupferbernstein und Petrol auf Beton, warmes Lampenlicht.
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
 * Die Himmelsschleuder: eine Startschiene, die flach aus dem Werk läuft, sich über die Bucht hebt und steil in den
 * Himmel zeigt. Spulenringe, A-Böcke, eine Ladehalle am Fuß. Frachtschlitten beschleunigen und fliegen davon.
 */
export function skySling(ctx: WorldCtx): void {
  const z = 13.5;
  // side profile x/y: flat run, then a long upward curve
  const prof: [number, number][] = [[-29, 3.6], [-20, 3.6], [-12, 3.8], [-5, 4.6], [1, 6.2], [7, 8.8], [12, 12.2], [16.5, 16.4], [20, 21], [22.6, 25.6]];
  const fine: P3[] = [];
  for (let i = 0; i < prof.length - 1; i++) {
    const [p0, p1, p2, p3] = [prof[Math.max(0, i - 1)]!, prof[i]!, prof[i + 1]!, prof[Math.min(prof.length - 1, i + 2)]!];
    for (let j = 0; j < 5; j++) {
      const t = j / 5;
      const f = (q: 0 | 1) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t * t * t);
      fine.push([f(0), f(1), z]);
    }
  }
  fine.push([prof[prof.length - 1]![0], prof[prof.length - 1]![1], z]);

  const k = ctx.kit(CONCRETE);
  // twin rails with sleepers
  for (const s of [0.55, -0.55]) {
    k.tube(fine.map((p) => [p[0], p[1], p[2] + s] as P3), 0.29, { c: '#d8d2c4', n: 6 });
    k.tube(fine.map((p) => [p[0], p[1] - 0.5, p[2] + s * 0.6] as P3), 0.19, { c: COPPER, n: 5 });
  }
  for (let i = 1; i < fine.length; i += 2) {
    const [x, y] = fine[i]!;
    k.beam([x, y - 0.05, z - 0.62], [x, y - 0.05, z + 0.62], 0.16, { c: STEEL });
    k.beam([x, y - 0.5, z], [fine[i - 1]![0], fine[i - 1]![1], z], 0.1, { c: STEEL });
  }
  // coil rings, wider and denser towards the muzzle
  const l = track(fine);
  const p = new Vector3();
  const q = new Vector3();
  const coils: { s: number; r: number }[] = [];
  for (let s = 9; s < l.total; s += 4.6) coils.push({ s, r: 1.25 + 0.55 * (s / l.total) });
  coils.push({ s: l.total - 0.4, r: 2.3 });
  for (const c of coils) {
    l.at(c.s, p);
    l.at(Math.min(l.total - 0.01, c.s + 0.3), q);
    const tilt = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI || 55;
    k.at({ x: p.x, y: p.y + 0.15, z, rz: tilt }, (g) => {
      g.at({ ry: 90 }, (h) => {
        h.hoop(c.r, 0.31, { y: -c.r, c: COPPER, n: 22 });
        h.hoop(c.r * 0.82, 0.07, { y: -c.r * 0.82, c: CYAN, glow: 1.9, n: 22, z: 0.16 });
      });
      for (let a = 0; a < 6; a++) g.box(0.46, 0.34, 0.34, { c: PETROL, y: Math.cos((a * Math.PI) / 3) * c.r - 0.17, z: Math.sin((a * Math.PI) / 3) * c.r, ao: 0 });
    });
  }
  // A-frames down to ground or sea
  for (const x of [-24, -17, -10, -3.5, 3, 9.5, 14.5, 19]) {
    let y = 0;
    for (let i = 1; i < fine.length; i++) if (fine[i]![0] >= x) { y = fine[i]![1] - 0.55; break; }
    const g = Math.max(-1.2, ctx.h(x, z)) - 0.2;
    const spread = 0.9 + (y - g) * 0.16;
    for (const s of [1, -1]) {
      k.tube([[x, g, z + s * spread], [x, y, z + s * 0.45]], (t) => 0.55 - 0.28 * t, { c: CONCRETE, n: 6 });
      k.box(0.9, 0.5, 0.9, { x, y: g, z: z + s * spread, c: CONCRETE2 });
    }
    for (let h = 0.45; h < 0.95; h += 0.3) k.beam([x, g + (y - g) * h, z - spread + (spread - 0.45) * h], [x, g + (y - g) * h, z + spread - (spread - 0.45) * h], 0.14, { c: COPPER });
  }
  // two long stay masts at the steep end
  for (const s of [1, -1]) {
    k.tube([[13, -0.6, z + s * 6.5], [15.5, 12, z + s * 3.2], [17, 22, z + s * 1.1]], (t) => 0.55 - 0.4 * t, { c: CONCRETE, n: 7 });
    k.beam([17, 22, z + s * 1.1], [21.4, 23.4, z + s * 0.6], 0.09, { c: STEEL }).beam([17, 22, z + s * 1.1], [9, 10.3, z + s * 0.6], 0.09, { c: STEEL });
    k.ball(0.24, { x: 17, y: 22.05, z: z + s * 1.1, c: '#ff5a3c', glow: 3, n: 8 });
  }
  ctx.mesh(k, {}, { glow: 2.6, paint: 0.6 });

  // loading hall at the breech
  const h = ctx.kit(CONCRETE);
  h.box(6.2, 0.5, 5.4, { c: CONCRETE2 });
  for (const s of [1, -1]) {
    h.box(5.6, 2.4, 1.1, { c: '#bdb5a5', z: s * 1.95, y: 0.5, top: 0.9 });
    h.box(5.7, 0.35, 1.2, { c: COPPER, z: s * 1.95, y: 2.2 });
    h.windows(4.6, 0.55, 9, 1, { y: 1.2, z: s * 2.51, ry: s > 0 ? 0 : 180, c: LAMP });
    h.at({ x: -3.9, z: s * 1.8 }, (g) => tank(g, 0.8, 1.9));
  }
  h.box(1.8, 0.7, 4.2, { c: PETROL, x: -1.6, y: 2.9, top: 0.85 }).windows(1.2, 0.3, 4, 1, { x: -1.6, y: 3.08, z: 2.07, c: CYAN });
  h.cyl(0.05, 0.09, 2.4, { c: STEEL, x: -1.6, y: 3.6, n: 5 }).ball(0.14, { c: '#ff5a3c', x: -1.6, y: 6, glow: 3, n: 6 });
  ctx.mesh(h, { x: -28, y: ctx.h(-28, z) - 0.05, z }, { glow: 2.6 });

  // cargo sleds: slow out of the hall, then faster, off the muzzle and fading upwards
  const sled = ctx.kit('#e4ddcc');
  sled.lathe([[0.3, -0.9], [0.5, -0.4], [0.45, 0.5], [0.05, 1.25]], { rz: -90, y: 0.62, n: 8, smooth: false });
  sled.box(1.1, 0.22, 1.0, { c: COPPER, y: 0.14 });
  for (const s of [1, -1]) sled.box(0.6, 0.08, 0.3, { c: PETROL, x: -0.6, y: 0.62, z: s * 0.55, ry: s * 25 });
  sled.cyl(0.26, 0.26, 0.12, { rz: -90, x: -0.9, y: 0.62, c: CYAN, glow: 3, n: 8 });
  const geo = sled.build();
  const last = fine[fine.length - 1]!;
  const prev = fine[fine.length - 3]!;
  const dir = new Vector3(last[0] - prev[0], last[1] - prev[1], 0).normalize();
  const n = ctx.near ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const m = ctx.mesh(geo, {}, { glow: 3, paint: 0.3 });
    m.rotation.order = 'ZYX';
    const halo = ctx.near ? ctx.glow({ color: CYAN, size: 1.7, power: 0.5 }) : null;
    const move = (t: number) => {
      const u = ((t / 9 + i / n) % 1) * 1.25;
      const s = u * u * (l.total + 22);
      if (s < l.total) {
        l.at(s, p);
        l.at(Math.min(l.total - 0.01, s + 0.4), q);
      } else {
        p.set(last[0], last[1], z).addScaledVector(dir, s - l.total);
        q.copy(p).add(dir);
      }
      m.position.copy(p);
      m.rotation.set(0, 0, Math.atan2(q.y - p.y, q.x - p.x || 0.01));
      m.visible = s < l.total + 24;
      if (halo) {
        halo.position.set(p.x - Math.cos(m.rotation.z), p.y + 0.5 - Math.sin(m.rotation.z), z);
        halo.visible = m.visible;
      }
    };
    move(3.4);
    ctx.tick(move);
  }
}
