/** The Round City: moat, two rings of wall, four gates, quarters in rings, palace of the green dome. */
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';
import { arcade, BRICK, BRICK2, dome, GOLD, GREEN, house, LAMP, minaret, opening, PALE, PLASTER, portal, soldier, stall, TEAL, TEAL2, WOOD } from './build';
import { CITY, PLAIN } from './shape';
import { mulberry } from '../../engine/noise';

/** Gates sit on the diagonals: Kufa (south west), Basra (south east), Khurasan (north east), Sham (north west). */
export const GATES = [45, 135, 225, 315];
const D = Math.PI / 180;
/** Point of the city: bearing as in kit.ring (0 = south, 90 = east). */
export const polar = (a: number, r: number): [number, number] => [CITY.x + Math.sin(a * D) * r, CITY.z + Math.cos(a * D) * r];
const gateDist = (a: number) => Math.min(...GATES.map((g) => Math.abs(((a - g + 540) % 360) - 180)));

export type Add = (k: Kit, day?: number, dark?: number) => void;

/** One closed ring of wall with battlements and round bastions. */
function ringWall(k: Kit, r: number, h: number, t: number, near: boolean, towers: number, towerR: number, c: string): void {
  const n = near ? 112 : 36;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 360;
    if (gateDist(a) * D * r < 1.25) continue;
    const len = (2 * Math.PI * r) / n + 0.03;
    const [x, z] = polar(a, r);
    k.at({ x, y: PLAIN - 0.15, z, ry: a }, () => {
      k.box(len, h + 0.15, t, { c });
      if (!near) return;
      k.box(len, 0.1, t + 0.14, { c: PALE, y: h - 0.14, ao: 0 });
      for (const s of [-len / 4, len / 4]) k.box(len * 0.3, 0.22, 0.12, { c, x: s, y: h + 0.15, z: t / 2 - 0.06, ao: 0 });
    });
  }
  for (let i = 0; i < towers; i += near ? 1 : 3) {
    const a = (i / towers) * 360;
    if (gateDist(a) * D * r < 2.2) continue;
    const [x, z] = polar(a, r + t * 0.3);
    k.at({ x, y: PLAIN - 0.2, z, ry: a }, () => {
      k.lathe([[towerR * 1.15, 0], [towerR, 0.45], [towerR * 0.94, h + 0.5]], { c, n: near ? 10 : 5 });
      if (!near) return;
      k.cyl(towerR * 1.1, towerR * 1.1, 0.12, { c: PALE, y: h + 0.46, n: 10, ao: 0 });
      k.ring(7, towerR * 0.86, (q) => q.box(towerR * 0.45, 0.2, 0.1, { c, y: h + 0.58, ao: 0 }));
      opening(k, 0, h * 0.66, towerR * 0.98, 0.14, 0.3, { c: LAMP, glow: 0.8 });
    });
  }
}

