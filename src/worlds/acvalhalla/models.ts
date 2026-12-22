/** Own models: the longhouse of Ravensthorpe, the great stone circle, churches, Roman leftovers, Asgard. */
import { Group, Mesh } from 'three';
import type { AirUniforms } from '../../engine/air';
import { Kit } from '../../engine/kit';
import { solidMaterial } from '../../engine/materials';
import { mulberry } from '../../engine/noise';

const FIRE = '#ffab4a';
const WOOD = '#6a472c';
const DARK = '#3c2a1c';
const CARVE = '#c99a45';
type P3 = [number, number, number];

/** A two sided quad. */
const quad = (k: Kit, a: P3, b: P3, c: P3, d: P3, col: string) => k.tris([a, b, c, a, c, d, a, c, b, a, d, c], { c: col, ao: 0 });

/**
 * The great hall: walls bowed like a hull, a shingled roof whose ridge sweeps up at both ends like a keel,
 * crossed beasts on the gables. Ridge along x, door towards +z. About eleven long and five high.
 */
export function longhouse(o: { len?: number; hall?: boolean; shingle?: [string, string] } = {}): Kit {
  const L = o.len ?? 10;
  const half = L / 2;
  const [s1, s2] = o.shingle ?? ['#8a4f2a', '#6f3c22'];
  const k = new Kit(WOOD);
  const n = 14;
  const rows = 6;
  const wallH = 1.25;
  const u = (i: number) => (i / n) * 2 - 1;
  const bow = (i: number) => 2.0 * (1 - 0.28 * u(i) ** 2);
  const ridge = (i: number) => 4.1 + 1.0 * u(i) ** 4 + 0.25 * u(i) ** 2;
  const at = (i: number, t: number, side: number): P3 => {
    // t 0 eave .. 1 ridge, the slope is a little hollow
    const w = bow(i) + 0.45;
    return [u(i) * half * (1 + 0.06 * t), wallH - 0.15 + (ridge(i) - wallH + 0.15) * t ** 1.18, side * w * (1 - t)];
  };
  // stone footing and walls
  for (let i = 0; i < n; i++) {
    const x0 = u(i) * half;
    const x1 = u(i + 1) * half;
    for (const s of [1, -1]) {
      quad(k, [x0, 0, s * (bow(i) + 0.12)], [x1, 0, s * (bow(i + 1) + 0.12)], [x1, 0.28, s * (bow(i + 1) + 0.1)], [x0, 0.28, s * (bow(i) + 0.1)], '#7d7a6c');
      quad(k, [x0, 0.28, s * bow(i)], [x1, 0.28, s * bow(i + 1)], [x1, wallH + 0.1, s * bow(i + 1)], [x0, wallH + 0.1, s * bow(i)], i % 2 ? '#8a6038' : '#7a5230');
      k.box(0.16, wallH + 0.12, 0.2, { x: x0, z: s * bow(i), c: DARK });
      for (let j = 0; j < rows; j++) {
        const t0 = j / rows;
        const t1 = (j + 1) / rows;
        const c = (j + (i % 2)) % 2 ? s1 : s2;
        quad(k, at(i, t0, s), at(i + 1, t0, s), at(i + 1, t1, s), at(i, t1, s), c);
      }
      k.beam(at(i, 0, s), at(i + 1, 0, s), 0.16, { c: CARVE });
    }
    k.beam([x0 * 1.06, ridge(i) + 0.05, 0], [x1 * 1.06, ridge(i + 1) + 0.05, 0], 0.26, { c: DARK });
    if (i % 2 === 0) k.spire(0.09, 0.3, 4, { x: (x0 + x1) * 0.53, y: (ridge(i) + ridge(i + 1)) / 2 + 0.12, c: CARVE });
  }
  // gables with carved barge boards
  for (const e of [1, -1]) {
    const i = e > 0 ? n : 0;
    const x = e * half;
    const w = bow(i);
    k.tris([[x, 0, w], [x, 0, -w], [x, wallH, -w], [x, 0, w], [x, wallH, -w], [x, wallH, w], [x, wallH, w], [x, wallH, -w], [x * 1.04, ridge(i) - 0.2, 0]].map((p) => p as P3).flatMap((p) => [p]), { c: '#9a7044', ao: 0.1 });
    k.tris([[x, 0, -w], [x, 0, w], [x, wallH, -w], [x, wallH, -w], [x, 0, w], [x, wallH, w], [x, wallH, -w], [x, wallH, w], [x * 1.04, ridge(i) - 0.2, 0]].map((p) => p as P3), { c: '#9a7044', ao: 0.1 });
    for (const s of [1, -1]) {
      const eave = at(i, 0, s);
      const top: P3 = [x * 1.09, ridge(i), 0];
      const end: P3 = [x * 1.12, ridge(i) + 1.0, -s * 0.75];
      k.beam([eave[0] + e * 0.08, eave[1], eave[2]], top, 0.24, { c: CARVE }).beam(top, end, 0.19, { c: CARVE });
      // beast head
      k.tube([end, [end[0] + e * 0.1, end[1] + 0.22, end[2] - s * 0.18], [end[0] + e * 0.16, end[1] + 0.12, end[2] - s * 0.46]], (t) => 0.14 - 0.07 * t, { c: CARVE, n: 5 });
    }
    k.box(0.1, 0.9, 0.62, { x: x + e * 0.06, c: '#2a1a10', ao: 0 }).box(0.07, 0.68, 0.42, { x: x + e * 0.1, c: FIRE, glow: 0.9, ao: 0 });
  }
  // the front door with its porch
  k.at({ z: bow(n / 2) }, () => {
    k.box(1.5, 1.75, 0.3, { c: DARK }).box(0.86, 1.3, 0.1, { z: 0.14, c: FIRE, glow: 0.8, ao: 0 });
    for (const s of [1, -1]) k.box(0.22, 2.0, 0.34, { x: s * 0.72, z: 0.1, c: CARVE });
    k.roof(1.0, 1.1, 2.0, { y: 1.85, z: 0.1, ry: 90, c: s2 });
    for (const s of [1, -1]) k.beam([s * 1.05, 1.8, 0.64], [-s * 0.25, 3.25, 0.64], 0.13, { c: CARVE });
  });
  // round shields hung along the eaves
  const shields = ['#b33a2a', '#d9c9a0', '#2f5a68', '#c9952f'];
  for (let i = 1; i < n; i++) {
    if (i === n / 2 || i === n / 2 - 1 || i === n / 2 + 1) continue;
    for (const s of [1, -1]) k.cyl(0.33, 0.33, 0.08, { x: u(i) * half, y: 0.75, z: s * (bow(i) + 0.14), rx: s * 90, c: shields[i % 4], n: 10 }).ball(0.08, { x: u(i) * half, y: 0.68, z: s * (bow(i) + 0.21), c: CARVE, n: 6 });
  }
  if (o.hall !== false) for (let i = 2; i < n - 1; i += 2) k.windows(0.3, 0.24, 1, 1, { x: u(i) * half + half / n, y: 0.88, z: bow(i) + 0.05, c: FIRE, size: 0.14 });
  return k;
}

