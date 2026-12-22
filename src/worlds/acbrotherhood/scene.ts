import { bridge, boat } from '../../engine/models';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { archBay, BRICK, bush, colosseum, DARK, horse, romanHouses, sheep, stonePine, TERRA, TRAV2, WIN } from './build';

type K = ReturnType<WorldCtx['kit']>;
type P2 = [number, number];

const COL = { x: 14, z: 9 };
const WALL: P2[] = [[-42, -21], [-30, -27], [-22, -31], [-9, -38], [8, -37], [23, -33], [35, -24], [40, -8], [37, 9], [39, 22], [29, 34], [13, 41], [-4, 39], [-17, 38], [-31, 30], [-35, 16], [-33, 7], [-42, 0], [-45, -12], [-42, -21]];

/** Stellt ein Bauteil auf den Boden. */
const on = (c: WorldCtx, k: K, x: number, z: number, ry: number, fn: () => void, s = 1, y = 0) => k.at({ x, y: c.h(x, z) + y, z, ry, s }, fn);

// =================================================================== Kolosseum
function amphitheatre(c: WorldCtx): void {
  const k = c.kit();
  const y = c.h(COL.x, COL.z);
  k.at({ x: COL.x, y, z: COL.z, ry: -8 }, () => colosseum(k, c.near));
  c.mesh(k, {}, { glow: 1.7, flicker: 0.2 });
  if (!c.near) return;
  for (const [dx, dz] of [[-4.4, 0.2], [4.4, 0.2], [0, -3.3]] as const) c.fire({ x: COL.x + dx, z: COL.z + dz, y: 1.0, size: 0.3 });
  // Feuerschalen vor den Bögen
  for (const [dx, dz] of [[-9.5, 7.6], [-3.5, 11], [4.5, 10.8], [10.6, 6.8], [-12.6, -0.5]] as const) c.fire({ x: COL.x + dx, z: COL.z + dz, y: 0.35, size: 0.34 });
}

// =================================================================== Säulen, Forum, Trajan
function column(k: K, x: number, z: number, h: number, o: { y?: number; broken?: boolean; r?: number } = {}): void {
  const r = o.r ?? 0.17;
  const y = o.y ?? 0;
  k.box(r * 2.7, 0.14, r * 2.7, { c: TRAV2, x, y, z, ao: 0 });
  k.cyl(r * 0.82, r, h, { c: '#e6d8b8', x, y: y + 0.14, z, n: 8, smooth: false, ao: 0.2 });
  if (!o.broken) k.box(r * 2.6, 0.17, r * 2.6, { c: '#f0e2c0', x, y: y + h + 0.14, z, ao: 0 });
}

function triumph(k: K, s: number): void {
  k.at({ s }, () => {
    k.box(3.1, 0.18, 1.2, { c: TRAV2 });
    k.at({ y: 0.18 }, () => archBay(k, 1.5, 2.1, 0.9, { pier: 0.22, c: '#e2d0a8', seg: 8 }));
    for (const e of [-1, 1]) {
      k.at({ x: e * 1.08, y: 0.18 }, () => archBay(k, 0.66, 2.1, 0.9, { pier: 0.14, c: '#e2d0a8', spring: 0.85 }));
      for (const x of [e * 0.72, e * 1.44]) for (const zz of [-0.5, 0.5]) column(k, x, zz, 1.7, { y: 0.18, r: 0.09 });
    }
    k.box(3.06, 0.2, 1.06, { c: '#f0e2c0', y: 2.28, ao: 0 });
    k.box(2.8, 0.75, 0.9, { c: '#dcc89e', y: 2.48 });
    k.box(1.3, 0.42, 0.96, { c: '#8d7a5c', y: 2.64, ao: 0 });
    k.box(2.96, 0.12, 1.02, { c: '#f0e2c0', y: 3.23, ao: 0 });
  });
}

