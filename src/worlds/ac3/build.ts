/** Eigene Bausteine für Neuengland: Langhäuser, Riesenkiefern, Ziegelhäuser, Tiere, Soldaten. */
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

type P3 = [number, number, number];

export const WIN = '#ffb04a';
export const SNOW = '#dfe6ee';
const WOOD = '#4e3422';
const BRICK = '#9e3b26';
const TRIM = '#e6ddc8';
const SLATE = '#3c4048';

/** Langhaus: Rindenwände, gewölbtes Dach, Rippen aus Stangen. Längs entlang x, Front nach +z. */
export function longhouse(k: Kit, L: number, W: number, near: boolean, seed: number, snow = true): void {
  const r = mulberry(seed * 91 + 3);
  const h0 = W * 0.42;
  const rh = W * 0.5;
  const bark = ['#7a5536', '#6b482d', '#8a6440', '#5f4029'];
  const seg = near ? Math.max(6, Math.round(L / 0.6)) : 3;
  const arch = (w: number, h: number, y: number, n: number): [number, number][] => {
    const p: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI;
      p.push([Math.cos(a) * w, y + Math.sin(a) * h]);
    }
    return p;
  };
  for (let i = 0; i < seg; i++) {
    const x = -L / 2 + ((i + 0.5) * L) / seg;
    const f = 1 + (i % 2) * 0.035 + r() * 0.02;
    k.box(L / seg + 0.01, h0, W * f, { c: bark[Math.floor(r() * 4)]!, x, ao: 0.4 });
    k.at({ x, ry: 90 }, () => k.extrude(arch((W / 2) * f * 1.06, rh * f, h0, near ? 9 : 5), L / seg + 0.01, { c: bark[Math.floor(r() * 4)]!, ao: 0 }));
  }
  if (snow) {
    // Schnee liegt als Kappe auf dem First
    const cap: [number, number][] = [];
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * (0.28 + (0.44 * i) / 6);
      cap.push([Math.cos(a) * W * 0.55, h0 + Math.sin(a) * rh * 1.09]);
    }
    for (let i = 6; i >= 0; i--) {
      const a = Math.PI * (0.28 + (0.44 * i) / 6);
      cap.push([Math.cos(a) * W * 0.5, h0 + Math.sin(a) * rh * 0.98]);
    }
    k.at({ ry: 90 }, () => k.extrude(cap, L * 0.96, { c: SNOW, ao: 0 }));
  }
  // Rippen
  const ribs = near ? Math.round(L / 1.1) : 2;
  for (let i = 0; i <= ribs; i++) {
    const x = -L / 2 + (i * L) / ribs;
    const p: P3[] = [[x, 0, W * 0.56]];
    for (const [z, y] of arch(W * 0.56, rh * 1.13, h0, 8)) p.push([x, y, z]);
    p.push([x, 0, -W * 0.56]);
    k.tube(p, W * 0.022, { c: '#b08a5c', n: 4 });
  }
  // Türen mit Fellvorhang an beiden Giebeln, dazu eine zur Kamera
  for (const s of [1, -1]) {
    k.box(0.06, h0 * 1.35, W * 0.3, { c: WIN, x: s * (L / 2 + 0.02), glow: 1.4, ao: 0 });
    k.box(0.08, h0 * 0.3, W * 0.36, { c: '#7c2a1c', x: s * (L / 2 + 0.03), y: h0 * 1.3, ao: 0 });
  }
  k.box(W * 0.3, h0 * 1.12, 0.08, { c: WIN, x: L * 0.12, z: W * 0.54, glow: 1.3, ao: 0 });
  k.roof(W * 0.46, W * 0.16, 0.3, { c: WOOD, x: L * 0.12, y: h0 * 1.12, z: W * 0.56 });
  if (near) {
    // warmes Licht durch die Ritzen
    for (let i = 0; i < Math.round(L / 0.75); i++) {
      const x = -L / 2 + 0.4 + i * 0.75;
      if (Math.abs(x - L * 0.12) < W * 0.25) continue;
      k.box(0.15, 0.2, 0.05, { c: WIN, x, y: h0 * 0.5, z: W * 0.53, glow: 0.9, ao: 0 });
    }
    for (const x of [-L * 0.28, L * 0.02, L * 0.3]) {
      k.box(0.34, 0.14, 0.4, { c: '#2b1d14', x, y: h0 + rh * 1.02, ao: 0 });
      k.box(0.2, 0.05, 0.24, { c: WIN, x, y: h0 + rh * 1.02 + 0.13, glow: 1.6, ao: 0 });
    }
  }
}