/** A tall pole with a red banner and a black raven on it. The cloth faces +z. */
export function ravenBanner(h = 4): Kit {
  const k = new Kit(DARK);
  k.cyl(0.05, 0.08, h, { n: 6 }).beam([-0.1, h - 0.1, 0], [1.75, h - 0.1, 0], 0.09).ball(0.11, { y: h, c: CARVE, n: 8 });
  const c = '#a82f22';
  k.extrude([[0.1, h - 0.15], [1.65, h - 0.15], [1.65, h - 1.75], [1.27, h - 1.45], [0.88, h - 1.95], [0.49, h - 1.45], [0.1, h - 1.75]], 0.06, { c, ao: 0 });
  // raven, wings spread
  const y = h - 0.85;
  const x = 0.87;
  for (const z of [0.045, -0.045]) {
    k.extrude([[x - 0.68, y + 0.42], [x - 0.42, y + 0.2], [x - 0.62, y + 0.16], [x - 0.34, y], [x - 0.5, y - 0.1], [x - 0.12, y - 0.14], [x - 0.2, y - 0.46], [x, y - 0.32], [x + 0.2, y - 0.46], [x + 0.12, y - 0.14], [x + 0.5, y - 0.1], [x + 0.34, y], [x + 0.62, y + 0.16], [x + 0.42, y + 0.2], [x + 0.68, y + 0.42], [x + 0.14, y + 0.14], [x + 0.12, y + 0.32], [x + 0.28, y + 0.3], [x, y + 0.46], [x - 0.11, y + 0.32], [x - 0.14, y + 0.14]], 0.02, { c: '#141112', z, ao: 0 });
  }
  return k;
}