function forum(c: WorldCtx): void {
  const k = c.kit();
  // auf der Übersichtskarte reichen Basilika, Bogen und Säule
  const near = c.near;
  // Tempelreste: Säulenreihen mit Gebälk
  const row = (x: number, z: number, ry: number, n: number, h: number, beam: boolean, podium = true) =>
    on(c, k, x, z, ry, () => {
      const len = (n - 1) * 0.62;
      if (podium) k.box(len + 0.8, 0.5, 1.3, { c: TRAV2, y: -0.1 });
      for (let i = 0; i < n; i++) column(k, -len / 2 + i * 0.62, 0.3, beam ? h : h * (0.45 + ((i * 37) % 10) / 14), { y: podium ? 0.4 : 0, broken: !beam });
      if (beam) k.box(len + 0.55, 0.3, 0.5, { c: '#e9d9b4', y: (podium ? 0.4 : 0) + h + 0.3, z: 0.3, ao: 0 });
    });
  if (near) {
  row(-2.6, 5.6, 8, 6, 2.6, true);
  row(3, 6.2, -80, 3, 3.1, true);
  row(-2.4, 10.4, 6, 7, 2.0, false);
  row(1.6, 3.4, 0, 4, 2.2, false, false);
  }
  // ein Giebeltempel, noch halb ganz
  on(c, k, -3.8, 8, 74, () => {
    k.box(2.6, 0.6, 1.9, { c: TRAV2, y: -0.1 });
    k.box(1.5, 1.6, 1.3, { c: BRICK, x: -0.4, y: 0.5 });
    for (const x of [0.5, 1.05]) for (const z of [-0.65, 0, 0.65]) column(k, x, z, 1.55, { y: 0.5, r: 0.12 });
    k.box(2.4, 0.22, 1.7, { c: '#e9d9b4', y: 2.35, ao: 0 });
    k.roof(2.5, 0.6, 1.8, { c: TERRA, y: 2.57 });
  });
  on(c, k, 1.6, 12.6, 12, () => triumph(k, 1.15));
  on(c, k, 0, 4.2, -6, () => triumph(k, 0.7));
  // die Basilika mit ihren drei großen Gewölben
  on(c, k, 1.2, 8.6, 100, () => {
    for (let i = -1; i <= 1; i++) {
      k.at({ x: i * 1.5 }, () => {
        archBay(k, 1.5, i === 0 ? 2.5 : 2.3, 0.5, { pier: 0.17, c: BRICK, c2: '#b87358', seg: 7 });
        k.box(1.5, 1.8, 0.2, { c: '#7d4634', z: -0.9 });
        for (const e of [-0.7, 0.7]) k.box(0.18, 1.7, 1, { c: BRICK, x: e, z: -0.45 });
      });
    }
    if (near) for (let i = 0; i < 8; i++) bush(k, -2 + i * 0.57, 2.25, 0, 0.2, i);
  });
  // umgestürzte Trommeln
  const r = mulberry(31);
  if (near) for (let i = 0; i < 70; i++) {
    const x = -4.5 + r() * 9;
    const z = 2.5 + r() * 11.5;
    if (i % 3 === 0) k.cyl(0.14, 0.14, 0.36, { c: '#e0d0ac', x, y: c.h(x, z) + 0.08, z, rz: 90, ry: r() * 180, n: 7, ao: 0 });
    else if (i % 3 === 1) k.rock(0.1 + r() * 0.2, { c: TRAV2, x, y: c.h(x, z) - 0.04, z, seed: i });
    else bush(k, x, c.h(x, z) - 0.04, z, 0.2 + r() * 0.2, i);
  }
  // Trajanssäule
  on(c, k, 1.2, -0.4, 0, () => {
    k.box(1.3, 0.9, 1.3, { c: TRAV2 });
    k.cyl(0.33, 0.42, 6.2, { c: '#e8dcc0', y: 0.9, n: 12, ao: 0.15 });
    if (near) {
      const p: [number, number, number][] = [];
      for (let i = 0; i <= 150; i++) {
        const t = i / 150;
        const a = t * Math.PI * 2 * 11;
        const q = 0.43 - t * 0.09;
        p.push([Math.cos(a) * q, 1 + t * 5.9, Math.sin(a) * q]);
      }
      k.tube(p, 0.04, { c: '#a8916a', n: 4 });
    }
    k.box(0.9, 0.22, 0.9, { c: '#f0e2c0', y: 7.1, ao: 0 });
    k.cyl(0.2, 0.24, 0.35, { c: '#e8dcc0', y: 7.32, n: 8 });
    k.box(0.22, 0.6, 0.16, { c: '#c9a24e', y: 7.67, top: 0.6, glow: 0.25 });
    k.ball(0.11, { c: '#c9a24e', y: 8.25, n: 7, glow: 0.25 });
  });
  // Trajansmarkt: Halbrund aus Ziegeln
  if (near) on(c, k, 4.4, -2.4, -35, () => {
    for (let tier = 0; tier < 2; tier++) {
      const R = 2.6 + tier * 0.8;
      const n = 11;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.55 + (0.9 * (i + 0.5)) / n);
        const w = (Math.PI * 0.9 * R) / n + 0.04;
        k.at({ x: Math.sin(a) * R, z: Math.cos(a) * R + 1.4, y: tier * 1.15, ry: (a * 180) / Math.PI + 180 }, () => {
          archBay(k, w, 1.05, 0.55, { pier: w * 0.16, c: BRICK, c2: '#bd7a5c', seg: 4 });
          k.box(w * 0.66, 0.8, 0.06, { c: i % 4 === 1 ? WIN : DARK, z: -0.2, glow: i % 4 === 1 ? 0.8 : 0, ao: 0 });
          k.box(w + 0.05, 0.11, 0.66, { c: '#e2d0a8', y: 1.04, ao: 0 });
        });
      }
    }
    k.box(2.4, 1.1, 1, { c: BRICK, y: 2.3, z: -2 });
    k.roof(2.6, 0.5, 1.2, { c: TERRA, y: 3.4, z: -2 });
  });
  c.mesh(k, {}, { glow: 1.6 });
}

// =================================================================== Pantheon
function pantheon(c: WorldCtx): void {
  const k = c.kit();
  on(c, k, -4.4, -4, 4, () => {
    k.box(7, 0.25, 8.6, { c: TRAV2, y: -0.05, z: 0.9 });
    k.cyl(3, 3.05, 2.7, { c: '#b9805c', y: 0.2, n: c.near ? 28 : 12 });
    for (const y of [1.2, 2.1, 2.85]) k.cyl(3.14, 3.14, 0.14, { c: '#e2cda4', y, n: c.near ? 28 : 12, ao: 0 });
    // Stufenringe und flache Kuppel
    k.cyl(2.9, 3.0, 0.32, { c: '#c9b490', y: 2.98, n: 28 });
    k.cyl(2.68, 2.8, 0.28, { c: '#bda886', y: 3.3, n: 28 });
    k.lathe([[2.5, 0], [2.32, 0.55], [1.9, 1.02], [1.3, 1.36], [0.62, 1.52]], { c: '#a8a49a', y: 3.58, n: c.near ? 28 : 12, smooth: true, ao: 0.15 });
    k.cyl(0.64, 0.66, 0.14, { c: '#d8c59c', y: 5.04, n: 18, ao: 0 });
    k.cyl(0.5, 0.5, 0.06, { c: '#ffb860', y: 5.16, n: 18, glow: 0.9, ao: 0 });
    // Vorhalle
    k.box(4.4, 2.5, 1.2, { c: '#b9805c', y: 0.2, z: 3.0 });
    k.box(0.9, 1.7, 0.1, { c: WIN, y: 0.2, z: 3.63, glow: 0.7, ao: 0 });
    for (let i = 0; i < 8; i++) column(k, -1.96 + i * 0.56, 4.95, 2.15, { y: 0.2, r: 0.16 });
    for (const x of [-1.96, -0.84, 0.84, 1.96]) column(k, x, 4.25, 2.15, { y: 0.2, r: 0.16 });
    k.box(4.5, 0.42, 2.0, { c: '#eadab4', y: 2.66, z: 4.35, ao: 0 });
    k.at({ z: 4.35, y: 3.08 }, () => {
      k.extrude([[-2.25, 0], [2.25, 0], [0, 0.95]], 1.9, { c: '#e2d0a8', ao: 0 });
      for (const e of [-1, 1]) k.at({ x: e * 1.16, y: 0.5, rz: -e * 22.9 }, () => k.box(2.55, 0.14, 2.12, { c: TERRA, ao: 0 }));
    });
  });
  c.mesh(k, {}, { glow: 1.8 });
  if (c.near) c.glow({ x: -4.4, y: c.h(-4.4, -4) + 5.6, z: -4, color: '#ffb860', size: 1.8, power: 0.35 });
}