function gate(k: Kit, a: number, near: boolean): void {
  const [x, z] = polar(a, CITY.inner);
  k.at({ x, y: PLAIN - 0.05, z, ry: a }, () => {
    // the great gatehouse on the main wall, +z points out of the city
    for (const s of [1, -1]) {
      k.lathe([[0.78, 0], [0.68, 0.5], [0.62, 3.9]], { c: BRICK, x: s * 1.42, z: 0.35, n: near ? 12 : 6 });
      if (near) {
        k.cyl(0.74, 0.74, 0.14, { c: TEAL, x: s * 1.42, y: 2.9, z: 0.35, n: 12, ao: 0 });
        dome(k, s * 1.42, 3.85, 0.35, 0.5, { n: 10, drumH: 0.16, c: TEAL });
        opening(k, s * 1.42, 3.2, 0.99, 0.18, 0.44, { c: LAMP, glow: 1 });
      } else k.cone(0.66, 1, { c: TEAL, x: s * 1.42, y: 3.9, z: 0.35, n: 6 });
    }
    portal(k, 2.5, 3.5, 1.7, 1.15, 2.1, { c: PALE });
    k.box(2.66, 0.16, 1.86, { c: BRICK2, y: 3.45, ao: 0 });
    if (near) {
      // tiled frame of the iwan, both faces
      for (const f of [1, -1]) {
        k.box(1.9, 0.2, 0.08, { c: TEAL, y: 2.55, z: f * 0.87, ao: 0 });
        for (const s of [1, -1]) k.box(0.2, 2.7, 0.08, { c: TEAL, x: s * 0.86, z: f * 0.87, ao: 0 }).box(0.06, 2.7, 0.1, { c: GOLD, x: s * 0.73, z: f * 0.87, ao: 0 });
        for (let i = -2; i <= 2; i++) opening(k, i * 0.36, 2.9, f * 0.86, 0.17, 0.4, { c: LAMP, glow: 1, ry: f > 0 ? 0 : 180 });
      }
      for (let i = -3; i <= 3; i++) k.box(0.2, 0.22, 0.14, { c: PALE, x: i * 0.34, y: 3.6, z: 0.84, ao: 0 });
      // lamps in the passage
      for (const s of [1, -1]) k.box(0.1, 0.16, 0.1, { c: LAMP, x: s * 0.45, y: 1.1, z: 0.9, glow: 2, ao: 0 });
    }
    // audience chamber with its own dome above the gate
    k.box(1.5, 0.8, 1.3, { c: BRICK, y: 3.6 });
    dome(k, 0, 4.4, 0, 0.72, { c: GOLD, n: near ? 14 : 6, drumH: 0.3, windows: false, finial: near });
    // outer gate on the outer wall and the bridge over the moat
    const out = CITY.outer - CITY.inner;
    for (const s of [1, -1]) k.box(0.75, 2.5, 1.1, { c: BRICK, x: s * 1.0, z: out });
    k.at({ z: out }, () => portal(k, 1.35, 2.3, 0.9, 0.95, 1.6, { c: PALE }));
    k.box(2.9, 0.14, 1.2, { c: BRICK2, y: 2.5, z: out, ao: 0 });
    if (near) for (const s of [1, -1]) for (let i = 0; i < 3; i++) k.box(0.18, 0.2, 0.18, { c: BRICK, x: s * (0.75 + i * 0.3), y: 2.62, z: out + 0.45, ao: 0 });
    const m = CITY.moat - CITY.inner;
    k.box(1.5, 0.16, 2.3, { c: PALE, y: -0.04, z: m, ao: 0 });
    if (near) for (const s of [1, -1]) k.box(0.1, 0.24, 2.3, { c: BRICK, x: s * 0.72, y: 0.1, z: m, ao: 0 });
    // the way through between the two walls
    k.box(1.4, 0.04, 3.4, { c: '#cfae7c', y: 0.06, z: 0.6, ao: 0 });
    if (near) {
      for (const s of [1, -1]) soldier(k, s * 0.55, 0.05, out + 0.75);
      for (const s of [1, -1]) {
        k.box(0.04, 1.3, 0.04, { c: WOOD, x: s * 1.0, y: 2.6, z: out }).box(0.5, 0.34, 0.02, { c: '#1d1a1a', x: s * 1.0 + 0.25, y: 3.5, z: out, ao: 0 });
      }
    }
  });
}

export function roundCity(c: WorldCtx, add: Add): void {
  const near = c.near;
  const walls = c.kit(BRICK);
  ringWall(walls, CITY.outer, 1.35, 0.55, near, 40, 0.48, '#b57e50');
  ringWall(walls, CITY.inner, 2.5, 0.8, near, 28, 0.66, BRICK);
  for (const a of GATES) gate(walls, a, near);
  add(walls, 1.3, 3);

  quarters(c, add);
  palace(c, add);
}