/** The stone circle, far larger than life: thirty posts under lintels and a horseshoe of five trilithons. */
export function stones(): Kit {
  const k = new Kit('#a8a697');
  const rnd = mulberry(12);
  const R = 4.6;
  const n = 22;
  const tone = () => ['#a8a697', '#97968a', '#b5b2a0', '#8c8d82'][Math.floor(rnd() * 4)]!;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const fallen = i === 3 || i === 4 || i === 15;
    const h = fallen ? 0.8 + rnd() * 0.8 : 2.6;
    k.box(0.68, h, 0.46, { x: Math.sin(a) * R, z: Math.cos(a) * R, ry: (a * 180) / Math.PI, c: tone(), top: 0.84, ao: 0.4 });
    const b = ((i + 0.5) / n) * Math.PI * 2;
    if (![2, 3, 4, 14, 15, 20].includes(i)) k.box((R * 6.283) / n + 0.1, 0.42, 0.55, { x: Math.sin(b) * R * 0.99, z: Math.cos(b) * R * 0.99, y: 2.6, ry: (b * 180) / Math.PI, c: tone(), ao: 0.1 });
  }
  // trilithons, the tallest at the back, open towards +z
  for (const [deg, h] of [[180, 4.4], [122, 3.8], [238, 3.8], [64, 3.2], [296, 3.2]] as const) {
    k.at({ x: Math.sin((deg * Math.PI) / 180) * 2.45, z: Math.cos((deg * Math.PI) / 180) * 2.45, ry: deg }, () => {
      for (const s of [1, -1]) k.box(0.74, h, 0.58, { x: s * 0.56, c: tone(), top: 0.82, ao: 0.4 });
      k.box(2.0, 0.55, 0.66, { y: h, c: tone(), ao: 0.1 });
    });
  }
  k.box(1.5, 0.3, 0.6, { z: -0.6, c: '#7f8a7c' });
  for (let i = 0; i < 14; i++) {
    const a = rnd() * 6.28;
    k.rock(0.18 + rnd() * 0.22, { x: Math.sin(a) * 3.5, z: Math.cos(a) * 3.5, c: tone(), seed: i });
  }
  // fallen pieces and the leaning heel stone outside
  k.box(2.3, 0.42, 0.66, { x: 5.6, z: 1.4, ry: 70, c: tone() }).box(0.7, 2.0, 0.6, { x: 1.2, z: 7.2, rz: 12, rx: -6, c: '#8c8d82', top: 0.6 });
  return k;
}

/** Roman arches, partly broken off. Along x. */
export function aqueduct(n: number, h = 2): Kit {
  const k = new Kit('#c3ab86');
  for (let i = 0; i <= n; i++) {
    const tall = i === n ? h * 0.55 : h;
    k.box(0.3, tall, 0.42, { x: i, top: 0.92 });
  }
  for (let i = 0; i < n - 1; i++) {
    k.at({ x: i + 0.5 }, () => {
      for (let j = 0; j < 6; j++) {
        const a = Math.PI * (j / 6);
        const b = Math.PI * ((j + 1) / 6);
        k.beam([-Math.cos(a) * 0.38, h - 0.55 + Math.sin(a) * 0.38, 0], [-Math.cos(b) * 0.38, h - 0.55 + Math.sin(b) * 0.38, 0], 0.2, { c: '#b39a76' });
      }
      k.box(1.0, 0.26, 0.4, { y: h - 0.1 });
      if (i % 3 !== 2) k.box(1.0, 0.12, 0.48, { y: h + 0.16, c: '#a98a68' });
    });
  }
  return k;
}