// =================================================================== Engelsburg
function angel(k: K, x: number, y: number, z: number, s: number, c: string): void {
  k.at({ x, y, z, s }, () => {
    k.cyl(0.07, 0.17, 0.55, { c, n: 6, glow: 0.2 });
    k.ball(0.09, { c, y: 0.52, n: 7, glow: 0.2 });
    for (const e of [-1, 1]) {
      k.extrude([[0, 0.3], [e * 0.3, 0.75], [e * 0.52, 0.86], [e * 0.4, 0.45], [e * 0.16, 0.2]], 0.04, { c, z: -0.08, glow: 0.2, ao: 0 });
    }
    k.beam([0.08, 0.42, 0.05], [0.26, 0.95, 0.12], 0.04, { c, glow: 0.3 });
  });
}

function castelSantAngelo(c: WorldCtx): void {
  const k = c.kit();
  on(c, k, -23.4, -10.2, 0, () => {
    k.box(8.2, 1.7, 7.4, { c: '#b98e68', y: -0.1, top: 0.93 });
    k.box(7.8, 0.2, 7.0, { c: '#e2cda4', y: 1.55, ao: 0 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      k.cyl(0.95, 1.15, 2.2, { c: '#a9785a', x: sx * 3.7, y: -0.1, z: sz * 3.3, n: 10 });
      k.cyl(1.05, 1.05, 0.3, { c: '#d9c098', x: sx * 3.7, y: 2.05, z: sz * 3.3, n: 10, ao: 0 });
    }
    k.cyl(3.0, 3.15, 3.2, { c: '#c99a70', y: 1.7, n: 30 });
    k.cyl(3.22, 3.22, 0.22, { c: '#ead7ae', y: 4.0, n: 30, ao: 0 });
    k.cyl(3.3, 3.1, 0.45, { c: '#b07b59', y: 4.75, n: 30, ao: 0 });
    if (c.near) k.ring(30, 3.18, (q) => q.box(0.34, 0.32, 0.22, { c: '#d9c098', y: 5.2, ao: 0 }));
    if (c.near) k.ring(20, 3.05, (q, i) => q.box(0.2, 0.36, 0.05, { c: i % 3 ? DARK : WIN, y: 2.9, glow: i % 3 ? 0 : 0.9, ao: 0 }));
    // Aufbau mit Loggia
    k.box(3.4, 1.5, 2.8, { c: '#dbb286', y: 4.9 });
    k.box(1.8, 1.2, 1.7, { c: '#c99a70', y: 6.4 });
    for (let i = -2; i <= 2; i++) k.box(0.3, 0.6, 2.84, { c: i % 2 ? WIN : DARK, x: i * 0.62, y: 5.4, glow: i % 2 ? 0.8 : 0, ao: 0 });
    k.roof(3.6, 0.55, 3, { c: TERRA, y: 6.4, hip: 0.4 });
    k.roof(2, 0.5, 1.9, { c: TERRA, y: 7.6, hip: 0.5 });
    angel(k, 0, 8.0, 0, 1.7, '#d2a448');
    k.cyl(0.04, 0.05, 1.7, { c: '#3a2a20', x: 1.5, y: 6.6, z: 1.2, n: 5 });
    k.box(0.9, 0.55, 0.04, { c: '#8e1f2c', x: 1.95, y: 7.7, z: 1.2, ao: 0 });
  });
  // Engelsbrücke
  k.at({ x: -15.8, y: 0.1, z: -9 }, () => {
    k.add(bridge(8.4, { h: 1.25, w: 1.35, arches: 3, c: '#c9b089', rail: '#e6d4ac' }));
    if (c.near) for (let i = -2; i <= 2; i++) for (const e of [-0.66, 0.66]) angel(k, i * 1.45, 1.55, e, 0.62, '#f0e6cc');
  });
  c.mesh(k, {}, { glow: 1.7 });
}

// =================================================================== Vatikan: die Baustelle
function scaffold(k: K, w: number, h: number): void {
  for (let i = 0; i <= Math.round(w / 0.7); i++) {
    const x = -w / 2 + (i * w) / Math.round(w / 0.7);
    k.cyl(0.035, 0.04, h, { c: '#8a6436', x, n: 4 });
    k.cyl(0.035, 0.04, h, { c: '#8a6436', x, z: 0.42, n: 4 });
  }
  for (let y = 0.8; y <= h; y += 0.8) k.box(w + 0.2, 0.06, 0.55, { c: '#b88f56', y, z: 0.2, ao: 0 });
  k.beam([-w / 2, 0.1, 0.44], [0, h * 0.9, 0.44], 0.05, { c: '#8a6436' });
  k.beam([w / 2, 0.1, 0.44], [0, h * 0.9, 0.44], 0.05, { c: '#8a6436' });
}

function vatican(c: WorldCtx): void {
  const k = c.kit();
  const x = -35;
  const z = -10;
  const g = c.h(x, z);
  k.at({ x, y: g, z }, () => {
    // die alte Basilika im Westen
    k.box(5.2, 2.0, 3.4, { c: '#d8b88a', x: -3.6 });
    k.roof(5.4, 0.9, 3.7, { c: TERRA, x: -3.6, y: 2 });
    for (let i = 0; i < 7; i++) k.box(0.26, 0.6, 3.44, { c: i % 2 ? WIN : DARK, x: -5.8 + i * 0.7, y: 0.8, glow: i % 2 ? 0.7 : 0, ao: 0 });
    // vier Vierungspfeiler mit Bögen
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.box(1.25, 4.4, 1.25, { c: '#e6d6b0', x: 1.2 + sx * 1.75, z: sz * 1.75 });
      k.box(1.42, 0.24, 1.42, { c: '#f2e4c2', x: 1.2 + sx * 1.75, y: 4.4, z: sz * 1.75, ao: 0 });
    }
    for (const [ax, az, ry] of [[1.2, 1.75, 0], [1.2, -1.75, 0], [-0.55, 0, 90]] as const)
      k.at({ x: ax, z: az, y: 3.0, ry }, () => archBay(k, 2.5, 1.9, 0.8, { pier: 0.14, c: '#decda6', spring: 0, seg: 10 }));
    // der halbe Tambour
    k.lathe([[2.25, 0], [2.25, 1.5]], { c: '#e2d2aa', x: 1.2, y: 5, n: 14, sweep: 215, open: true, ry: 110 });
    if (c.near) k.at({ x: 1.2, y: 5 }, () => k.ring(9, 2.3, (q) => column(q, 0, 0, 1.3, { r: 0.12 }), 110, 210));
    // Kreuzarme, unterschiedlich hoch
    for (const [ax, az, w, d, h] of [[1.2, -3.9, 3, 2.2, 3.1], [1.2, 3.9, 3, 2.2, 1.7], [4.4, 0, 2.4, 3, 2.3]] as const) {
      for (const e of [-1, 1]) {
        if (w > d) k.box(0.55, h * (e > 0 ? 1 : 0.75), d, { c: '#dcc8a0', x: ax + (e * w) / 2, z: az });
        else k.box(w, h * (e > 0 ? 0.7 : 1), 0.55, { c: '#dcc8a0', x: ax, z: az + (e * d) / 2 });
      }
    }
    // Gerüste
    k.at({ x: 3, z: 2.55 }, () => scaffold(k, 1.9, 5.6));
    k.at({ x: -0.55, z: 2.55 }, () => scaffold(k, 1.5, 3.6));
    k.at({ x: 1.2, z: 5.2 }, () => scaffold(k, 3, 2.4));
    k.at({ x: 5.8, z: 0, ry: 90 }, () => scaffold(k, 2.6, 3.2));
    // Steinblöcke, Bauhütte
    const r = mulberry(5);
    for (let i = 0; i < 24; i++) k.box(0.35 + r() * 0.3, 0.24, 0.3, { c: i % 3 ? '#efe2c4' : TRAV2, x: -2 + r() * 7.5, y: (i % 5 === 0 ? 0.24 : 0), z: 5.6 + r() * 1.3, ry: r() * 40 });
    k.box(1.6, 0.8, 1, { c: '#9a6d44', x: -3.4, z: 4.4 });
    k.roof(1.8, 0.45, 1.2, { c: '#b98f55', x: -3.4, y: 0.8, z: 4.4 });
  });
  c.mesh(k, {}, { glow: 1.6 });

  // der Kran mit Tretrad, dreht sich
  const cr = c.kit('#7a5530');
  cr.cyl(0.22, 0.3, 6.6, { n: 7 });
  cr.beam([0, 6.4, -1.4], [0, 7.4, 3.4], 0.2);
  cr.beam([0, 7.9, 0], [0, 7.4, 3.4], 0.05, { c: '#4a3a2a' });
  cr.beam([0, 7.9, 0], [0, 6.4, -1.4], 0.05, { c: '#4a3a2a' });
  cr.beam([0, 6.4, 0], [0, 7.9, 0], 0.14);
  cr.beam([0, 7.4, 3.35], [0, 5.3, 3.35], 0.035, { c: '#3a2e22' });
  cr.box(0.7, 0.45, 0.6, { c: '#efe2c4', y: 4.85, z: 3.35 });
  cr.at({ y: 0.15, z: -0.75, ry: 90 }, () => {
    cr.hoop(0.85, 0.09, { c: '#94693a', n: 14 });
    for (let i = 0; i < 6; i++) cr.beam([0, 0.85, 0], [Math.cos(i * 1.047) * 0.85, 0.85 + Math.sin(i * 1.047) * 0.85, 0], 0.06);
  });
  const m = c.mesh(cr, { x: x + 6, y: g, z: z + 3.4, ry: -110 });
  if (c.near) c.tick((t) => (m.rotation.y = -1.9 + Math.sin(t * 0.22) * 0.9));
}