/** Riesenkiefer, etwa 10 Einheiten hoch, mit Schnee auf den Ästen. */
export function giantPine(seed: number, near: boolean, snow = true): Kit {
  const k = new Kit();
  const r = mulberry(seed * 57 + 11);
  k.tube([[0, 0, 0], [0.04, 3, 0], [0, 7, 0.03], [0, 9.6, 0]], (t) => 0.36 * (1 - t * 0.85) + 0.02, { c: '#4b3427', n: near ? 8 : 5 });
  if (near) for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + r();
    k.tube([[0, 0.7, 0], [Math.sin(a) * 0.45, 0.18, Math.cos(a) * 0.45], [Math.sin(a) * 0.9, -0.08, Math.cos(a) * 0.9]], (t) => 0.2 * (1 - t * 0.8), { c: '#4b3427', n: 5 });
  }
  const tiers = near ? 9 : 3;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const y = 2.4 + t * 7;
    const R = 2.1 * (1 - t * 0.82) * (0.88 + r() * 0.26);
    const h = (7 / tiers) * 1.45;
    const n = near ? 9 : 6;
    const tri: P3[] = [];
    const cap: P3[] = [];
    const a0 = r() * 6.28;
    const pts: P3[] = [];
    for (let j = 0; j < n * 2; j++) {
      const a = a0 + (j / (n * 2)) * Math.PI * 2;
      const q = R * (j % 2 ? 0.6 : 1) * (0.85 + r() * 0.3);
      pts.push([Math.sin(a) * q, y - (j % 2 ? 0 : R * 0.16), Math.cos(a) * q]);
    }
    for (let j = 0; j < n * 2; j++) {
      const a = pts[j]!;
      const b = pts[(j + 1) % (n * 2)]!;
      tri.push(a, b, [0, y + h, 0]);
      tri.push(b, a, [0, y + h * 0.2, 0]);
      if (snow) {
        const lift = (p: P3): P3 => [p[0] * 0.74, y + h * 0.26 + 0.05 + (p[1] - y) * 0.6, p[2] * 0.74];
        cap.push(lift(a), lift(b), [0, y + h + 0.06, 0]);
      }
    }
    k.tris(tri, { c: i % 2 ? '#1d3b34' : '#24473c', ao: 0.45 });
    if (snow) k.tris(cap, { c: i > tiers * 0.6 ? '#e8eef4' : '#c5d3de', ao: 0.1 });
  }
  return k;
}

export interface HouseKit {
  kit: Kit;
  w: number;
}

/** Ziegel- und Holzhäuser der Kolonien. `snow` legt Schnee aufs Dach. */
export function colonialHouses(snow: boolean, near = true): HouseKit[] {
  const make = (w: number, d: number, floors: number, wall: string, roof: string, chim: number, seed: number, gambrel = false): HouseKit => {
    const r = mulberry(seed * 77);
    const k = new Kit(wall);
    const fh = 0.42;
    const H = floors * fh + 0.08;
    k.box(w, H + 0.05, d, { y: -0.05, ao: 0.34 });
    k.box(w + 0.05, 0.05, d + 0.05, { c: TRIM, y: H - 0.02, ao: 0 });
    const cols = Math.max(2, Math.round(w / 0.3));
    if (!near) k.box(w * 0.5, 0.14, d + 0.02, { c: WIN, y: 0.26, glow: 0.8, ao: 0 });
    else for (let f = 0; f < floors; f++)
      for (let i = 0; i < cols; i++)
        for (const s of [1, -1]) {
          const x = -w / 2 + ((i + 0.5) * w) / cols;
          const lit = r() < 0.26;
          k.box(0.16, 0.24, 0.015, { c: TRIM, x, y: f * fh + 0.12, z: (s * d) / 2, ao: 0 });
          k.box(0.11, 0.19, 0.022, { c: lit ? WIN : '#2a2c36', x, y: f * fh + 0.145, z: (s * d) / 2, glow: lit ? 1 : 0, ao: 0 });
        }
    const rh = d * (gambrel ? 0.62 : 0.52);
    if (gambrel) {
      k.at({ ry: 90 }, () => k.extrude([[-d / 2 - 0.05, H], [d / 2 + 0.05, H], [d * 0.33, H + rh * 0.65], [0, H + rh], [-d * 0.33, H + rh * 0.65]], w + 0.04, { c: roof, ao: 0 }));
    } else k.roof(w + 0.1, rh, d + 0.14, { c: roof, y: H });
    if (snow) k.roof(w + 0.12, rh * 0.46, d * 0.52, { c: SNOW, y: H + rh * 0.58 });
    for (let i = 0; i < chim; i++) {
      const x = (i ? -1 : 1) * (w / 2 - 0.09);
      k.box(0.14, rh + 0.22, 0.18, { c: '#7e3222', x, y: H, ao: 0 });
      k.box(0.17, 0.05, 0.21, { c: '#2e2624', x, y: H + rh + 0.2, ao: 0 });
    }
    return { kit: k, w };
  };
  return [
    make(0.9, 0.7, 2, BRICK, SLATE, 2, 1),
    make(0.72, 0.68, 3, '#8a3020', SLATE, 1, 2),
    make(1.15, 0.72, 2, '#a8432a', '#4a3e3a', 2, 3, true),
    make(0.8, 0.66, 2, '#b25336', '#453a35', 1, 4),
    make(0.74, 0.64, 2, '#c9b491', '#5a4436', 1, 5, true),
  ];
}