/** Anglo-Saxon church: stone nave, square west tower with a pointed helm. Front +z. */
export function minster(o: { s?: number; roof?: string } = {}): Kit {
  const W = '#d5c9aa';
  const R = o.roof ?? '#5f6f74';
  const k = new Kit(W);
  k.at({ s: o.s ?? 1 }, () => {
    k.box(1.2, 1.1, 2.6, { z: -0.4 }).roof(2.7, 0.85, 1.34, { y: 1.1, z: -0.4, ry: 90, c: R });
    k.box(2.4, 0.85, 0.8, { z: -0.7 }).roof(2.5, 0.55, 0.9, { y: 0.85, z: -0.7, c: R });
    k.cyl(0.55, 0.55, 0.9, { z: -1.7, n: 10 }).cone(0.6, 0.5, { z: -1.7, y: 0.9, n: 10, c: R });
    k.box(0.95, 2.5, 0.95, { z: 1.25 }).box(1.05, 0.12, 1.05, { z: 1.25, y: 1.75, c: '#b5a78a' }).spire(0.74, 1.15, 4, { z: 1.25, y: 2.5, ry: 45, c: R });
    k.beam([0, 3.55, 1.25], [0, 4.0, 1.25], 0.06, { c: CARVE }).beam([-0.14, 3.85, 1.25], [0.14, 3.85, 1.25], 0.06, { c: CARVE });
    k.windows(0.5, 0.45, 2, 1, { y: 1.95, z: 1.735, c: FIRE, size: 0.12 }).box(0.36, 0.62, 0.06, { z: 1.74, c: '#3a2a1e', ao: 0 });
    for (const s of [1, -1]) k.windows(2.2, 0.35, 5, 1, { x: s * 0.61, y: 0.45, z: -0.4, ry: s * 90, c: FIRE, size: 0.1 });
  });
  return k;
}

/** Synin: a raven with beating wings. Nose +z. */
export function raven(air: AirUniforms, span = 3.6): { object: Group; tick: (t: number) => void } {
  const root = new Group();
  const mat = solidMaterial(air, { gloss: 0.25 });
  const body = new Kit('#1a181c');
  body.tube([[0, 0, -0.55], [0, 0.02, -0.2], [0, 0.04, 0.2], [0, 0.1, 0.42]], (t) => [0.04, 0.17, 0.16, 0.1][Math.round(t * 3)]!, { n: 8 });
  body.spire(0.07, 0.3, 5, { z: 0.48, y: 0.1, rx: 94, c: '#343038' });
  for (const s of [1, -1]) body.ball(0.025, { x: s * 0.08, y: 0.12, z: 0.45, c: '#ffd070', glow: 1, n: 5 });
  for (let i = -2; i <= 2; i++) quad(body, [0, 0.02, -0.45], [i * 0.11 - 0.07, 0.02, -0.98], [i * 0.11 + 0.07, 0.02, -0.98], [0, 0.02, -0.46], '#141217');
  root.add(new Mesh(body.build(), mat));
  const wings = [1, -1].map((s) => {
    const w = new Kit('#1c1a20');
    quad(w, [0, 0, 0.26], [s * 0.95, 0, 0.34], [s * 0.95, 0, -0.22], [0, 0, -0.28], '#201d25');
    for (let i = 0; i < 5; i++) quad(w, [s * 0.9, 0, 0.32 - i * 0.12], [s * (1.85 - i * 0.07), 0.05, 0.16 - i * 0.2], [s * (1.78 - i * 0.07), 0.05, 0.07 - i * 0.2], [s * 0.9, 0, 0.2 - i * 0.12], '#121015');
    const m = new Mesh(w.build(), mat);
    root.add(m);
    return m;
  });
  root.scale.setScalar(span / 3.6);
  return {
    object: root,
    tick: (t) => {
      const a = 0.12 + Math.sin(t * 4.6) * 0.45 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.6)));
      wings[0]!.rotation.z = a;
      wings[1]!.rotation.z = -a;
    },
  };
}