// =================================================================== Häuser
function city(c: WorldCtx): void {
  const near = c.near;
  const types = romanHouses(near);
  const per: { x: number; z: number; ry: number; s: number; y: number }[][] = types.map(() => []);
  const r = mulberry(1500);
  const s = near ? 1.02 : 3.1;
  // die Übersichtskarte kennt die gemalten Masken nicht
  const quarter = (x: number, z: number) =>
    Math.hypot((x + 2) / 14, (z + 13) / 14) < 1 || Math.hypot((x + 24) / 8, (z - 20) / 10) < 1 || Math.hypot((x + 24) / 8, (z + 1) / 5) < 1 || Math.hypot((x - 16) / 12, (z + 14) / 8) < 1;
  const keepOut = (x: number, z: number) =>
    Math.hypot(x + 4.4, z + 3) < 5.6 || Math.hypot(x - 2.6, z + 1.6) < 3.6 || (x > -6 && x < 7 && z > 2) || Math.hypot(x + 23.4, z + 10.2) < 5.8 ||
    (x < -28 && Math.abs(z + 10) < 6.5) || Math.hypot(x + 2, z + 21) < 2.2 || Math.hypot(x - 23, z + 17) < 2.2 || Math.hypot(x + 27, z - 20) < 2.2 ||
    (Math.abs(z + 9) < 0.9 && x > -20 && x < -10);
  for (let gz = -40; gz < 36; gz += 0.94 * s)
    for (let gx = -36; gx < 34; gx += 0.9 * s) {
      const x = gx + (r() - 0.5) * 0.3 * s;
      const z = gz + (r() - 0.5) * 0.24 * s;
      if ((near ? c.mask('city', x, z) < 0.5 : !quarter(x, z)) || keepOut(x, z) || !c.dry(x, z) || c.slope(x, z) > 0.9) continue;
      // Gassen
      if (near && (Math.abs(((x + z * 0.35 + 100) % 5.4) - 2.7) < 0.3 || Math.abs(((z - x * 0.2 + 100) % 6.2) - 3.1) < 0.28)) continue;
      const t = r() < 0.035 ? 6 : Math.floor(r() * 6);
      per[t]!.push({ x, z, ry: Math.sin(x * 0.17 + z * 0.11) * 38 + (r() > 0.6 ? 90 : 0) + (r() - 0.5) * 10, s: s * (0.88 + r() * 0.3), y: -0.05 });
    }
  per.forEach((list, i) => list.length && c.instances(types[i]!.kit, list, { glow: 1.5 }));
  if (!near) return;
  // Kirchtürme zwischen den Dächern
  const k = c.kit();
  for (const [x, z, h] of [[-10, -15, 3.4], [-1, -16, 2.8], [6, -10, 3], [-24, 24, 3.2], [20, -13, 2.8], [-9, -3, 2.5], [-26, -3, 2.6]] as const)
    on(c, k, x, z, 10, () => {
      k.box(0.8, h, 0.8, { c: '#c98a5a' });
      for (let y = h * 0.45; y < h - 0.3; y += 0.6) k.box(0.3, 0.34, 0.84, { c: DARK, y, ao: 0 });
      k.box(0.92, 0.09, 0.92, { c: '#e8d5ac', y: h, ao: 0 });
      k.spire(0.66, 0.8, 4, { c: TERRA, y: h + 0.09 });
      k.box(1.3, 1.1, 2, { c: '#e0bd88', z: -1.3 });
      k.roof(2.2, 0.55, 1.5, { c: TERRA, y: 1.1, z: -1.3, ry: 90 });
    });
  c.mesh(k, {});
  for (const [x, z] of [[-9, -12], [3, -15], [-25, 20], [22, -10], [-2, -9]] as const) c.plume({ x, z, y: c.h(x, z) + 1.3, color: '#c4b4a8', n: 9, height: 3.6, size: [0.2, 0.9], drift: [1.4, 0.4], life: 7, alpha: 0.4 });
}