/** The dwellings in concentric rows, four market avenues from the gates to the middle. */
function quarters(c: WorldCtx, add: Add): void {
  const near = c.near;
  const r = mulberry(762);
  const kits = [0, 1, 2, 3, 4, 5].map((v) => {
    const k = c.kit();
    house(k, v, near);
    return k;
  });
  const spots: { x: number; z: number; ry: number; s: number; y: number }[][] = kits.map(() => []);
  const mosques: [number, number][] = [[0, 10.6], [90, 11], [180, 10.4], [270, 11.2], [22, 8.4], [202, 12.6]];
  const radii = near ? [7.9, 9.05, 10.2, 11.35, 12.5, 13.65] : [8.4, 11, 13.4];
  radii.forEach((rad, ri) => {
    const step = near ? 0.98 : 3.4;
    const n = Math.floor((2 * Math.PI * rad) / step);
    for (let i = 0; i < n; i++) {
      const a = ((i + (ri % 2) * 0.5) / n) * 360;
      if (gateDist(a) * D * rad < 1.35) continue;
      // narrow lanes across the rings
      if (Math.abs(((a + 15) % 30) - 15) * D * rad < 0.34) continue;
      if (mosques.some(([ma, mr]) => Math.hypot(rad * Math.sin(a * D) - mr * Math.sin(ma * D), rad * Math.cos(a * D) - mr * Math.cos(ma * D)) < 1.25)) continue;
      const [x, z] = polar(a, rad + (r() - 0.5) * 0.12);
      spots[Math.floor(r() * 6)]!.push({ x, z, y: PLAIN - 0.03 - c.h(x, z), ry: a + (r() > 0.5 ? 180 : 0) + (r() - 0.5) * 8, s: (0.93 + r() * 0.16) * (near ? 1 : 2) });
    }
  });
  kits.forEach((k, i) => {
    const m = c.instances(k, spots[i]!, { glow: 1.4 });
    lit.push(m);
  });

  const k = c.kit(PALE);
  // small mosques and bathhouses between the houses
  mosques.forEach(([a, rad], i) => {
    const [x, z] = polar(a, rad);
    k.at({ x, y: PLAIN, z, ry: a + 180 }, () => {
      k.box(1.7, 0.75, 1.3, { c: PLASTER });
      dome(k, 0, 0.75, 0, 0.55, { c: i % 3 === 2 ? GOLD : i % 2 ? GREEN : TEAL, n: near ? 14 : 6, drumH: 0.25, finial: near });
      if (near) {
        opening(k, 0, 0, 0.67, 0.42, 0.66, { rim: TEAL });
        for (const s of [-0.55, 0.55]) opening(k, s, 0.12, 0.66, 0.2, 0.42, { c: LAMP, glow: 1 });
      }
      if (i < 4) minaret(k, 1.05, 0, -0.45, 0.2, 2.7, near ? 10 : 5);
    });
  });
  // arcaded bazaars along the four avenues
  if (near) for (const g of GATES) {
    const mid = (CITY.core + CITY.inner - 0.7) / 2;
    const len = CITY.inner - 0.9 - CITY.core;
    for (const s of [1, -1]) {
      const [x, z] = polar(g, mid);
      const px = Math.cos(g * D) * s * 0.92;
      const pz = -Math.sin(g * D) * s * 0.92;
      arcade(k, x + px, z + pz, len, g - 90 * s, { y: PLAIN - 0.02, h: 0.7, roof: s > 0 ? '#a66d44' : '#b98a5e' });
    }
    for (let i = 0; i < 9; i++) {
      const [x, z] = polar(g, CITY.core + 0.6 + i * 0.86);
      const s = i % 2 ? 1 : -1;
      k.at({ x: x + Math.cos(g * D) * s * 0.36, y: PLAIN, z: z - Math.sin(g * D) * s * 0.36, ry: g - 90 * s, s: 0.62 }, () => stall(k, i + g));
      if (i % 2 === 0) k.box(0.04, 0.55, 0.04, { c: WOOD, x, y: PLAIN, z }).box(0.12, 0.14, 0.12, { c: LAMP, x, y: PLAIN + 0.55, z, glow: 2.2, ao: 0 });
    }
  }
  add(k, 1.4, 3);
}

export const lit: import('three').InstancedMesh[] = [];