/** Asgard: a torn-off rock in the sky with a golden hall roofed in shields, white towers and a golden ash. */
export function asgard(): Kit {
  const k = new Kit('#77756e');
  const rnd = mulberry(31);
  // the underside: rock that hangs in roots and spikes
  k.lathe([[0.2, -6.4], [1.3, -4.6], [2.4, -3.8], [3.3, -2.4], [5.1, -1.4], [6.0, -0.35], [6.2, 0]], { n: 11, smooth: false, c: '#6c685f' });
  for (let i = 0; i < 22; i++) {
    const a = rnd() * 6.28;
    const d = Math.sqrt(rnd()) * 4.6;
    k.cone(0.4 + rnd() * 0.8, 1.3 + rnd() * 2.6, { x: Math.sin(a) * d, z: Math.cos(a) * d, y: -0.6 - (1 - d / 5) * 2.2, rx: 180, c: i % 2 ? '#5d5a54' : '#85807a', n: 6 });
  }
  k.cyl(6.2, 6.2, 0.3, { n: 22, c: '#6f8c3a' });
  k.wall(Array.from({ length: 20 }, (_, i) => [Math.sin(i * 0.314 + 0.157) * 5.7, Math.cos(i * 0.314 + 0.157) * 5.7] as const), 0.7, 0.2, { closed: true, c: '#e6dcc2', y: 0.25 });
  k.at({ y: 0.3 }, () => {
    // stepped hall
    k.box(4.6, 0.45, 3.0, { z: -0.8, c: '#e6dcc2' }).box(3.8, 1.4, 2.2, { z: -0.9, y: 0.45, c: '#d8c49a' });
    for (let i = 0; i < 9; i++) k.cyl(0.11, 0.13, 1.45, { x: -1.9 + i * 0.475, z: 0.35, y: 0.45, c: '#f0e6cc', n: 8 });
    k.roof(4.4, 1.7, 3.0, { y: 1.9, z: -0.8, c: '#e0a834' }).roof(2.6, 1.3, 2.0, { y: 2.9, z: -0.9, c: '#f0c04c' });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 10 - j; i++) k.cyl(0.2, 0.2, 0.05, { x: -1.8 + i * 0.4 + j * 0.2, y: 2.05 + j * 0.42, z: 0.62 - j * 0.37, rx: 48, c: (i + j) % 2 ? '#f6d066' : '#c78a24', n: 8 });
    k.windows(3.2, 0.5, 8, 1, { y: 0.9, z: 0.22, c: '#ffe2a0', size: 0.2 });
    for (const s of [1, -1]) {
      k.beam([s * 2.2, 1.85, 0.7], [-s * 0.5, 3.9, -0.8], 0.14, { c: '#f0c04c' });
      k.cyl(0.42, 0.5, 3.2, { x: s * 3.3, z: -1.2, c: '#eee4cc', n: 10 }).cyl(0.62, 0.52, 0.25, { x: s * 3.3, z: -1.2, y: 3.2, c: '#d8c49a', n: 10 }).cone(0.6, 1.8, { x: s * 3.3, z: -1.2, y: 3.45, c: '#e8b23c', n: 10, glow: 0.25 });
      k.ring(6, 0.47, (q) => q.windows(0.14, 0.3, 1, 1, { y: 2.3, c: '#ffe2a0', size: 0.11 }), 0);
      k.cyl(0.22, 0.28, 1.9, { x: s * 2.2, z: 3.3, c: '#eee4cc', n: 8 }).cone(0.34, 0.9, { x: s * 2.2, z: 3.3, y: 1.9, c: '#e8b23c', n: 8 });
    }
    // the golden tree beside the hall
    k.tube([[-3.6, 0, 1.6], [-3.5, 1.2, 1.5], [-3.8, 2.2, 1.6]], (t) => 0.28 - 0.16 * t, { c: '#8a6a48', n: 7 });
    for (const [x, y, z, r] of [[-3.8, 2.0, 1.6, 1.1], [-3.0, 1.9, 2.0, 0.7], [-4.5, 1.8, 1.1, 0.7], [-3.7, 2.9, 1.4, 0.7]] as const) k.crown(r, { x, y, z, c: '#c98a20', tip: '#ffd866', glow: 0.3, seed: Math.floor(r * 9) });
    // pool that spills over the edge
    k.cyl(1.0, 1.0, 0.04, { x: 3.0, z: 2.6, c: '#8fe0ee', n: 16, glow: 0.35, ao: 0 }).box(0.55, 0.04, 2.0, { x: 3.7, z: 4.2, ry: 22, c: '#8fe0ee', glow: 0.35, ao: 0 });
  });
  return k;
}

export function sheep(): Kit {
  const k = new Kit('#e4dcc8');
  k.ball(0.14, { y: 0.06, n: 8, squash: 0.8 }).ball(0.065, { z: 0.15, y: 0.16, c: '#3a322c', n: 6 });
  for (const x of [-0.07, 0.07]) for (const z of [-0.07, 0.07]) k.box(0.03, 0.09, 0.03, { x, z, c: '#3a322c', ao: 0 });
  return k;
}