// =================================================================== Borgia-Türme
function borgiaTower(k: K, near: boolean, burnt: boolean): void {
  const wall = burnt ? '#6e4434' : '#b06a48';
  k.box(2.6, 0.8, 2.6, { c: '#8f7a5e', y: -0.2, top: 0.9 });
  k.box(1.9, 5.6, 1.9, { c: wall, y: 0.5, top: 0.86 });
  k.box(2.3, 0.5, 2.3, { c: '#d9be90', y: 6.1, ao: 0 });
  for (let i = -1; i <= 1; i++) for (const e of [-1, 1]) {
    k.box(0.4, 0.45, 0.28, { c: wall, x: i * 0.85, y: 6.6, z: e * 1.02, ao: 0 });
    if (i === 0) k.box(0.28, 0.45, 0.4, { c: wall, z: i, x: e * 1.02, y: 6.6, ao: 0 });
  }
  k.box(1.1, 1.3, 1.1, { c: '#6b4a30', y: 6.6 });
  k.spire(1.1, 1.4, 4, { c: '#4a2f28', y: 7.9 });
  for (let y = 1.6; y < 5.5; y += 1.4) k.box(0.22, 0.36, 1.86, { c: WIN, y, glow: 0.9, ao: 0 });
  // lange rote Banner an allen Seiten
  for (let s = 0; s < 4; s++)
    k.at({ ry: s * 90 }, () => {
      const len = burnt && s % 2 ? 1.8 : 3.4;
      k.box(0.82, len, 0.07, { c: '#931b2a', y: 6.0 - len, z: 0.99, ao: 0.1 });
      k.box(0.16, len, 0.09, { c: '#d9a53c', y: 6.0 - len, z: 0.99, glow: 0.2, ao: 0 });
      k.box(1, 0.09, 0.14, { c: '#3a2a20', y: 6.0, z: 1.02, ao: 0 });
    });
  k.cyl(0.04, 0.05, 1.6, { c: '#3a2a20', y: 9.1, n: 4 });
  k.box(1.1, 0.6, 0.05, { c: '#931b2a', x: 0.58, y: 10.05, ao: 0 });
  if (burnt && near) {
    for (let i = 0; i < 12; i++) k.box(0.3, 0.12, 0.1, { c: '#ff7a22', x: -0.7 + (i % 5) * 0.34, y: 5.2 + (i % 3) * 0.5, z: i % 2 ? 0.93 : -0.93, glow: 2, ao: 0 });
  }
}

function towers(c: WorldCtx): void {
  const k = c.kit();
  const burning: P2 = [23, -17];
  for (const [x, z, s] of [[-2, -21, 1], [-27, 20, 0.95], [33, 24, 1]] as const) on(c, k, x, z, 20, () => borgiaTower(k, c.near, false), s);
  on(c, k, burning[0], burning[1], -16, () => borgiaTower(k, c.near, true), 1.2);
  c.mesh(k, {}, { glow: 1.8, flicker: 0.35 });
  const [x, z] = burning;
  const g = c.h(x, z);
  c.fire({ x, z, y: 8.4, size: 2.4 });
  c.plume({ x, z, y: g + 9.4, color: '#2e2428', hot: '#ff6a20', n: 46, height: 13, size: [1.2, 4.2], drift: [4, 1.4], life: 10, alpha: 0.7 });
  c.glow({ x, y: g + 8, z, color: '#ff6a24', size: 8, power: 0.5, pulse: 0.25 });
  if (c.near) {
    c.fire({ x: x + 0.9, z: z + 0.9, y: 6.4, size: 0.6 });
    for (const [tx, tz] of [[-2, -21], [-27, 20], [33, 24]] as const) c.fire({ x: tx + 1.1, z: tz + 1.1, y: 0.7, size: 0.35 });
  }
}

