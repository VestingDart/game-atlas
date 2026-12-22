/** Own models of this world: casing pyramids, the sphinx, the Pharos, temples of Egypt, boats and beasts. */
import { Group, Mesh } from 'three';
import type { AirUniforms } from '../../engine/air';
import { Kit } from '../../engine/kit';
import { solidMaterial } from '../../engine/materials';

const LIGHT = '#ffb45a';
const GOLD = '#e8ae32';

/** Smooth limestone pyramid: faces laid in courses of two tones, a gilded capstone on top. */
export function casing(w: number, o: { a?: string; b?: string; base?: string; courses?: number; door?: boolean; lift?: number } = {}): Kit {
  const k = new Kit();
  const h = w * 0.66;
  const n = o.courses ?? 16;
  const top = 0.87;
  const side = (y: number) => w * (1 - y / h);
  k.box(w * 1.04, 0.16, w * 1.04, { c: '#b99461', y: -0.04, ao: 0.1 });
  for (let i = 0; i < n; i++) {
    const y0 = (i * h * top) / n;
    const y1 = ((i + 1) * h * top) / n;
    const c = o.base && i < n * 0.2 ? o.base : i % 2 ? (o.a ?? '#e4d9bd') : (o.b ?? '#d9ccab');
    k.box(side(y0), y1 - y0, side(y0), { c, y: y0 + 0.1, top: side(y1) / side(y0), ao: 0, glow: o.lift });
  }
  const s = side(h * top);
  k.box(s * 1.04, h * (1 - top), s * 1.04, { c: GOLD, y: h * top + 0.1, top: 0.01, ao: 0, glow: 0.45 });
  if (o.door !== false) {
    const y = h * 0.14;
    const z = side(y) / 2;
    k.at({ y: y + 0.1, z }, () => {
      k.box(w * 0.075, w * 0.07, 0.3, { c: '#3a2a1c', z: -0.1, ao: 0 });
      for (const sx of [1, -1]) k.beam([sx * w * 0.055, w * 0.065, 0.08], [0, w * 0.11, 0.02], w * 0.022, { c: '#c6b28a' });
    });
  }
  return k;
}

