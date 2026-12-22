import { Noise, clamp, lerp, smooth } from './noise.ts';

/** What a paint function knows about the cell it colours. */
export interface Px {
  x: number;
  z: number;
  /** height */
  h: number;
  /** rise per unit: 0 flat, 1 = 45 degrees */
  slope: number;
  /** > 0 on ridges, < 0 in hollows */
  curve: number;
  /** units to the nearest sea, lake or river */
  shore: number;
  /** 0..1, where water would collect */
  flow: number;
  /** units to the cut outline */
  edge: number;
  /** inland water coverage */
  wet: number;
  gx: number;
  gz: number;
  i: number;
}

export interface Surface {
  r: number;
  g: number;
  b: number;
  /** extra height for the normal map */
  bump: number;
  /** emissive */
  glow: number;
}

export interface MaterialOptions {
  /** two to four hex colours, dark to light */
  colors?: string[];
  /** size of the pattern, 1 = default */
  scale?: number;
  /** strength of the surface relief, 1 = default */
  relief?: number;
  /** emissive strength 0..1 for lava, crystal, alien */
  glow?: number;
}

type Paint = (p: Px, s: Surface) => void;
type RGB = [number, number, number];

const rgb = (c: string): RGB => {
  const v = parseInt(c.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};

/** Colour ramp through all given colours, t 0..1. Writes into s. */
function ramp(cs: RGB[]) {
  const n = cs.length - 1;
  return (t: number, s: Surface) => {
    const v = clamp(t) * n;
    const i = Math.min(n - 1, v | 0);
    const f = v - i;
    const a = cs[i]!;
    const b = cs[Math.min(n, i + 1)]!;
    s.r = a[0] + (b[0] - a[0]) * f;
    s.g = a[1] + (b[1] - a[1]) * f;
    s.b = a[2] + (b[2] - a[2]) * f;
  };
}

const shade = (s: Surface, k: number) => {
  s.r = clamp(s.r * k);
  s.g = clamp(s.g * k);
  s.b = clamp(s.b * k);
};

const mixTo = (s: Surface, c: RGB, t: number) => {
  s.r = lerp(s.r, c[0], t);
  s.g = lerp(s.g, c[1], t);
  s.b = lerp(s.b, c[2], t);
};

/** Brush strokes running down the slope, about -1..1. */
function stroke(nz: Noise, p: Px, len: number, wid: number): number {
  const l = Math.hypot(p.gx, p.gz);
  let dx = 0.86;
  let dz = 0.5;
  if (l > 1e-5) {
    dx = p.gx / l;
    dz = p.gz / l;
  }
  // quantised direction keeps strokes coherent instead of smearing into noise
  const a = Math.round((Math.atan2(dz, dx) / Math.PI) * 5) * (Math.PI / 5);
  dx = Math.cos(a);
  dz = Math.sin(a);
  return nz.n((p.x * dx + p.z * dz) / len + a * 9, (-p.x * dz + p.z * dx) / wid + a * 5);
}

type Maker = (nz: Noise, o: MaterialOptions) => Paint;
const pick = (o: MaterialOptions, d: string[]) => ramp((o.colors ?? d).map(rgb));

export const MATERIALS = {
  /** Meadow, steppe, tundra: choose the colours. */
  grass: (nz, o) => {
    const c = pick(o, ['#39451f', '#5d6a2c', '#87883f', '#a99c58']);
    const k = o.scale ?? 1;
    return (p, s) => {
      const big = nz.fbm(p.x / (17 * k), p.z / (17 * k), 4) * 0.5 + 0.5;
      const mid = nz.fbm(p.x / (3.1 * k) + 40, p.z / (3.1 * k), 4);
      const st = stroke(nz, p, 1.5 * k, 0.24 * k);
      c(0.12 + big * 0.62 + mid * 0.24 + st * 0.13 + clamp(p.curve * 0.5, -0.18, 0.22) - p.flow * 0.12, s);
      shade(s, 1 + nz.n(p.x * 7.1, p.z * 7.1) * 0.06);
      s.bump = (mid * 0.05 + st * 0.03) * (o.relief ?? 1);
    };
  },
  /** Seen-from-above tree canopy. Combine with `plant` to get real trees on top. */
  forest: (nz, o) => {
    const c = pick(o, ['#141f12', '#25371b', '#3d5226', '#5d6d35']);
    const k = 1.75 / (o.scale ?? 1);
    return (p, s) => {
      const q = nz.cells(p.x * k + nz.n(p.x * 1.1, p.z * 1.1) * 0.35, p.z * k, 0.95);
      const f1 = q.f1;
      const id = q.id;
      const lit = clamp(0.5 - (q.dx + q.dy) * 0.62);
      const big = nz.fbm(p.x / 9 + 3, p.z / 9, 4) * 0.5 + 0.5;
      c(0.05 + big * 0.42 + (id - 0.5) * 0.34 + lit * 0.4 - f1 * 0.34, s);
      s.bump = Math.max(0, 0.55 - f1) * 0.42 * (o.relief ?? 1);
    };
  },
  /** Cliffs, scree, bare mountains. */
  rock: (nz, o) => {
    const c = pick(o, ['#2e2b28', '#54504a', '#7d766b', '#a59b8b']);
    const k = o.scale ?? 1;
    return (p, s) => {
      const strata = Math.sin((p.h + nz.fbm(p.x / 9, p.z / 9, 3) * 1.4) * (7.5 / k)) * 0.5 + 0.5;
      const crack = nz.ridge(p.x / (1.9 * k) + 7, p.z / (1.9 * k), 4, 0.55);
      const st = stroke(nz, p, 0.95 * k, 0.2 * k);
      const big = nz.fbm(p.x / (6 * k) + 20, p.z / (6 * k), 4);
      c(0.42 + big * 0.26 + (strata - 0.5) * 0.2 * clamp(p.slope) + st * 0.2 + clamp(p.curve * 0.55, -0.3, 0.3) - (crack > 0.7 ? (crack - 0.7) * 0.7 : 0), s);
      s.bump = (st * 0.09 + (strata - 0.5) * 0.07 - crack * 0.07) * (o.relief ?? 1);
    };
  },
  snow: (nz, o) => {
    const c = pick(o, ['#8fa3bd', '#c3cfdd', '#e6ecf0', '#fbfbf7']);
    return (p, s) => {
      const v = nz.fbm(p.x / 4, p.z / 4, 4);
      const st = stroke(nz, p, 2.2, 0.35);
      c(0.72 + v * 0.16 + st * 0.08 + clamp(p.curve * 0.6, -0.42, 0.28), s);
      s.bump = st * 0.02 * (o.relief ?? 1);
    };
  },
  ice: (nz, o) => {
    const c = pick(o, ['#3d6a86', '#7fb0c6', '#bcdbe3', '#edf6f5']);
    const k = o.scale ?? 1;
    return (p, s) => {
      const q = nz.cells(p.x / (2.6 * k) + nz.fbm(p.x, p.z, 2) * 0.3, p.z / (2.6 * k));
      const e = q.f2 - q.f1;
      const crack = smooth(0.09, 0.0, e);
      c(0.58 + (q.id - 0.5) * 0.3 + nz.fbm(p.x / 5, p.z / 5, 4) * 0.3 - crack * 0.5, s);
      s.bump = ((q.id - 0.5) * 0.12 - crack * 0.18) * (o.relief ?? 1);
    };
  },
  /** Beach and desert floor with fine ripples. */
  sand: (nz, o) => {
    const c = pick(o, ['#8a6a3f', '#b8935a', '#d8b67c', '#ecd6a3']);
    const k = o.scale ?? 1;
    return (p, s) => {
      const w = nz.fbm(p.x / 5, p.z / 5, 3) * 3;
      const rip = Math.sin((p.x * 0.8 + p.z * 0.6 + w) * (8.5 / k)) * nz.fbm(p.x / 8 + 9, p.z / 8, 2);
      const big = nz.fbm(p.x / 13, p.z / 13, 4);
      c(0.56 + big * 0.3 + rip * 0.13 + clamp(p.curve * 0.5, -0.25, 0.25) + nz.n(p.x * 6, p.z * 6) * 0.05, s);
      s.bump = rip * 0.035 * (o.relief ?? 1);
    };
  },
  dirt: (nz, o) => {
    const c = pick(o, ['#33271c', '#54412d', '#7a6143', '#9d835c']);
    const k = o.scale ?? 1;
    return (p, s) => {
      const v = nz.fbm(p.x / (4 * k), p.z / (4 * k), 5);
      const peb = nz.cells(p.x * 3.4, p.z * 3.4);
      c(0.45 + v * 0.5 + (peb.id - 0.5) * 0.18 - peb.f1 * 0.1, s);
      s.bump = (v * 0.06 + Math.max(0, 0.4 - peb.f1) * 0.06) * (o.relief ?? 1);
    };
  },
  /** Farmland patchwork with furrows and hedges. */
  fields: (nz, o) => {
    const c = pick(o, ['#5b6a2d', '#8c8a3c', '#b79c4d', '#cbb873']);
    const hedge = rgb('#2f3b1c');
    const k = 3.4 * (o.scale ?? 1);
    return (p, s) => {
      const a = Math.round(nz.n(p.x / 26, p.z / 26) * 3) * 0.4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const u = (p.x * ca + p.z * sa) / k + nz.n(p.x / 6, p.z / 6) * 0.12;
      const v = (-p.x * sa + p.z * ca) / (k * 0.62) + nz.n(p.x / 6 + 9, p.z / 6) * 0.12;
      const row = Math.floor(v);
      const col = Math.floor(u + (row % 2) * 0.5);
      const id = Math.abs(Math.sin(col * 127.1 + row * 311.7 + a * 7) * 43758.5453) % 1;
      const fu = u + (row % 2) * 0.5 - col;
      const fv = v - row;
      const e = Math.min(fu, 1 - fu, (fv * 0.62) / 1, (1 - fv) * 0.62);
      const dir = id > 0.5 ? fu * k : fv * k * 0.62;
      const fur = Math.sin(dir * 15) * 0.5;
      c(id + fur * 0.09 + nz.fbm(p.x / 3, p.z / 3, 3) * 0.12, s);
      const hd = smooth(0.055, 0.02, e + nz.n(p.x * 4, p.z * 4) * 0.012);
      mixTo(s, hedge, hd * 0.8);
      s.bump = (fur * 0.02 + hd * 0.12) * (o.relief ?? 1);
    };
  },
  /** Ground under a town: roofs and alleys, seen from far above. */
  city: (nz, o) => {
    const c = pick(o, ['#3c342c', '#6d5d4b', '#94805f', '#b9a27a']);
    const k = 1.15 / (o.scale ?? 1);
    return (p, s) => {
      const a = Math.round(nz.n(p.x / 15, p.z / 15) * 4) * 0.35;
      const u = (p.x * Math.cos(a) + p.z * Math.sin(a)) * k * 1.6;
      const v = (-p.x * Math.sin(a) + p.z * Math.cos(a)) * k * 2.1;
      const cu = Math.floor(u);
      const cv = Math.floor(v);
      const id = Math.abs(Math.sin(cu * 91.7 + cv * 57.3 + a) * 9631.7) % 1;
      const e = Math.min(u - cu, 1 - u + cu, v - cv, 1 - v + cv);
      const st = smooth(0.06, 0.16, e);
      c((0.22 + id * 0.7) * st + 0.05, s);
      s.bump = st * (0.1 + id * 0.16) * (o.relief ?? 1);
    };
  },
  /** Cobbles and slabs. */
  paving: (nz, o) => {
    const c = pick(o, ['#4f4a43', '#77705f', '#9c937d', '#bdb499']);
    const k = 1.7 / (o.scale ?? 1);
    return (p, s) => {
      const q = nz.cells(p.x * k, p.z * k, 0.55);
      const e = smooth(0.0, 0.12, q.f2 - q.f1);
      c(0.2 + (0.25 + q.id * 0.45) * e + nz.fbm(p.x / 6, p.z / 6, 3) * 0.2, s);
      s.bump = e * 0.05 * (o.relief ?? 1);
    };
  },
  swamp: (nz, o) => {
    const c = pick(o, ['#141a12', '#2c3420', '#4b5230', '#6d6b40']);
    return (p, s) => {
      const v = nz.fbm(p.x / 3.4, p.z / 3.4, 5);
      const pool = smooth(0.1, -0.16, v);
      c(0.5 + nz.fbm(p.x / 11, p.z / 11, 3) * 0.3 + nz.n(p.x * 3, p.z * 3) * 0.14 - pool * 0.5, s);
      s.bump = (nz.n(p.x * 3, p.z * 3) * 0.05 + v * 0.08) * (o.relief ?? 1);
    };
  },
  /** Meadow with drifts of blossom: first colours are grass, the last one is the flower. */
  flowers: (nz, o) => {
    const cs = o.colors ?? ['#41502a', '#6c7a36', '#d9b4c9'];
    const base = ramp(cs.slice(0, -1).map(rgb));
    const bl = rgb(cs[cs.length - 1]!);
    return (p, s) => {
      base(0.5 + nz.fbm(p.x / 7, p.z / 7, 4) * 0.6 + stroke(nz, p, 1.4, 0.25) * 0.15, s);
      const drift = nz.fbm(p.x / 5 + 70, p.z / 5, 3) * 0.5 + 0.5;
      const q = nz.cells(p.x * 4.2, p.z * 4.2);
      const f = smooth(0.42, 0.18, q.f1) * smooth(0.36, 0.62, drift + (q.id - 0.5) * 0.4);
      mixTo(s, bl, f * 0.92);
      shade(s, 1 + (q.id - 0.5) * 0.16);
      s.bump = f * 0.06 * (o.relief ?? 1);
    };
  },
  /** Glowing cracks in black crust. */
  lava: (nz, o) => {
    const c = pick(o, ['#120c0a', '#2a1a14', '#4a2c1e']);
    const hot = rgb('#ff6a1a');
    const white = rgb('#ffd27a');
    const k = o.scale ?? 1;
    return (p, s) => {
      const q = nz.cells(p.x / (1.9 * k) + nz.fbm(p.x / 2, p.z / 2, 3) * 0.6, p.z / (1.9 * k) + nz.fbm(p.x / 2 + 9, p.z / 2, 3) * 0.6);
      const e = q.f2 - q.f1;
      c(0.4 + nz.fbm(p.x / 2, p.z / 2, 4) * 0.6, s);
      const g = smooth(0.2, 0.0, e);
      mixTo(s, hot, g);
      mixTo(s, white, smooth(0.06, 0, e) * 0.7);
      s.glow = g * (o.glow ?? 1);
      s.bump = (smooth(0.0, 0.3, e) * 0.16) * (o.relief ?? 1);
    };
  },
  ash: (nz, o) => {
    const c = pick(o, ['#23211f', '#403c38', '#625c54', '#857d72']);
    return (p, s) => {
      const v = nz.fbm(p.x / 6, p.z / 6, 5);
      const st = stroke(nz, p, 1.8, 0.3);
      c(0.45 + v * 0.45 + st * 0.12 + clamp(p.curve * 0.4, -0.2, 0.2), s);
      s.bump = (st * 0.04 + v * 0.03) * (o.relief ?? 1);
    };
  },
  /** Speckled otherworldly growth. Last colour = bright specks, `glow` lets them shine. */
  alien: (nz, o) => {
    const cs = o.colors ?? ['#1d2b3a', '#2f5563', '#4d8a80', '#e08a5a'];
    const base = ramp(cs.slice(0, -1).map(rgb));
    const sp = rgb(cs[cs.length - 1]!);
    const k = o.scale ?? 1;
    return (p, s) => {
      const v = nz.fbm(p.x / (6 * k), p.z / (6 * k), 5);
      const vein = nz.ridge(p.x / (4 * k) + 30, p.z / (4 * k), 4, 0.5);
      base(0.5 + v * 0.7 + (vein - 0.5) * 0.4, s);
      const q = nz.cells((p.x * 2.6) / k, (p.z * 2.6) / k);
      const f = smooth(0.34, 0.12, q.f1) * smooth(0.45, 0.75, nz.fbm(p.x / (4 * k) + 50, p.z / (4 * k), 3) * 0.5 + 0.5 + (q.id - 0.5) * 0.3);
      mixTo(s, sp, f);
      s.glow = f * (o.glow ?? 0);
      s.bump = (vein * 0.1 + f * 0.08) * (o.relief ?? 1);
    };
  },
  /** Facetted gems. */
  crystal: (nz, o) => {
    const c = pick(o, ['#27305e', '#4d6bc0', '#8fc1ee', '#e4f5ff']);
    const k = 1.5 / (o.scale ?? 1);
    return (p, s) => {
      const q = nz.cells(p.x * k, p.z * k);
      const f = (q.dx * 0.7 + q.dy * 0.4) * (q.id > 0.5 ? 1 : -1);
      c(0.35 + q.id * 0.4 + f * 0.6, s);
      s.glow = clamp(q.id - 0.35) * (o.glow ?? 0);
      s.bump = (f * 0.22 + (0.6 - q.f1) * 0.15) * (o.relief ?? 1);
    };
  },
  /** Plating, landing pads, factory floor. */
  metal: (nz, o) => {
    const c = pick(o, ['#23282c', '#3e464b', '#626b6e', '#8c9492']);
    const k = 1.1 / (o.scale ?? 1);
    return (p, s) => {
      const u = p.x * k;
      const v = p.z * k;
      const r = Math.floor(v);
      const cu = Math.floor(u * 0.5 + (r & 1) * 0.5);
      const id = Math.abs(Math.sin(cu * 31.7 + r * 77.3) * 4375.85) % 1;
      const fu = u * 0.5 + (r & 1) * 0.5 - cu;
      const fv = v - r;
      const e = smooth(0.0, 0.05, Math.min(fu, 1 - fu, fv * 0.5, (1 - fv) * 0.5));
      c((0.35 + id * 0.3) * e + nz.fbm(p.x / 2, p.z / 2, 4) * 0.2, s);
      s.bump = e * 0.05 * (o.relief ?? 1);
    };
  },
  /** One calm tone with grain. */
  flat: (nz, o) => {
    const c = pick(o, ['#777777', '#999999']);
    return (p, s) => {
      c(0.5 + nz.fbm(p.x / 5, p.z / 5, 4) * 0.7, s);
      s.bump = nz.fbm(p.x, p.z, 3) * 0.03 * (o.relief ?? 1);
    };
  },
} satisfies Record<string, Maker>;

export type MaterialName = keyof typeof MATERIALS;