/** Kirche mit Ziegelschiff und weißem gestuftem Turm. Front +z. */
export function church(k: Kit, h: number, snow: boolean): void {
  k.box(1.3, 1.25, 2.1, { c: BRICK, z: -0.6 });
  k.at({ z: -0.6, ry: 90 }, () => k.roof(2.3, 0.75, 1.5, { c: snow ? '#c4ced8' : SLATE, y: 1.25 }));
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.box(0.03, 0.55, 0.2, { c: WIN, x: s * 0.66, y: 0.4, z: -1.35 + i * 0.48, glow: 0.8, ao: 0 });
  const a = h * 0.4;
  k.box(0.78, a, 0.78, { c: '#a9412a', z: 0.55 });
  k.box(0.18, 0.4, 0.03, { c: WIN, y: 0.1, z: 0.95, glow: 1, ao: 0 });
  k.cyl(0.16, 0.16, 0.04, { c: TRIM, y: a * 0.82, z: 0.95, rx: 90, n: 10, ao: 0 });
  k.box(0.9, 0.08, 0.9, { c: TRIM, y: a, z: 0.55, ao: 0 });
  k.cyl(0.32, 0.34, h * 0.14, { c: TRIM, y: a + 0.08, z: 0.55, n: 8, ao: 0.1 });
  k.ring(8, 0.34, (q, i) => i % 2 === 0 && q.box(0.11, h * 0.08, 0.02, { c: '#39343a', y: a + 0.2, z: 0, ao: 0 }));
  k.cyl(0.21, 0.25, h * 0.11, { c: '#f1e9d6', y: a + 0.08 + h * 0.14, z: 0.55, n: 8, ao: 0.1 });
  k.cone(0.27, h * 0.36, { c: '#e4dccb', y: a + 0.08 + h * 0.25, z: 0.55, n: 8, smooth: false });
  const top = a + 0.08 + h * 0.61;
  k.ball(0.07, { c: '#d7a640', y: top - 0.05, z: 0.55, glow: 0.5, n: 7 });
  k.box(0.22, 0.04, 0.02, { c: '#d7a640', y: top + 0.14, z: 0.55, glow: 0.5, ao: 0 });
}

/** Das alte Rathaus: Stufengiebel, Uhr, Kuppeltürmchen, Balkon. Front +z. */
export function stateHouse(k: Kit): void {
  k.box(2.4, 1.5, 1.5, { c: '#a63c27' });
  for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) for (const s of [1, -1]) {
    k.box(0.24, 0.42, 0.03, { c: TRIM, x: -0.95 + i * 0.38, y: 0.18 + f * 0.66, z: s * 0.76, ao: 0 });
    k.box(0.16, 0.34, 0.045, { c: WIN, x: -0.95 + i * 0.38, y: 0.22 + f * 0.66, z: s * 0.76, glow: 0.8, ao: 0 });
  }
  k.roof(2.5, 0.75, 1.6, { c: SLATE, y: 1.5 });
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) k.box(0.14, 0.26, 1.5 - i * 0.4, { c: '#a63c27', x: s * 1.2, y: 1.5 + i * 0.24, ao: 0 });
    for (let i = 0; i < 4; i++) k.box(0.2, 0.04, 1.54 - i * 0.4, { c: TRIM, x: s * 1.2, y: 1.74 + i * 0.24, ao: 0 });
    k.ball(0.11, { c: '#d7a640', x: s * 1.2, y: 2.5, n: 7, glow: 0.4 });
  }
  k.box(0.8, 0.07, 0.3, { c: TRIM, y: 0.82, z: 0.9, ao: 0 });
  k.cyl(0.36, 0.38, 0.55, { c: TRIM, y: 2.0, n: 8 });
  k.cyl(0.14, 0.14, 0.05, { c: '#2e2a30', y: 2.28, z: 0.37, rx: 90, n: 10, ao: 0 });
  k.cyl(0.24, 0.28, 0.4, { c: '#f1e9d6', y: 2.55, n: 8 });
  k.ball(0.26, { c: '#41635a', y: 2.95, n: 9, half: true });
  k.cyl(0.015, 0.02, 0.5, { c: '#d7a640', y: 3.2, n: 4 });
}