/** Recumbent lion with a king's head. Front +z, about six units long. */
export function sphinx(): Kit {
  const S = '#b9824a';
  const D = '#94653a';
  const B = '#1d5c94';
  const k = new Kit(S);
  // plinth
  k.box(3.0, 0.22, 6.9, { c: '#a98050', ao: 0.15 }).box(2.7, 0.2, 6.6, { c: '#e0c896', y: 0.2 });
  k.at({ y: 0.38 }, () => {
    // haunches, back and tail
    for (const s of [1, -1]) {
      k.ball(0.82, { x: s * 0.6, z: -2.05, y: -0.1, squash: 0.95, n: 12 });
      k.box(0.42, 0.34, 1.35, { x: s * 1.04, z: -1.65, c: S, top: 0.85 });
    }
    k.tube([[0, 0.9, -2.5], [0, 1.02, -1.4], [0, 0.95, -0.2], [0, 1.12, 0.75]], (t) => 0.82 - 0.1 * Math.sin(t * Math.PI), { n: 10, c: S });
    k.box(1.55, 0.95, 3.4, { z: -0.6, top: 0.8 });
    k.tube([[0.4, 0.5, -2.85], [1.25, 0.2, -2.6], [1.33, 0.15, -1.3], [1.2, 0.42, -0.75]], (t) => 0.14 - 0.04 * t, { n: 6, c: D });
    // forelegs with paws
    for (const s of [1, -1]) {
      k.box(0.54, 0.46, 2.5, { x: s * 0.64, z: 2.0, top: 0.86 });
      k.box(0.62, 0.34, 0.5, { x: s * 0.64, z: 3.15, c: '#d2a366', top: 0.8 });
      for (const t of [-0.2, 0, 0.2]) k.box(0.035, 0.3, 0.14, { x: s * 0.64 + t, z: 3.4, c: D, ao: 0 });
      k.ball(0.5, { x: s * 0.62, z: 0.95, y: 0.15, n: 10, squash: 1.1 });
    }
    // stele between the paws
    k.box(0.56, 0.9, 0.14, { z: 2.0, c: '#8e6a48' }).box(0.36, 0.5, 0.03, { z: 2.09, y: 0.24, c: '#d8b77e', ao: 0 });
    // chest and neck
    k.box(1.5, 1.85, 0.85, { z: 0.95, top: 0.72, c: S });
    // nemes: the striped headcloth, wide at the shoulders
    k.extrude([[-1.18, 1.75], [1.18, 1.75], [0.72, 2.95], [0.52, 3.42], [0, 3.56], [-0.52, 3.42], [-0.72, 2.95]], 0.55, { c: '#d9a93f', z: 0.98, ao: 0.1 });
    for (let i = 0; i < 6; i++) {
      const y = 1.86 + i * 0.22;
      const half = 1.16 - i * 0.082;
      for (const s of [1, -1]) k.box(half - 0.44, 0.09, 0.6, { x: s * (0.44 + (half - 0.44) / 2), y, z: 0.98, c: B, ao: 0 });
    }
    for (const s of [1, -1]) {
      k.box(0.34, 1.05, 0.2, { x: s * 0.52, y: 1.3, z: 1.43, c: '#d9a93f', top: 0.9, ao: 0 });
      for (let i = 0; i < 4; i++) k.box(0.36, 0.08, 0.22, { x: s * 0.52, y: 1.42 + i * 0.24, z: 1.43, c: B, ao: 0 });
    }
    // head
    k.ball(0.53, { z: 1.32, y: 2.14, squash: 1.18, n: 14, c: '#d3a266' });
    k.box(0.98, 0.17, 0.42, { z: 1.52, y: 3.14, c: '#e8ae32', ao: 0 });
    k.tube([[0, 3.2, 1.76], [0, 3.46, 1.8], [0, 3.52, 1.93]], 0.055, { c: '#f0c04a', n: 5 });
    for (const s of [1, -1]) {
      k.box(0.2, 0.075, 0.06, { x: s * 0.2, y: 2.9, z: 1.81, c: '#3b2a20', ao: 0 }).box(0.3, 0.04, 0.06, { x: s * 0.22, y: 3.01, z: 1.8, c: B, ao: 0 });
      k.ball(0.15, { x: s * 0.6, y: 2.6, z: 1.36, n: 8, squash: 1.4, c: '#d3a266' });
    }
    k.box(0.14, 0.34, 0.2, { y: 2.56, z: 1.82, top: 0.6, c: '#c6955a' }).box(0.32, 0.06, 0.07, { y: 2.37, z: 1.8, c: '#94603c', ao: 0 });
    k.box(0.2, 0.55, 0.22, { y: 1.6, z: 1.7, c: '#8f6a44', top: 1.3 });
  });
  return k;
}