function palace(c: WorldCtx, add: Add): void {
  const near = c.near;
  const k = c.kit(PALE);
  const X = CITY.x;
  const Z = CITY.z;
  // the wall about the palace ground, open towards the avenues
  const n = near ? 56 : 24;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 360;
    if (gateDist(a) * D * CITY.core < 0.9) continue;
    const [x, z] = polar(a, CITY.core);
    k.at({ x, y: PLAIN - 0.05, z, ry: a }, () => {
      const len = (2 * Math.PI * CITY.core) / n + 0.02;
      if (near) portal(k, len, 0.95, 0.26, len * 0.62, 0.72, { c: PLASTER });
      else k.box(len, 0.95, 0.26, { c: PLASTER });
      k.box(len, 0.12, 0.38, { c: TEAL2, y: 0.95, ao: 0 });
    });
  }
  k.at({ x: X, y: PLAIN, z: Z }, () => {
    k.box(6.2, 0.4, 6.2, { c: '#c9ac80' });
    // square palace with four iwans
    k.box(4.2, 2.0, 4.2, { c: PLASTER, y: 0.4 });
    k.box(4.34, 0.2, 4.34, { c: TEAL, y: 2.2, ao: 0 });
    for (const a of [0, 90, 180, 270]) k.at({ ry: a }, () => {
      k.box(2.0, 2.9, 0.55, { c: PALE, y: 0.4, z: 2.15 });
      opening(k, 0, 0.4, 2.43, 1.15, 2.2, { c: '#5a3420', rim: TEAL });
      if (near) {
        opening(k, 0, 0.4, 2.46, 0.55, 1.05, { c: LAMP, glow: 0.8 });
        opening(k, 0, 1.72, 2.47, 0.34, 0.55, { c: LAMP, glow: 1 });
        k.box(2.14, 0.14, 0.68, { c: GOLD, y: 3.3, z: 2.15, ao: 0 });
        for (let i = -3; i <= 3; i++) k.box(0.17, 0.18, 0.1, { c: PALE, x: i * 0.3, y: 3.44, z: 2.42, ao: 0 });
        for (const x of [-1.62, 1.62]) {
          opening(k, x, 0.65, 2.11, 0.36, 0.75, { c: LAMP, glow: 1, rim: PALE });
          opening(k, x, 1.55, 2.11, 0.3, 0.55, { c: LAMP, glow: 1 });
        }
        k.box(0.1, 2.9, 0.1, { c: TEAL, x: -0.92, y: 0.4, z: 2.45, ao: 0 }).box(0.1, 2.9, 0.1, { c: TEAL, x: 0.92, y: 0.4, z: 2.45, ao: 0 });
        // steps
        for (let i = 0; i < 3; i++) k.box(1.3 - i * 0.14, 0.13, 0.3, { c: PALE, y: i * 0.13, z: 3.5 - i * 0.2 });
      }
    });
    // corner pavilions
    for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) {
      k.cyl(0.55, 0.6, 3.0, { c: BRICK, x, y: 0.4, z, n: near ? 10 : 5 });
      dome(k, x, 3.4, z, 0.55, { c: GOLD, n: near ? 12 : 6, drumH: 0.3, finial: near });
    }
    // second storey and the green dome
    k.cyl(2.25, 2.35, 1.6, { c: PALE, y: 2.4, n: 8, smooth: false });
    if (near) for (let i = 0; i < 8; i++) k.at({ ry: i * 45 + 22.5 }, () => {
      for (const x of [-0.45, 0.45]) opening(k, x, 2.75, 2.15, 0.34, 0.85, { c: LAMP, glow: 1, rim: TEAL });
    });
    const top = dome(k, 0, 4.0, 0, 2.05, { c: GREEN, n: near ? 24 : 10, drumH: 1.25, tall: 1.28, windows: near, finial: false, drum: PLASTER });
    // the horseman with his lance that turned with the wind
    k.cyl(0.16, 0.22, 0.3, { c: GOLD, y: top - 0.1, n: 6 });
    k.at({ y: top + 0.2, ry: 40, s: 1.25 }, () => {
      k.box(0.16, 0.18, 0.5, { c: GOLD, y: 0.22, glow: 0.3 });
      for (const x of [-0.05, 0.05]) for (const z of [-0.18, 0.18]) k.box(0.045, 0.24, 0.05, { c: GOLD, x, z, glow: 0.3, ao: 0 });
      k.beam([0, 0.36, 0.22], [0, 0.6, 0.36], 0.09, { c: GOLD, glow: 0.3 }).box(0.08, 0.08, 0.17, { c: GOLD, y: 0.55, z: 0.42, glow: 0.3 });
      k.box(0.12, 0.24, 0.12, { c: GOLD, y: 0.4, glow: 0.3 }).ball(0.07, { c: GOLD, y: 0.63, n: 6, glow: 0.3 });
      k.beam([0.12, 0.2, -0.35], [0.12, 1.05, 0.5], 0.03, { c: GOLD, glow: 0.4 });
    });

    // the Friday mosque behind the palace
    k.at({ z: -4.55 }, () => {
      k.box(4.4, 1.1, 1.3, { c: BRICK });
      dome(k, 0, 1.1, 0, 0.7, { c: TEAL, n: near ? 14 : 6, drumH: 0.35, finial: near });
      if (near) for (let i = -3; i <= 3; i++) if (i) opening(k, i * 0.58, 0.1, 0.66, 0.34, 0.75, { c: LAMP, glow: 0.9, rim: PALE });
    });
    minaret(k, -3.5, 0, -3.5, 0.33, 6.4, near ? 12 : 6);
    minaret(k, 3.5, 0, -3.5, 0.33, 6.4, near ? 12 : 6);
    if (near) {
      // water channels in the gardens with lamps beside them
      for (const a of [45, 135, 225, 315]) k.at({ ry: a }, () => {
        k.box(0.34, 0.05, 2.0, { c: '#38a0a4', z: 4.9, glow: 0.18, ao: 0 });
        for (const s of [1, -1]) for (let i = 0; i < 3; i++) k.box(0.1, 0.34, 0.1, { c: WOOD, x: s * 0.42, z: 4.2 + i * 0.7 }).box(0.13, 0.13, 0.13, { c: LAMP, x: s * 0.42, y: 0.34, z: 4.2 + i * 0.7, glow: 2.2, ao: 0 });
      });
      for (let i = 0; i < 10; i++) soldier(k, -1.4 + i * 0.31, 0.4, 2.95);
    }
  });
  add(k, 1.4, 3.1);
}