// =================================================================== Circus, Thermen, Tiberinsel
function circus(c: WorldCtx): void {
  const k = c.kit();
  const near = c.near;
  const r = mulberry(12);
  on(c, k, 1, 23, 24, () => {
    k.box(9.6, 0.4, 0.7, { c: '#d6c19a', y: -0.08 });
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) k.cone(0.16, 0.8, { c: '#d9a53c', x: e * (5.2 + (i % 2) * 0.3), y: 0, z: (i - 1) * 0.28, n: 6 });
    k.box(0.7, 0.45, 0.7, { c: TRAV2, y: 0.3 });
    k.box(0.36, 3.4, 0.36, { c: '#b4674a', y: 0.75, top: 0.55 });
    k.spire(0.15, 0.36, 4, { c: '#e2b84a', y: 4.15, glow: 0.4 });
    for (const x of [-3.4, -2, 2.2, 3.6]) column(k, x, 0, 0.9 + (x > 0 ? 0.4 : 0), { y: 0.3, r: 0.11 });
  });
  // Reste der Tribünen
  const a = (24 * Math.PI) / 180;
  for (const side of [-1, 1])
    for (let u = -6.5; u <= 6.5; u += near ? 0.75 : 3.2) {
      if (r() < 0.3) continue;
      const v = side * 3.75;
      const x = 1 + Math.cos(a) * u + Math.sin(a) * v;
      const z = 23 - Math.sin(a) * u + Math.cos(a) * v;
      const h = 0.25 + r() * (side < 0 ? 0.9 : 0.4);
      on(c, k, x, z, 24, () => {
        k.box(0.72, h, 0.55, { c: r() < 0.4 ? BRICK : TRAV2, y: -0.1 });
        k.box(0.72, h * 0.55, 0.45, { c: '#c9ae82', y: -0.1, z: -side * 0.45 });
        if (r() < 0.35) bush(k, 0, h - 0.15, 0, 0.3, Math.round(u * 3) + 20);
      });
    }
  c.mesh(k, {});
}

function baths(c: WorldCtx): void {
  const k = c.kit();
  const r = mulberry(212);
  const wall = (x: number, z: number, ry: number, n: number, h: number) =>
    on(c, k, x, z, ry, () => {
      for (let i = 0; i < n; i++) {
        const hh = h * (0.6 + r() * 0.45);
        k.at({ x: (i - (n - 1) / 2) * 1.6 }, () => {
          archBay(k, 1.6, hh, 0.7, { pier: 0.3, c: '#a87760', c2: '#b4846a', spring: hh * 0.45, seg: 7 });
          if (r() < 0.55) k.box(1.3, hh * 0.13, 0.62, { c: '#9c6e5a', x: (r() - 0.5) * 0.3, y: hh, top: 0.82 });
          if (c.near && r() < 0.5) bush(k, (r() - 0.5) * 1.2, hh - 0.1, 0, 0.32, i);
        });
      }
    });
  wall(10, 27.4, -6, 5, 4.6);
  if (c.near) {
    wall(10.4, 31.4, -6, 4, 3);
    wall(6.2, 29.4, 84, 2, 3.8);
    wall(14, 29, 84, 2, 3.4);
  }
  on(c, k, 10, 29.4, -6, () => {
    k.box(2.6, 0.2, 2.6, { c: '#3f7f86', y: 0.02, ao: 0 });
    for (let i = 0; i < 4; i++) column(k, -1.5 + i, 3.4, 1 + r(), { broken: true });
  });
  c.mesh(k, {});
}

function island(c: WorldCtx): void {
  const k = c.kit();
  k.at({ x: -10.1, z: 10.6, ry: 76 }, () => {
    k.slab([[-3, 0], [-1.6, -1], [1.6, -1], [3.1, 0], [1.6, 1], [-1.6, 1]], 1.15, { c: '#c2a67c', y: -0.1 });
    k.box(1.5, 1.0, 0.9, { c: '#d9a25e', x: -1, y: 1.05 });
    k.roof(1.6, 0.4, 1.05, { c: TERRA, x: -1, y: 2.05 });
    k.box(0.6, 2.2, 0.6, { c: '#c98a5a', x: 0.2, y: 1.05 });
    k.spire(0.5, 0.6, 4, { c: TERRA, x: 0.2, y: 3.25 });
    k.box(1.2, 0.75, 0.8, { c: '#e3c38c', x: 1.35, y: 1.05 });
    k.roof(1.3, 0.34, 0.95, { c: TERRA, x: 1.35, y: 1.8 });
    for (const x of [-1.3, -0.7, 1.3]) k.box(0.18, 0.3, 0.94, { c: WIN, x, y: 1.35, glow: 1, ao: 0 });
  });
  // zwei Brücken ans Ufer und eine weiter flussab
  for (const [x, z, len] of [[-12.6, 10.6, 3.6], [-7.6, 10.6, 3.6]] as const) k.add(bridge(len, { h: 0.95, w: 0.7, arches: 1, c: '#bfa47c' }), { x, y: 0.1, z });
  k.add(bridge(6, { h: 1.1, w: 1, arches: 3, c: '#c2a880' }), { x: -13.4, y: 0.05, z: 26, ry: 14 });
  c.mesh(k, {}, { glow: 1.8 });
}

// =================================================================== Aquädukte und Mauern
function aqueduct(c: WorldCtx, k: K, path: P2[], top: number, seed: number): void {
  const r = mulberry(seed);
  const step = c.near ? 1.7 : 4.8;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i]!;
    const [bx, bz] = path[i + 1]!;
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / step));
    const ry = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const g = c.h(x, z) - 0.2;
      const h = top - g;
      if (h < 0.8) continue;
      const gone = r() < 0.13;
      k.at({ x, y: g, z, ry }, () => {
        if (gone) {
          k.box(0.5, h * (0.3 + r() * 0.5), 0.75, { c: '#b98a64', x: -len / n / 2, top: 0.8 });
          return;
        }
        archBay(k, len / n + 0.03, h, 0.7, { pier: (len / n) * 0.13, c: '#c89a70', c2: '#d2a87c', seg: c.near ? 7 : 3 });
        k.box(len / n + 0.06, 0.2, 0.9, { c: '#e2cba0', y: h, ao: 0 });
        k.box(len / n + 0.06, 0.3, 0.6, { c: '#b07c5a', y: h + 0.2, ao: 0 });
        if (c.near && r() < 0.25) bush(k, (r() - 0.5) * 0.8, h + 0.42, 0, 0.3, j);
      });
    }
  }
}