/** The lighthouse of Alexandria: square, octagon, round, a fire and a golden figure. About ten units high. */
export function pharos(): Kit {
  const W = '#e2d5b6';
  const T = '#c9b48c';
  const k = new Kit(W);
  k.wall([[-2.0, -1.8], [2.0, -1.8], [2.0, 1.8], [-2.0, 1.8]], 0.7, 0.24, { closed: true, c: T });
  for (const [x, z] of [[-2, -1.8], [2, -1.8], [2, 1.8], [-2, 1.8]] as const) k.box(0.55, 1.15, 0.55, { x, z, c: T, top: 0.85 }).spire(0.36, 0.34, 4, { x, z, y: 1.15, ry: 45, c: '#3f8f93' });
  k.box(2.7, 0.6, 2.5, { c: T, top: 0.93 });
  k.box(2.0, 4.0, 2.0, { y: 0.6, top: 0.76 });
  for (let i = 1; i < 4; i++) {
    const s = 2.0 * (1 - 0.24 * (i / 4));
    k.box(s + 0.08, 0.08, s + 0.08, { y: 0.6 + i, c: T, ao: 0 });
    for (const r of [0, 90, 180, 270]) k.at({ ry: r }, (q) => q.windows(0.8, 0.25, 3, 1, { y: 0.25 + i, z: s / 2 + 0.035, c: LIGHT, size: 0.1 }));
  }
  k.box(0.5, 0.8, 0.12, { y: 0.6, z: 0.99, c: '#4a3426', ao: 0 });
  k.box(1.86, 0.24, 1.86, { y: 4.55, c: T, ao: 0 });
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) k.cone(0.1, 0.55, { x: x * 0.82, z: z * 0.82, y: 4.79, c: GOLD, n: 6 });
  k.cyl(0.6, 0.72, 2.3, { y: 4.79, n: 8, smooth: false });
  k.ring(8, 0.645, (q) => q.windows(0.2, 0.3, 1, 1, { y: 5.9, z: 0.02, c: LIGHT, size: 0.11 }));
  k.cyl(0.82, 0.74, 0.18, { y: 7.09, n: 8, c: T, smooth: false });
  k.cyl(0.4, 0.46, 1.0, { y: 7.27, n: 14 });
  k.cyl(0.62, 0.55, 0.12, { y: 8.27, n: 14, c: T });
  k.ring(8, 0.45, (q) => q.cyl(0.055, 0.055, 0.7, { y: 8.39, n: 6, c: W }));
  k.cyl(0.26, 0.3, 0.55, { y: 8.39, n: 10, c: '#ffc04a', glow: 2.2 });
  k.lathe([[0.62, 0], [0.55, 0.14], [0.3, 0.36], [0.06, 0.48]], { y: 9.09, n: 14, c: GOLD, smooth: true });
  // the figure on the very top
  k.lathe([[0.14, 0], [0.09, 0.45], [0.13, 0.62], [0.05, 0.7]], { y: 9.55, n: 8, c: GOLD, smooth: true });
  k.ball(0.09, { y: 10.24, n: 8, c: GOLD }).beam([0.1, 10.1, 0], [0.3, 10.5, 0], 0.05, { c: GOLD }).beam([0.3, 9.9, 0], [0.3, 10.85, 0], 0.035, { c: GOLD });
  return k;
}

/** Temple gate of two sloping towers with flag poles. Front +z. */
export function pylon(): Kit {
  const C = '#d8b47c';
  const k = new Kit(C);
  for (const s of [1, -1]) {
    k.at({ x: s * 1.05 }, () => {
      k.box(1.5, 2.1, 0.75, { top: 0.8 }).box(1.3, 0.14, 0.68, { y: 2.1, c: '#2f7f86', ao: 0 }).box(1.4, 0.12, 0.74, { y: 2.24, c: '#e8cc94', ao: 0 });
      for (const t of [-0.4, 0.4]) {
        k.beam([t, 0, 0.45], [t, 3.0, 0.37], 0.06, { c: '#6b4a2c' });
        k.tris([[t, 3.0, 0.38], [t, 2.55, 0.4], [t + 0.45, 2.8, 0.38], [t, 3.0, 0.38], [t + 0.45, 2.8, 0.38], [t, 2.55, 0.4]], { c: s > 0 ? '#b33c28' : '#1f7f93', ao: 0 });
      }
      // painted figures
      k.box(0.28, 0.9, 0.02, { y: 0.45, z: 0.36, c: '#a6522f', rx: -5, ao: 0 }).ball(0.12, { y: 1.35, z: 0.33, c: '#2f7f86', n: 8 });
    });
  }
  k.box(0.6, 1.25, 0.6, { c: '#c49c68' }).box(0.34, 0.95, 0.06, { z: 0.3, c: '#2a1c12', ao: 0 }).box(0.8, 0.18, 0.7, { y: 1.25, c: '#e8cc94', ao: 0 });
  return k;
}

export function obelisk(h: number): Kit {
  const k = new Kit('#d6a878');
  k.box(h * 0.2, h * 0.07, h * 0.2, { c: '#b58a5c' });
  k.box(h * 0.12, h * 0.82, h * 0.12, { y: h * 0.07, top: 0.66, ao: 0.1 });
  k.spire(h * 0.056, h * 0.11, 4, { y: h * 0.89, ry: 45, c: GOLD, glow: 0.5 });
  return k;
}