/** Rotrock oder Milizionär mit Muskete, etwa 0,6 hoch. */
export function soldier(coat: string, legs = '#d9d2c0'): Kit {
  const k = new Kit();
  for (const s of [1, -1]) k.box(0.06, 0.22, 0.07, { c: legs, x: s * 0.05, ao: 0.2 });
  k.box(0.2, 0.23, 0.13, { c: coat, y: 0.2, top: 0.85 });
  k.box(0.04, 0.23, 0.145, { c: TRIM, y: 0.2, rz: 34, ao: 0 });
  k.ball(0.062, { c: '#c79c7d', y: 0.42, n: 6 });
  k.cyl(0.03, 0.11, 0.07, { c: '#1d1a1c', y: 0.52, n: 3 });
  k.beam([0.12, 0.2, 0.06], [0.1, 0.72, 0.02], 0.028, { c: '#3a281c' });
  return k;
}

export function cannon(k: Kit): void {
  for (const s of [1, -1]) {
    k.cyl(0.16, 0.16, 0.05, { c: '#4a3524', x: s * 0.17, y: 0.16, rz: 90, n: 10, ao: 0 });
  }
  k.tube([[0, 0.2, -0.3], [0, 0.29, 0.42]], (t) => 0.09 - t * 0.035, { c: '#26262c', n: 7 });
  k.beam([0, 0.14, -0.05], [0, 0.04, -0.55], 0.09, { c: '#5a402b' });
}

/** Hirsch mit Geweih, Blick nach +z, etwa 1 Einheit hoch. */
export function deer(c = '#8a5a34'): Kit {
  const k = new Kit(c);
  for (const [x, z] of [[-0.11, 0.24], [0.11, 0.24], [-0.11, -0.24], [0.11, -0.24]] as const) k.beam([x, 0, z + 0.03], [x, 0.44, z], 0.07, { c: '#5e3b24' });
  k.tube([[0, 0.5, -0.36], [0, 0.52, -0.2], [0, 0.55, 0.14], [0, 0.56, 0.3]], (t) => 0.1 + Math.sin(t * Math.PI) * 0.09, { n: 8 });
  k.ball(0.11, { c: '#e6d8bd', y: 0.42, z: -0.33, n: 7 });
  k.tube([[0, 0.55, 0.24], [0, 0.82, 0.42]], (t) => 0.11 - t * 0.04, { n: 7 });
  k.tube([[0, 0.84, 0.4], [0, 0.8, 0.62]], (t) => 0.085 - t * 0.045, { n: 7 });
  for (const s of [1, -1]) {
    const p: P3 = [s * 0.05, 0.9, 0.4];
    const q: P3 = [s * 0.22, 1.12, 0.32];
    const e: P3 = [s * 0.34, 1.34, 0.42];
    k.tube([p, q, e], 0.022, { c: '#d8c8a4', n: 4 });
    k.beam(q, [s * 0.2, 1.33, 0.48], 0.032, { c: '#d8c8a4' });
    k.beam([s * 0.29, 1.24, 0.38], [s * 0.45, 1.34, 0.26], 0.03, { c: '#d8c8a4' });
  }
  return k;
}