function walls(c: WorldCtx): void {
  const k = c.kit();
  const gates: P2[] = [[-6, -37.6], [39.4, -7.4], [34.6, 28], [21, 37.8], [-33.6, 24], [-30.5, -27]];
  let dist = 0;
  for (let i = 0; i < WALL.length - 1; i++) {
    const [ax, az] = WALL[i]!;
    const [bx, bz] = WALL[i + 1]!;
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / (c.near ? 1.25 : 6)));
    const ry = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const w = len / n;
      dist += w;
      if (!c.dry(x, z) || c.mask('water', x, z) > 0.05 || Math.abs(c.h(x, z) - 0.45) < 0.12) continue;
      if (gates.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 1.6)) continue;
      on(c, k, x, z, ry, () => {
        k.box(w + 0.1, 1.5, 0.5, { c: '#b47c58', y: -0.35, ao: 0.3 });
        if (c.near) {
          k.box(w + 0.12, 0.1, 0.6, { c: '#d6b88c', y: 1.12, ao: 0 });
          for (const e of [-0.25, 0.25]) k.box(w * 0.24, 0.26, 0.5, { c: '#b47c58', x: e * w, y: 1.2, ao: 0 });
        }
        if (dist > (c.near ? 5.5 : 14)) {
          dist = 0;
          k.box(1.25, 2.2, 1.25, { c: '#c08862', y: -0.35 });
          k.box(1.42, 0.16, 1.42, { c: '#e0c79c', y: 1.85, ao: 0 });
          k.spire(1.05, 0.6, 4, { c: TERRA, y: 2.0 });
          if (c.near) k.box(0.18, 0.28, 1.3, { c: WIN, y: 1.2, glow: 0.8, ao: 0 });
        }
      });
    }
  }
  // Tore
  gates.forEach(([x, z], i) => {
    let ry = 0;
    let best = 1e9;
    for (let j = 0; j < WALL.length - 1; j++) {
      const [ax, az] = WALL[j]!;
      const [bx, bz] = WALL[j + 1]!;
      const d = Math.hypot(x - (ax + bx) / 2, z - (az + bz) / 2);
      if (d < best) {
        best = d;
        ry = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI;
      }
    }
    on(c, k, x, z, ry, () => {
      k.at({ y: -0.2 }, () => archBay(k, 1.9, 2.6, 1, { pier: 0.45, c: '#d8c094', spring: 1.1, seg: c.near ? 8 : 2 }));
      for (const e of [-1.35, 1.35]) {
        k.cyl(0.72, 0.8, 3.2, { c: '#b9825c', x: e, y: -0.3, n: c.near ? 10 : 5 });
        if (c.near) k.cyl(0.84, 0.84, 0.3, { c: '#e0c79c', x: e, y: 2.9, n: 10, ao: 0 });
        k.cone(0.9, 0.8, { c: TERRA, x: e, y: 3.2, n: c.near ? 10 : 5 });
      }
      if (i % 2 === 0) k.box(0.6, 0.9, 0.06, { c: '#931b2a', y: 1.6, z: 0.54, ao: 0 });
    });
  });
  aqueduct(c, k, [[47, -19], [38, -14], [27, -8], [23, -3]], 6.2, 3);
  aqueduct(c, k, [[47, 14], [34, 17], [24, 22], [18, 28], [16, 36]], 5, 8);
  if (c.near) aqueduct(c, k, [[41, 46], [33, 33], [28, 25]], 4.4, 11);
  c.mesh(k, {}, { glow: 1.6 });
}

// =================================================================== Monteriggioni
function monteriggioni(c: WorldCtx): void {
  const k = c.kit();
  const x = -35;
  const z = -35;
  const g = c.h(x, z);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const b = ((i + 1) / n) * Math.PI * 2;
    const R = 4.9;
    const px = x + Math.sin(a) * R;
    const pz = z + Math.cos(a) * R;
    const qx = x + Math.sin(b) * R;
    const qz = z + Math.cos(b) * R;
    const len = Math.hypot(qx - px, qz - pz);
    const ry = (Math.atan2(-(qz - pz), qx - px) * 180) / Math.PI;
    k.at({ x: (px + qx) / 2, y: g - 0.5, z: (pz + qz) / 2, ry }, () => {
      k.box(len + 0.2, 1.9, 0.5, { c: '#c2a67c' });
      if (c.near) for (const e of [-0.3, 0.3]) k.box(len * 0.22, 0.3, 0.5, { c: '#c2a67c', x: e * len, y: 1.9, ao: 0 });
    });
    k.at({ x: px, y: g - 0.6, z: pz, ry: (a * 180) / Math.PI }, () => {
      k.box(1.0, 3.1, 1.0, { c: '#d0b68a' });
      k.box(1.12, 0.14, 1.12, { c: '#e8d5ac', y: 3.1, ao: 0 });
      if (c.near) for (const e of [-0.36, 0.36]) for (const f of [-0.36, 0.36]) k.box(0.28, 0.3, 0.28, { c: '#d0b68a', x: e, y: 3.24, z: f, ao: 0 });
      k.box(0.16, 0.26, 1.04, { c: WIN, y: 2.2, glow: 0.8, ao: 0 });
    });
  }
  // die Villa Auditore und ein paar Häuser
  k.at({ x, y: g, z: z - 1.2 }, () => {
    k.box(3.6, 1.8, 1.7, { c: '#e2b878' });
    k.roof(3.8, 0.7, 1.9, { c: TERRA, y: 1.8, hip: 0.3 });
    k.box(1.0, 3, 1.0, { c: '#d6a86a', x: 1.7 });
    k.spire(0.85, 0.8, 4, { c: TERRA, x: 1.7, y: 3 });
    for (let i = 0; i < 6; i++) k.box(0.22, 0.4, 1.74, { c: i % 2 ? WIN : DARK, x: -1.4 + i * 0.48, y: 0.9, glow: i % 2 ? 0.9 : 0, ao: 0 });
  });
  const types = romanHouses(c.near);
  [[-2, 1.2, 0], [0.4, 1.6, 2], [2.2, 0.8, 4], [-2.6, -0.8, 1], [0.8, 3, 5], [-1, 2.8, 3]].forEach(([dx, dz, t]) => k.add(types[t!]!.kit, { x: x + dx!, y: g, z: z + dz!, ry: dx! * 20 }));
  c.mesh(k, {}, { glow: 1.6 });
  // Cesares Kanonen haben getroffen
  c.plume({ x: x + 1.7, z: z - 1.2, y: g + 3.3, color: '#6d5f62', hot: '#ff8a30', n: 18, height: 6, size: [0.4, 1.9], drift: [2.6, 0.8], life: 9, alpha: 0.6 });
}