/** Seated king on a throne, front +z. */
export function colossus(h: number): Kit {
  const k = new Kit('#c39462');
  k.at({ s: h / 2.4 }, () => {
    k.box(1.0, 0.25, 1.3, { c: '#a97e50' }).box(0.8, 0.85, 0.7, { y: 0.25, z: -0.25 }).box(0.8, 1.5, 0.2, { y: 0.25, z: -0.62 });
    for (const s of [1, -1]) {
      k.box(0.22, 0.8, 0.26, { x: s * 0.2, y: 0.25, z: 0.4 }).box(0.24, 0.24, 0.7, { x: s * 0.2, y: 0.95, z: 0.1 });
      k.tube([[s * 0.34, 1.82, -0.2], [s * 0.4, 1.35, -0.1], [s * 0.22, 1.18, 0.34]], 0.09, { n: 6 });
    }
    k.box(0.62, 0.9, 0.38, { y: 1.05, z: -0.22, top: 1.12 });
    k.ball(0.2, { y: 1.95, z: -0.2, squash: 1.15, n: 10, c: '#d0a06c' });
    k.extrude([[-0.42, 1.88], [0.42, 1.88], [0.26, 2.42], [0, 2.52], [-0.26, 2.42]], 0.22, { c: '#e0a830', z: -0.28 });
    for (const s of [1, -1]) k.box(0.13, 0.42, 0.08, { x: s * 0.22, y: 1.7, z: -0.04, c: '#2f6f9a', ao: 0 });
  });
  return k;
}

/** Hall of bud columns with a painted lintel. */
export function colonnade(w: number, d: number, nx: number, nz: number, h = 1.1): Kit {
  const k = new Kit('#e0c490');
  k.box(w + 0.4, 0.14, d + 0.4, { c: '#b79060' });
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = -w / 2 + (i * w) / (nx - 1);
      const z = -d / 2 + (j * d) / (nz - 1);
      if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
      k.lathe([[0.11, 0], [0.13, h * 0.2], [0.09, h * 0.82], [0.14, h * 0.92], [0.1, h]], { x, z, y: 0.14, n: 8, smooth: true });
    }
  for (const s of [1, -1]) {
    k.box(w + 0.28, 0.16, 0.28, { z: (s * d) / 2, y: 0.14 + h, ao: 0 }).box(w + 0.3, 0.07, 0.3, { z: (s * d) / 2, y: 0.3 + h, c: '#2f7f86', ao: 0 });
    k.box(0.28, 0.16, d, { x: (s * w) / 2, y: 0.14 + h, ao: 0 });
  }
  return k;
}

/** Sacred bull on a plinth, the golden disc between its horns. */
export function apis(): Kit {
  const B = '#2b2421';
  const k = new Kit(B);
  k.box(1.1, 0.5, 1.9, { c: '#cfa86c', top: 0.9 }).box(1.0, 0.08, 1.75, { y: 0.5, c: GOLD, ao: 0 });
  k.at({ y: 0.58 }, () => {
    for (const x of [-0.24, 0.24]) for (const z of [-0.5, 0.42]) k.box(0.17, 0.55, 0.19, { x, z });
    k.box(0.72, 0.62, 1.35, { y: 0.48, z: -0.04, top: 0.86 }).ball(0.34, { z: 0.35, y: 0.72, n: 10 });
    k.tube([[0, 1.0, 0.45], [0, 1.28, 0.78]], (t) => 0.26 - 0.06 * t, { n: 8 });
    k.box(0.34, 0.34, 0.48, { y: 1.12, z: 0.9, top: 0.8 }).box(0.22, 0.2, 0.2, { y: 1.08, z: 1.18, c: '#d9c7a4' });
    for (const s of [1, -1]) k.tube([[s * 0.12, 1.42, 0.82], [s * 0.36, 1.58, 0.82], [s * 0.3, 1.86, 0.82]], (t) => 0.06 - 0.045 * t, { n: 5, c: GOLD });
    k.cyl(0.21, 0.21, 0.06, { y: 1.72, z: 0.79, rx: 90, c: '#f2b83a', n: 14, glow: 0.8 });
    k.box(0.76, 0.05, 0.5, { y: 1.09, c: '#b33c28', ao: 0 });
  });
  return k;
}