export function bear(): Kit {
  const k = new Kit('#3d2618');
  for (const [x, z] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.3], [0.2, -0.3]] as const) k.cyl(0.11, 0.1, 0.36, { x, z, n: 7 });
  k.tube([[0, 0.45, -0.52], [0, 0.55, -0.3], [0, 0.56, 0.1], [0, 0.55, 0.36], [0, 0.55, 0.45]], (t) => 0.14 + Math.sin(t * Math.PI) * 0.2, { n: 9 });
  k.ball(0.19, { y: 0.46, z: 0.55, n: 9 });
  k.tube([[0, 0.62, 0.66], [0, 0.58, 0.84]], (t) => 0.1 - t * 0.045, { c: '#6b4a30', n: 7 });
  for (const s of [1, -1]) k.ball(0.065, { x: s * 0.13, y: 0.77, z: 0.56, n: 6 });
  return k;
}

/** Weißkopfseeadler mit ausgebreiteten Schwingen, Kopf nach +z. */
export function eagle(): Kit {
  const k = new Kit('#3a2a1e');
  k.tube([[0, 0, -0.45], [0, 0, 0], [0, 0.04, 0.35]], (t) => 0.06 + Math.sin(t * Math.PI) * 0.1, { n: 7 });
  k.ball(0.11, { c: '#f0ebe0', y: -0.05, z: 0.45, n: 8 });
  k.tube([[0, 0.05, 0.53], [0, 0.0, 0.67]], (t) => 0.045 * (1 - t), { c: '#e0a62e', n: 5 });
  for (const s of [1, -1]) {
    const wing: P3[] = [[0, 0.03, 0.2], [s * 0.8, 0.22, 0.12], [s * 1.5, 0.34, -0.14], [s * 1.35, 0.3, -0.34], [s * 0.7, 0.15, -0.28], [0, 0.02, -0.2]];
    for (let i = 1; i < wing.length - 1; i++) {
      const t: P3[] = [wing[0]!, wing[i]!, wing[i + 1]!];
      k.tris(t, { c: '#45321f', ao: 0 }).tris([t[0]!, t[2]!, t[1]!], { c: '#2c2016', ao: 0 });
    }
  }
  k.tris([[0, 0, -0.4], [0.24, 0, -0.75], [-0.24, 0, -0.75]], { c: '#f0ebe0', ao: 0 }).tris([[0, 0, -0.4], [-0.24, 0, -0.75], [0.24, 0, -0.75]], { c: '#f0ebe0', ao: 0 });
  return k;
}

/** Zelt aus heller Leinwand. */
export function tent(k: Kit, x: number, y: number, z: number, s: number, ry = 0): void {
  k.at({ x, y, z, s, ry }, () => {
    k.roof(0.9, 0.62, 0.8, { c: '#c9bb99' });
    k.box(0.02, 0.36, 0.22, { c: '#2b231c', x: 0.45, ao: 0 });
  });
}

/** Blockhaus mit Schnee oder Schindeln. */
export function cabin(k: Kit, w: number, d: number, snow: boolean): void {
  for (let i = 0; i < 4; i++) k.box(w + (i % 2) * 0.1, 0.17, d + ((i + 1) % 2) * 0.1, { c: i % 2 ? '#6b4a30' : '#5a3d27', y: i * 0.17, ao: 0.15 });
  k.roof(w + 0.24, d * 0.52, d + 0.3, { c: '#4b3a30', y: 0.68 });
  if (snow) k.roof(w + 0.26, d * 0.26, d * 0.62, { c: SNOW, y: 0.68 + d * 0.29 });
  k.box(0.22, 0.36, 0.05, { c: WIN, x: -w * 0.18, z: d / 2 + 0.05, glow: 1.2, ao: 0 });
  k.box(0.18, 0.18, 0.05, { c: WIN, x: w * 0.24, y: 0.24, z: d / 2 + 0.05, glow: 0.9, ao: 0 });
  k.box(0.18, d * 0.7, 0.2, { c: '#6d645c', x: w * 0.4, y: 0.68, ao: 0 });
}

/** Zaun aus angespitzten Stämmen entlang eines Weges. */
export function palisade(k: Kit, path: readonly (readonly [number, number])[], o: { h: number; step: number; ground: (x: number, z: number) => number; seed?: number }): void {
  const r = mulberry((o.seed ?? 1) * 33);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / o.step));
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      const h = o.h * (0.85 + r() * 0.3);
      const y = o.ground(x, z) - 0.15;
      const c = r() < 0.5 ? '#6a4a2f' : '#57391f';
      k.cyl(o.step * 0.5, o.step * 0.55, h, { c, x, y, z, n: 5, open: true });
      k.cone(o.step * 0.5, o.step * 1.3, { c: '#8d6c45', x, y: y + h, z, n: 5 });
    }
  }
}