// =================================================================== Grün, Tiere, Boote
function nature(c: WorldCtx): void {
  const r = mulberry(44);
  const blocked = (x: number, z: number) =>
    Math.hypot((x - COL.x) / 13.5, (z - COL.z) / 11.6) < 1 || Math.hypot(x + 4.4, z + 3) < 5.6 || Math.hypot(x + 23.4, z + 10.2) < 6 || (x < -27 && x > -44 && Math.abs(z + 10) < 8) ||
    Math.hypot(x + 35, z + 35) < 6.4 || (Math.abs(x - 1) < 8 && Math.abs(z - 23 + (x - 1) * 0.42) < 4.3) || (x > -5.5 && x < 6 && z > 0 && z < 15) || Math.hypot(x - 10, z - 29) < 5.5 || Math.hypot(x - 4, z + 2) < 4.6 || c.mask('city', x, z) > 0.4;
  const pines = [1, 2, 3].map((s) => stonePine(s));
  const spots: { x: number; z: number; s: number; ry: number; y: number }[][] = [[], [], []];
  // Haine
  for (let g = 0; g < 80; g++) {
    const cx = (r() - 0.5) * 88;
    const cz = (r() - 0.5) * 86;
    const n = 1 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const x = cx + (r() - 0.5) * 4.5;
      const z = cz + (r() - 0.5) * 3.5;
      if (!c.dry(x, z) || blocked(x, z) || c.slope(x, z) > 0.9) continue;
      spots[g % 3]!.push({ x, z, s: 0.75 + r() * 0.6, ry: r() * 360, y: -0.06 });
    }
  }
  spots.forEach((list, i) => list.length && c.instances(pines[i]!, list, { leaf: 1, sway: 0.15, thin: 0.5 }));
  // Zypressen entlang der Via Appia
  c.plant('cypress', { area: (x, z) => (!blocked(x, z) && Math.abs(x - (6 + (z - 22) * 0.93)) < 1.6 && z > 25 ? 1 : 0), n: 46, size: [1.3, 2.1], seed: 5 });
  c.plant('cypress', { area: (x, z) => (blocked(x, z) ? 0 : 0.5), n: 320, size: [0.8, 1.7] });
  c.plant('broad', { mask: 'wood', n: 1100, size: [0.55, 1.1], tint: ['#e8e0b0', '#c8d8a0', '#ffffff'] });
  c.plant('olive', { area: (x, z) => (!blocked(x, z) && Math.max(Math.abs(x), Math.abs(z)) > 30 ? 0.6 : 0.12), n: 550, size: [0.6, 1.0], seed: 8 });
  c.plant('bush', { area: (x, z) => (blocked(x, z) ? 0 : 1), n: 900, size: [0.3, 0.75], tint: ['#e8e8a0', '#c0d890', '#ffffff'] });
  c.plant('rock', { area: (x, z) => (blocked(x, z) ? 0 : 0.6), n: 180, size: [0.3, 0.8], tint: ['#e8d8c0'] });
}

function life(c: WorldCtx): void {
  const r = mulberry(9);
  const w = sheep().build();
  const flock: { x: number; z: number; ry: number; s: number }[] = [];
  for (const [cx, cz, n] of [[-0.5, 11.5, 12], [-3, 2.6, 6], [21, 24, 16], [3, 31, 10], [17, -4, 9], [-27, 12, 8]] as const)
    for (let i = 0; i < n; i++) flock.push({ x: cx + (r() - 0.5) * 4.4, z: cz + (r() - 0.5) * 2.8, ry: r() * 360, s: 1.05 + r() * 0.35 });
  c.instances(w, flock);
  // Reiter jagen um die Spina
  const a = (24 * Math.PI) / 180;
  const oval: [number, number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2;
    const u = Math.sin(t) * 7.2;
    const v = Math.cos(t) * 2;
    oval.push([1 + Math.cos(a) * u + Math.sin(a) * v, 0.02, 23 - Math.sin(a) * u + Math.cos(a) * v]);
  }
  ['#5a3522', '#2a2020', '#d8cfc0', '#7a4a28'].forEach((col, i) => {
    const m = c.mesh(horse(col, i ? '#8a2030' : '#f0ead8'), { s: 1.25 });
    c.travel(m, oval, { speed: 3.2 - i * 0.12, ground: true, offset: -i * 1.5, bob: 0.08 });
  });
  const tiber: [number, number, number][] = [[-16.5, 0.45, -35], [-12.5, 0.45, -28], [-18, 0.45, -18], [-16.5, 0.45, -9], [-13, 0.45, -2], [-16.6, 0.45, 5], [-13.6, 0.45, 9], [-10, 0.45, 17], [-13.6, 0.45, 26], [-11.4, 0.45, 36], [-15, 0.45, 45]];
  const barge = boat({ c: '#6b4426', sail: '#d8b890' }).build();
  [0, 34, 62].forEach((off) => {
    const m = c.mesh(barge, { s: 1.15 });
    c.travel(m, [...tiber, ...[...tiber].reverse().slice(1, -1)], { speed: 1.1, offset: off });
  });
  c.birds({ x: COL.x, y: 14, z: COL.z, n: 24, r: 9, size: 0.3, color: '#2c2424' });
  c.birds({ x: -23, y: 13, z: -10, n: 12, r: 6, size: 0.3, color: '#f0ece0' });
  c.weather({ kind: 'dust', x: 6, z: 12, reach: 30, height: 12, amount: 0.6, color: '#ffdca0' });
}

const build: SceneBuilder = (ctx) => {
  amphitheatre(ctx);
  forum(ctx);
  pantheon(ctx);
  castelSantAngelo(ctx);
  vatican(ctx);
  city(ctx);
  towers(ctx);
  if (ctx.near) circus(ctx);
  baths(ctx);
  if (ctx.near) island(ctx);
  walls(ctx);
  monteriggioni(ctx);
  if (!ctx.near) return;
  nature(ctx);
  life(ctx);
};

export default build;