/** Standing god with the head of a crocodile. Front +z. */
export function sobek(): Kit {
  const G = '#4f6f4a';
  const k = new Kit('#d9a93f');
  k.box(1.2, 0.5, 1.2, { c: '#cfa86c', top: 0.86 });
  k.at({ y: 0.5 }, () => {
    for (const s of [1, -1]) k.box(0.2, 1.1, 0.24, { x: s * 0.16, c: G });
    k.box(0.56, 0.5, 0.34, { y: 0.9, c: '#e8dcc0', top: 0.8 }).box(0.46, 0.75, 0.32, { y: 1.35, c: G, top: 1.35 });
    k.box(0.66, 0.12, 0.38, { y: 2.0, c: GOLD, ao: 0 });
    k.ball(0.25, { y: 2.08, n: 10, c: G }).box(0.28, 0.16, 0.72, { y: 2.24, z: 0.42, c: G, top: 0.8 }).box(0.24, 0.07, 0.62, { y: 2.14, z: 0.4, c: '#9aa66a' });
    for (const s of [1, -1]) k.ball(0.055, { x: s * 0.14, y: 2.45, z: 0.14, c: '#ffd060', glow: 1, n: 6 }).spire(0.07, 0.55, 5, { x: s * 0.12, y: 2.5, z: -0.06, c: GOLD });
    k.cyl(0.2, 0.2, 0.06, { y: 2.66, z: -0.06, rx: 90, c: '#e0602a', n: 14, glow: 0.5 });
    k.beam([0.52, 0, 0.18], [0.52, 2.5, 0.18], 0.06, { c: GOLD }).tube([[0.34, 1.85, 0], [0.5, 1.5, 0.14], [0.52, 1.6, 0.2]], 0.07, { c: G });
  });
  return k;
}

/** Nile boat with a tall triangular sail. Front +z, about two units long. */
export function felucca(sail = '#f1e6cc'): Kit {
  const k = new Kit('#7a4f30');
  k.tube([[0, 0.2, -1.0], [0, 0.07, -0.55], [0, 0.05, 0], [0, 0.07, 0.55], [0, 0.26, 1.05]], (t) => 0.035 + 0.22 * Math.sin(t * Math.PI), { n: 8 });
  k.box(0.34, 0.06, 1.1, { y: 0.2, c: '#b88a58', ao: 0 }).box(0.3, 0.14, 0.36, { y: 0.24, z: -0.45, c: '#2f7f86' });
  k.cyl(0.025, 0.035, 1.15, { y: 0.2, z: 0.15, c: '#4a3322', n: 5 });
  k.beam([0, 0.55, 0.85], [0, 2.15, -0.35], 0.04, { c: '#4a3322' });
  const a = [0, 0.55, 0.85] as const;
  const b = [0, 2.15, -0.35] as const;
  const c = [0.3, 0.55, -0.7] as const;
  k.tris([a, b, c, a, c, b], { c: sail, ao: 0.06 });
  return k;
}

export function crocodile(): Kit {
  const k = new Kit('#4a5c34');
  k.tube([[0, 0.08, -0.9], [0.08, 0.09, -0.55], [0, 0.13, -0.15], [0, 0.13, 0.25], [0, 0.1, 0.45]], (t) => [0.01, 0.07, 0.17, 0.16, 0.09][Math.round(t * 4)]!, { n: 7 });
  k.box(0.17, 0.1, 0.42, { y: 0.05, z: 0.65, top: 0.7 });
  for (const s of [1, -1]) {
    k.ball(0.04, { x: s * 0.07, y: 0.14, z: 0.5, c: '#c9a83a', n: 6 });
    for (const z of [-0.3, 0.22]) k.box(0.16, 0.05, 0.09, { x: s * 0.2, y: 0.02, z, ry: s * 25 });
  }
  for (let i = 0; i < 7; i++) k.spire(0.035, 0.08, 4, { y: 0.24, z: -0.45 + i * 0.12, c: '#35442a' });
  return k;
}

export function hippo(): Kit {
  const k = new Kit('#7a6468');
  k.ball(0.34, { z: -0.2, y: -0.15, squash: 0.85, n: 10 }).ball(0.22, { z: 0.22, y: 0.02, n: 10 }).box(0.3, 0.17, 0.3, { z: 0.46, y: 0.04, c: '#8d7274', top: 0.85 });
  for (const s of [1, -1]) k.ball(0.05, { x: s * 0.13, z: 0.16, y: 0.4, n: 6 }).ball(0.035, { x: s * 0.09, z: 0.3, y: 0.34, c: '#2a2020', n: 5 });
  return k;
}

