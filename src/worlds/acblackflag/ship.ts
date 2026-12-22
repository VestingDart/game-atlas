/** A brig of our own, lofted from cross sections. Bow towards +z, waterline at y = 0. `L` is the hull length. */
import { Kit } from '../../engine/kit';

export type P3 = [number, number, number];

export interface BrigOptions {
  L: number;
  /** ratlines, crew, barrels and other small things */
  fine: boolean;
  sail?: string;
  seam?: string;
  band?: string;
  /** default brig */
  masts?: 2 | 3;
}

export interface Brig {
  hull: Kit;
  /** draw double sided */
  sails: Kit;
  /** top of the main mast, where the flag flies */
  truck: P3;
  /** muzzles along both sides */
  ports: P3[];
}

const WOOD = '#5c3d25';
const SPAR = '#4a3220';
const ROPE = '#2b2018';
const GOLD = '#c2974a';

export function brig(o: BrigOptions): Brig {
  const L = o.L;
  const k = new Kit();
  const s = new Kit();
  const B = L * 0.135; // half beam
  const N = o.fine ? 22 : 9;

  const wide = (t: number) => {
    const a = t < 0.45 ? 0.7 + 0.3 * Math.sin((t / 0.45) * (Math.PI / 2)) : Math.cos(((t - 0.45) / 0.55) * (Math.PI / 2)) ** 0.62;
    return Math.max(0.02, a);
  };
  const rail = (t: number) => L * (0.11 + 0.09 * Math.max(0, 0.45 - t) ** 1.3 * 2.4 + 0.06 * Math.max(0, t - 0.6) ** 1.5 * 2.2);
  const keel = -L * 0.05;
  const zAt = (t: number, v: number) => (t - 0.5) * L * (0.88 + 0.12 * v) + (t > 0.85 ? (t - 0.85) * v * L * 0.35 : 0);
  const P = (t: number, v: number, side: number): P3 => [side * wide(t) * B * Math.sin((v * Math.PI) / 2) ** 0.55 * (1 - 0.1 * Math.max(0, v - 0.7) / 0.3), keel + (rail(t) - keel) * v, zAt(t, v)];

  // planking in bands
  const bands: [number, number, string][] = [
    [0, 0.3, '#2c1c14'],
    [0.3, 0.38, '#cdb98c'],
    [0.38, 0.52, WOOD],
    [0.52, 0.57, '#241811'],
    [0.57, 0.76, o.band ?? '#8a5a2c'],
    [0.76, 0.8, '#241811'],
    [0.8, 0.95, '#6b4428'],
    [0.95, 1, GOLD],
  ];
  for (const [v0, v1, c] of bands) {
    const t: P3[] = [];
    for (const side of [1, -1])
      for (let i = 0; i < N; i++) {
        const steps = Math.max(1, Math.round((v1 - v0) * (o.fine ? 8 : 3)));
        for (let j = 0; j < steps; j++) {
          const va = v0 + ((v1 - v0) * j) / steps;
          const vb = v0 + ((v1 - v0) * (j + 1)) / steps;
          const a = P(i / N, va, side);
          const b = P((i + 1) / N, va, side);
          const d = P((i + 1) / N, vb, side);
          const e = P(i / N, vb, side);
          side > 0 ? t.push(a, d, b, a, e, d) : t.push(a, b, d, a, d, e);
        }
      }
    k.tris(t, { c, ao: 0 });
  }
  // deck and inner bulwark
  const deckY = (t: number) => rail(t) - L * 0.028;
  for (let i = 0; i < N; i++) {
    const a = i / N;
    const b = (i + 1) / N;
    const l0 = P(a, 1, -1);
    const r0 = P(a, 1, 1);
    const l1 = P(b, 1, -1);
    const r1 = P(b, 1, 1);
    const dn = (p: P3, t: number): P3 => [p[0] * 0.93, deckY(t), p[2]];
    k.face([dn(l0, a), dn(r0, a), dn(r1, b), dn(l1, b)], { c: i % 2 ? '#b08a58' : '#a47e4e', ao: 0 });
    k.face([r0, r1, dn(r1, b), dn(r0, a)], { c: '#7a2a1e', ao: 0 }).face([l1, l0, dn(l0, a), dn(l1, b)], { c: '#7a2a1e', ao: 0 });
    k.face([r0, dn(r0, a), dn(r1, b), r1], { c: '#7a2a1e', ao: 0 }).face([l0, l1, dn(l1, b), dn(l0, a)], { c: '#7a2a1e', ao: 0 });
    for (const side of [1, -1]) k.beam(P(a, 1, side), P(b, 1, side), L * 0.012, { c: '#3a2415' });
  }

  // stern: flat transom with two rows of windows, gallery and lanterns
  const zs = zAt(0, 0.7);
  const tw = (v: number) => wide(0) * B * Math.sin((v * Math.PI) / 2) ** 0.55;
  const ys = (v: number) => keel + (rail(0) - keel) * v;
  const outline: P3[] = [];
  for (let j = 0; j <= 6; j++) outline.push([tw(j / 6), ys(j / 6), zAt(0, j / 6)]);
  for (let j = 0; j < 6; j++) {
    const a = outline[j]!;
    const b = outline[j + 1]!;
    k.face([a, [-a[0], a[1], a[2]], [-b[0], b[1], b[2]], b], { c: j < 2 ? '#2c1c14' : j === 4 ? '#7a2a1e' : WOOD, ao: 0 });
  }
  const sw = tw(1) * 1.7;
  const back = zAt(0, 1);
  for (const [v, rows] of [[0.64, 5], [0.86, 4]] as const) {
    const y = ys(v);
    const z = zAt(0, v) - L * 0.006;
    k.box(sw * 1.04, L * 0.006, L * 0.014, { c: GOLD, y: y - L * 0.022, z, ao: 0 }).box(sw * 1.04, L * 0.006, L * 0.014, { c: GOLD, y: y + L * 0.018, z, ao: 0 });
    for (let i = 0; i < rows; i++) {
      const x = -sw * 0.4 + (i * sw * 0.8) / (rows - 1);
      k.box((sw * 0.55) / rows, L * 0.028, L * 0.004, { c: '#ffc46a', x, y: y - L * 0.014, z: z - L * 0.002, glow: 0.65, ao: 0 });
      k.box(L * 0.004, L * 0.028, L * 0.008, { c: GOLD, x, y: y - L * 0.014, z: z - L * 0.003, ao: 0 });
    }
  }
  k.box(sw * 1.1, L * 0.012, L * 0.035, { c: '#3a2415', y: ys(0.55), z: zs - L * 0.02, ao: 0 });
  if (o.fine) for (let i = 0; i <= 12; i++) k.box(L * 0.005, L * 0.022, L * 0.005, { c: GOLD, x: -sw / 2 + (sw * i) / 12, y: ys(0.55) + L * 0.012, z: zs - L * 0.034, ao: 0 });
  for (const x of [-1, 0, 1]) {
    const y = rail(0) + L * (x ? 0.03 : 0.055);
    k.beam([x * sw * 0.42, rail(0), back], [x * sw * 0.42, y, back - L * 0.012], L * 0.006, { c: ROPE });
    k.box(L * 0.02, L * 0.026, L * 0.02, { c: '#ffd37a', x: x * sw * 0.42, y, z: back - L * 0.012, glow: 1, ao: 0 });
    k.spire(L * 0.018, L * 0.016, 6, { c: '#241811', x: x * sw * 0.42, y: y + L * 0.026, z: back - L * 0.012 });
  }
  k.box(L * 0.012, L * 0.1, L * 0.045, { c: '#3a2415', y: keel, z: zs - L * 0.015 });

  // poop rail and wheel
  const qy = deckY(0.08);
  k.box(wide(0.2) * B * 1.6, L * 0.035, L * 0.012, { c: '#6b4428', y: deckY(0.22), z: zAt(0.22, 1) });
  k.hoop(L * 0.022, L * 0.003, { c: GOLD, y: qy, z: zAt(0.14, 1) });
  k.box(L * 0.06, L * 0.022, L * 0.07, { c: '#6b4428', y: deckY(0.5), z: zAt(0.52, 1) });
  k.box(L * 0.05, L * 0.006, L * 0.06, { c: '#241811', y: deckY(0.5) + L * 0.022, z: zAt(0.52, 1) });

  // gun ports, lids swung open, barrels run out
  const ports: P3[] = [];
  for (const side of [1, -1])
    for (let i = 0; i < 7; i += o.fine ? 1 : 2) {
      const t = 0.17 + i * 0.1;
      const p = P(t, 0.665, side);
      const ry = Math.atan2(P(t + 0.02, 0.665, side)[0] - p[0], L * 0.02) * (180 / Math.PI);
      k.at({ x: p[0] + side * L * 0.002, y: p[1], z: p[2], ry }, (q) => {
        q.box(L * 0.008, L * 0.032, L * 0.036, { c: '#0e0907', y: -L * 0.016, ao: 0 });
        q.box(L * 0.006, L * 0.028, L * 0.04, { c: '#9a3222', x: side * L * 0.012, y: L * 0.014, rz: side * 48, ao: 0 });
        q.tube([[0, 0, 0], [side * L * 0.038, 0, 0]], L * 0.0085, { c: '#17130f', n: 6 });
      });
      ports.push([p[0] + side * L * 0.045, p[1], p[2]]);
    }

  // bowsprit with a bird figurehead
  const bow: P3 = [0, rail(1) - L * 0.02, zAt(1, 1) - L * 0.02];
  const tip: P3 = [0, rail(1) + L * 0.11, zAt(1, 1) + L * 0.27];
  k.tube([bow, tip], (t) => L * (0.012 - 0.006 * t), { c: SPAR, n: 6 });
  k.at({ y: rail(1) - L * 0.075, z: zAt(1, 0.8) - L * 0.012 }, () => {
    k.tube([[0, 0, 0], [0, L * 0.025, L * 0.035], [0, L * 0.05, L * 0.05]], (t) => L * (0.016 - 0.008 * t), { c: GOLD, n: 6 });
    k.spire(L * 0.007, L * 0.03, 4, { c: '#e8c56a', y: L * 0.05, z: L * 0.052, rx: 95 });
    for (const side of [1, -1]) k.tris([[0, L * 0.02, L * 0.02], [side * L * 0.04, L * 0.055, -L * 0.02], [side * L * 0.012, L * 0.01, -L * 0.035]], { c: GOLD, ao: 0 }).tris([[0, L * 0.02, L * 0.02], [side * L * 0.012, L * 0.01, -L * 0.035], [side * L * 0.04, L * 0.055, -L * 0.02]], { c: GOLD, ao: 0 });
  });

  // ---- masts and canvas
  const sail = s;
  const cloth = o.sail ?? '#e6d8b8';
  const seam = o.seam ?? '#d3c29c';
  const BRACE = (16 * Math.PI) / 180;
  const square = (mz: number, y0: number, h: number, wTop: number, wBot: number, belly: number) => {
    const nx = o.fine ? 12 : 6;
    const ny = o.fine ? 8 : 4;
    const Q = (u: number, v: number): P3 => {
      const w = wBot + (wTop - wBot) * v;
      const x = (u - 0.5) * w;
      // the foot lifts in the middle, the belly is deepest just below the middle
      const y = y0 + v * h + (1 - v) ** 3 * Math.sin(u * Math.PI) * h * 0.16;
      const z = belly * Math.sin(u * Math.PI) ** 0.7 * Math.sin(Math.PI * (0.06 + v * 0.9)) ** 0.8 + L * 0.012;
      return [x * Math.cos(BRACE) + z * Math.sin(BRACE), y, mz - x * Math.sin(BRACE) + z * Math.cos(BRACE)];
    };
    for (let i = 0; i < nx; i++) {
      const t: P3[] = [];
      for (let j = 0; j < ny; j++) {
        const a = Q(i / nx, j / ny);
        const b = Q((i + 1) / nx, j / ny);
        const c = Q((i + 1) / nx, (j + 1) / ny);
        const d = Q(i / nx, (j + 1) / ny);
        t.push(a, b, c, a, c, d);
      }
      sail.tris(t, { c: i % 3 === 1 ? seam : cloth, ao: 0.08 });
    }
    // yard and reef line
    const ex = (Math.cos(BRACE) * wTop) / 2 * 1.1;
    const ez = (-Math.sin(BRACE) * wTop) / 2 * 1.1;
    k.tube([[-ex, y0 + h, mz - ez], [0, y0 + h + L * 0.004, mz], [ex, y0 + h, mz + ez]], L * 0.007, { c: SPAR, n: 6 });
  };

  const masts =
    o.masts === 3
      ? [
          { z: L * 0.25, h: L * 0.68, w: 0.8 },
          { z: -L * 0.02, h: L * 0.82, w: 0.9 },
          { z: -L * 0.3, h: L * 0.6, w: 0.62 },
        ]
      : [
          { z: L * 0.2, h: L * 0.76, w: 0.95 },
          { z: -L * 0.14, h: L * 0.88, w: 1.06 },
        ];
  let truck: P3 = [0, 0, 0];
  masts.forEach((m, mi) => {
    const base = deckY(m.z / L + 0.5);
    const top = base + m.h;
    k.tube([[0, base, m.z], [0, base + m.h * 0.55, m.z - L * 0.006], [0, top, m.z - L * 0.012]], (t) => L * (0.015 - 0.009 * t), { c: SPAR, n: 7 });
    const W = L * 0.52 * m.w;
    square(m.z, base + m.h * 0.13, m.h * 0.3, W * 0.88, W, L * 0.1);
    square(m.z, base + m.h * 0.47, m.h * 0.26, W * 0.64, W * 0.84, L * 0.085);
    square(m.z, base + m.h * 0.76, m.h * 0.16, W * 0.44, W * 0.6, L * 0.055);
    // top platform
    k.cyl(L * 0.035, L * 0.028, L * 0.012, { c: '#3a2415', y: base + m.h * 0.44, z: m.z - L * 0.004, n: 10 });
    // shrouds
    const hi: P3 = [0, base + m.h * 0.45, m.z];
    for (const side of [1, -1]) {
      const feet: P3[] = [-0.02, -0.06, -0.1].map((d) => P((m.z + L * d) / L + 0.5, 1, side));
      for (const f of feet) k.beam(f, [side * L * 0.028, hi[1], m.z], L * 0.0032, { c: ROPE });
      k.beam([side * L * 0.028, hi[1], m.z], [0, top - L * 0.02, m.z - L * 0.012], L * 0.0028, { c: ROPE });
      if (o.fine)
        for (let r = 1; r < 9; r++) {
          const f = r / 9;
          const at = (p: P3): P3 => [p[0] + (side * L * 0.028 - p[0]) * f, p[1] + (hi[1] - p[1]) * f, p[2] + (m.z - p[2]) * f];
          k.beam(at(feet[0]!), at(feet[2]!), L * 0.0018, { c: ROPE });
        }
    }
    if (mi === 1) truck = [0, top, m.z - L * 0.012];
    else k.beam([0, top, m.z], [0, top + L * 0.05, m.z], L * 0.006, { c: SPAR });
  });
  const fore = masts[0]!;
  const main = masts[1]!;
  const topOf = (m: typeof fore) => deckY(m.z / L + 0.5) + m.h;
  // stays
  k.beam([0, topOf(fore), fore.z], tip, L * 0.003, { c: ROPE });
  k.beam([0, topOf(main), main.z], [0, topOf(fore) * 0.62, fore.z], L * 0.003, { c: ROPE });
  k.beam([0, topOf(main), main.z], [0, rail(0) + L * 0.02, back], L * 0.003, { c: ROPE });
  // three headsails
  for (const [a, h] of [[1, 0.94], [0.72, 0.74], [0.46, 0.54]] as const) {
    const front: P3 = [0, bow[1] + (tip[1] - bow[1]) * a, bow[2] + (tip[2] - bow[2]) * a];
    const head: P3 = [0, topOf(fore) * h, fore.z + L * 0.035];
    const clew: P3 = [L * 0.07, deckY(0.8) + L * (0.05 + (1 - a) * 0.08), fore.z + L * 0.12 + a * L * 0.04];
    const mid: P3 = [L * 0.06, (front[1] + head[1] + clew[1]) / 3, (front[2] + head[2] + clew[2]) / 3];
    sail.tris([front, clew, mid, clew, head, mid, head, front, mid], { c: cloth, ao: 0.06 });
    k.beam(front, head, L * 0.0025, { c: ROPE });
  }
  // spanker on its gaff
  {
    const base = deckY(main.z / L + 0.5);
    const a: P3 = [0, base + L * 0.09, main.z - L * 0.02];
    const b: P3 = [L * 0.09, base + L * 0.11, -L * 0.56];
    const c: P3 = [L * 0.07, base + main.h * 0.54, -L * 0.45];
    const d: P3 = [0, base + main.h * 0.42, main.z - L * 0.02];
    const m: P3 = [L * 0.09, (a[1] + c[1]) / 2, (a[2] + b[2] + c[2] + d[2]) / 4];
    sail.tris([a, b, m, b, c, m, c, d, m, d, a, m], { c: cloth, ao: 0.08 });
    k.beam(a, b, L * 0.01, { c: SPAR }).beam(d, c, L * 0.009, { c: SPAR });
  }

  if (o.fine) {
    // crew, cargo, anchor
    const man = (x: number, y: number, z: number, c: string) => {
      k.cyl(L * 0.006, L * 0.009, L * 0.03, { c, x, y, z, n: 6 }).ball(L * 0.007, { c: '#c99a74', x, y: y + L * 0.03, z, n: 6 });
      k.ball(L * 0.0076, { c: '#8a2a1e', x, y: y + L * 0.038, z, n: 6, half: true });
    };
    const shirts = ['#e3dac4', '#3d5a70', '#7a2a1e', '#4a4036', '#8a8f6a'];
    for (let i = 0; i < 18; i++) {
      const t = 0.1 + ((i * 0.618) % 1) * 0.76;
      const x = (((i * 0.377) % 1) - 0.5) * wide(t) * B * 1.4;
      man(x, deckY(t), zAt(t, 1), shirts[i % shirts.length]!);
    }
    man(0, deckY(0.14), zAt(0.11, 1), '#e9e2d0');
    for (let i = 0; i < 6; i++) k.cyl(L * 0.011, L * 0.011, L * 0.028, { c: '#7a5230', x: (i % 2 ? 1 : -1) * L * 0.05, y: deckY(0.36), z: zAt(0.33 + (i % 3) * 0.025, 1), n: 7 });
    for (const side of [1, -1]) {
      const p = P(0.86, 0.85, side);
      k.at({ x: p[0] + side * L * 0.012, y: p[1], z: p[2], ry: 90 }, () => k.beam([0, L * 0.03, 0], [0, -L * 0.045, 0], L * 0.008, { c: '#1c1a18' }).hoop(L * 0.024, L * 0.004, { c: '#1c1a18', arc: 180, rz: 180, y: -L * 0.018 }));
    }
  }
  return { hull: k, sails: s, truck, ports };
}