/** Camel with rider and load. Front +z. */
export function camel(cloth: string): Kit {
  const k = new Kit('#b0814e');
  for (const x of [-0.11, 0.11]) for (const z of [-0.24, 0.24]) k.box(0.07, 0.46, 0.08, { x, z, c: '#8f663c' });
  k.box(0.34, 0.28, 0.72, { y: 0.42, top: 0.85 }).ball(0.18, { y: 0.56, z: -0.04, n: 8, squash: 1.1 });
  k.tube([[0, 0.6, 0.32], [0, 0.66, 0.5], [0, 0.95, 0.56]], 0.07, { n: 5 }).box(0.14, 0.13, 0.26, { y: 0.92, z: 0.64 });
  k.box(0.4, 0.1, 0.34, { y: 0.72, z: -0.04, c: cloth, ao: 0 });
  k.lathe([[0.11, 0], [0.07, 0.24], [0.001, 0.3]], { y: 0.82, c: '#efe6d2', n: 7 }).ball(0.06, { y: 1.06, c: '#6b4430', n: 6 });
  return k;
}

/** Bayek's eagle: a body and two wings that beat. Nose +z. */
export function eagle(air: AirUniforms, span = 3.4): { object: Group; tick: (t: number) => void } {
  const root = new Group();
  const mat = solidMaterial(air, { thin: 0.6 });
  const body = new Kit('#5a3a22');
  body.tube([[0, 0, -0.55], [0, 0.02, -0.2], [0, 0.03, 0.18], [0, 0.07, 0.36]], (t) => [0.03, 0.16, 0.15, 0.07][Math.round(t * 3)]!, { n: 8 });
  body.ball(0.11, { z: 0.44, y: -0.03, c: '#e8dcc0', n: 8 }).spire(0.045, 0.16, 5, { z: 0.54, y: 0.07, rx: 100, c: '#e0a020' });
  body.tris([[0, 0.02, -0.45], [-0.26, 0.02, -0.92], [0.26, 0.02, -0.92], [0, 0.02, -0.45], [0.26, 0.02, -0.92], [-0.26, 0.02, -0.92]], { c: '#3a261a', ao: 0 });
  root.add(new Mesh(body.build(), mat));
  const wings = [1, -1].map((s) => {
    const w = new Kit('#6b4428');
    const quad = (p: [number, number, number][], c: string) => w.tris([p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!, p[0]!, p[2]!, p[1]!, p[0]!, p[3]!, p[2]!], { c, ao: 0 });
    quad([[0, 0, 0.24], [s * 0.85, 0, 0.3], [s * 0.85, 0, -0.18], [0, 0, -0.24]], '#6b4428');
    quad([[s * 0.85, 0, 0.3], [s * 1.55, 0.02, 0.06], [s * 1.5, 0.02, -0.14], [s * 0.85, 0, -0.18]], '#4a2e1c');
    for (let i = 0; i < 4; i++) w.tris([[s * 1.48, 0.02, 0.07 - i * 0.07], [s * (1.9 - i * 0.08), 0.06, -0.02 - i * 0.14], [s * 1.46, 0.02, 0.0 - i * 0.07], [s * 1.48, 0.02, 0.07 - i * 0.07], [s * 1.46, 0.02, 0.0 - i * 0.07], [s * (1.9 - i * 0.08), 0.06, -0.02 - i * 0.14]], { c: '#2e1d12', ao: 0 });
    quad([[s * 0.1, -0.015, 0.1], [s * 1.2, -0.01, 0.14], [s * 1.1, -0.01, -0.06], [s * 0.1, -0.015, -0.08]], '#c9a878');
    const m = new Mesh(w.build(), mat);
    root.add(m);
    return m;
  });
  root.scale.setScalar(span / 3.6);
  return {
    object: root,
    tick: (t) => {
      const glide = Math.max(0, Math.sin(t * 0.55));
      const a = 0.08 + Math.sin(t * 4.2) * 0.42 * glide;
      wings[0]!.rotation.z = a;
      wings[1]!.rotation.z = -a;
    },
  };
}
