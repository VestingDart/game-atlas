/** Everything outside the Round City: Karkh and its markets, the quarters, the river and the desert. */
import type { Mesh } from 'three';
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { WorldCtx } from '../../engine/world';
import { arcade, BRICK, BRICK2, dome, GOLD, GREEN, house, LAMP, minaret, opening, PALE, PLASTER, soldier, stall, TEAL, TEAL2, WOOD, type P3 } from './build';
import type { Add } from './city';
import { ABBASIYAH, ANBAR, BOATBRIDGE_Z, HARBIYAH, KARKH, PLAIN, TIGRIS, WATER, WISDOM } from './shape';

const at = (c: WorldCtx, k: Kit, x: number, z: number, ry: number, fn: () => void, s = 1) => k.at({ x, y: c.h(x, z) - 0.04, z, ry, s }, fn);

/** Houses scattered in a rectangle on a loose street grid. */
function block(c: WorldCtx, houses: Kit[], x0: number, z0: number, w: number, d: number, seed: number, keep: (x: number, z: number) => boolean): void {
  const r = mulberry(seed);
  const spots: { x: number; z: number; ry: number; s: number; y: number }[][] = houses.map(() => []);
  const step = c.near ? 1.06 : 4.2;
  for (let j = 0; j * step < d; j++)
    for (let i = 0; i * step < w; i++) {
      // a lane after every second row and every fourth house
      const x = x0 - w / 2 + i * step + Math.floor(i / 4) * 0.45 + (r() - 0.5) * 0.14;
      const z = z0 - d / 2 + j * step + Math.floor(j / 2) * 0.5 + (r() - 0.5) * 0.14;
      if (x > x0 + w / 2 || z > z0 + d / 2 || !keep(x, z) || !c.dry(x, z) || r() < 0.07) continue;
      spots[Math.floor(r() * houses.length)]!.push({ x, z, y: -0.04, ry: Math.floor(r() * 4) * 90 + (r() - 0.5) * 10, s: (0.9 + r() * 0.22) * (c.near ? 1 : 2.2) });
    }
  houses.forEach((k, i) => spots[i]!.length && c.instances(k, spots[i]!, { glow: 1.4 }));
}

export function outskirts(c: WorldCtx, add: Add, lit: Mesh[]): void {
  const near = c.near;
  const houses = [0, 1, 2, 3, 4, 5].map((v) => {
    const k = c.kit();
    house(k, v, near);
    return k;
  });
  const before = c.group.children.length;

  const plaza = (x: number, z: number) => Math.hypot(x - KARKH.x, (z - KARKH.z) * 1.1) > 4.3 && Math.abs(z - KARKH.z) > 0.9 && Math.hypot(x + 13, z - 32) > 2.9 && Math.hypot(x - 8.5, z - 36) > 2.4;
  block(c, houses, KARKH.x, KARKH.z, KARKH.w, KARKH.d, 5, plaza);
  block(c, houses, HARBIYAH.x - 6, HARBIYAH.z - 1, 6, 6, 9, () => true);
  block(c, houses, 37, 2, 7, 12, 11, () => true);
  block(c, houses, 36, 22, 8, 17, 12, () => true);
  block(c, houses, ANBAR.x, ANBAR.z, 6, 6, 13, (x, z) => Math.hypot(x - ANBAR.x, z - ANBAR.z) > 1.3);
  block(c, houses, -14, -30, 7, 6, 14, () => true);
  block(c, houses, -27, -1, 6, 4, 15, () => true);
  for (const m of c.group.children.slice(before)) lit.push(m as Mesh);

  karkh(c, add);
  wisdom(c, add);
  gardens(c, add);
  harbiyah(c, add);
  villages(c, add);
}

function karkh(c: WorldCtx, add: Add): void {
  const near = c.near;
  const k = c.kit(PALE);
  const r = mulberry(44);
  const X = KARKH.x;
  const Z = KARKH.z;
  if (near) {
    // the square full of awnings around the fountain
    for (let ring = 0; ring < 3; ring++) {
      const n = 8 + ring * 6;
      for (let i = 0; i < n; i++) {
        const a = ((i + ring * 0.4) / n) * Math.PI * 2;
        const rad = 1.5 + ring * 1.05;
        const x = X + Math.sin(a) * rad * 1.1;
        const z = Z + Math.cos(a) * rad * 0.92;
        if (Math.abs(z - Z) < 0.5) continue;
        at(c, k, x, z, (a * 180) / Math.PI + 180 + (r() - 0.5) * 20, () => stall(k, Math.floor(r() * 16)), 0.95 + r() * 0.3);
      }
    }
    // the long covered street with cloth stretched across it
    const cloth = ['#b8432f', '#2b8c8c', '#d89a2e', '#7a3f68', '#dcc9a0', '#c4632c'];
    for (let x = X - KARKH.w / 2; x < X + KARKH.w / 2; x += 0.95) {
      if (Math.abs(x - X) < 4.6) continue;
      const y = PLAIN + 0.72 + r() * 0.12;
      const col = cloth[Math.floor(r() * cloth.length)]!;
      const w = 0.55 + r() * 0.3;
      const a: P3 = [x, y, Z - 0.75];
      const b: P3 = [x + w, y, Z - 0.75];
      const m: P3 = [x, y - 0.14, Z];
      const n: P3 = [x + w, y - 0.14, Z];
      const d: P3 = [x, y, Z + 0.75];
      const e: P3 = [x + w, y, Z + 0.75];
      k.tris([a, m, n, a, n, b, m, d, e, m, e, n], { c: col, ao: 0 });
      if (r() > 0.55) k.box(0.1, 0.13, 0.1, { c: LAMP, x, y: y - 0.3, z: Z, glow: 2.2, ao: 0 });
    }
    k.lathe([[0.75, 0], [0.82, 0.3], [0.68, 0.32]], { c: TEAL, x: X, y: PLAIN, z: Z, n: 8, smooth: false }).cyl(0.66, 0.66, 0.05, { c: '#4fc0c4', x: X, y: PLAIN + 0.24, z: Z, n: 8, glow: 0.2 });
    k.cyl(0.09, 0.13, 0.75, { c: PALE, x: X, y: PLAIN, z: Z, n: 6 }).ball(0.14, { c: GOLD, x: X, y: PLAIN + 0.7, z: Z, n: 8, glow: 0.4 });
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.28;
      const d = 1 + r() * 3;
      const x = X + Math.cos(a) * d;
      const z = Z + Math.sin(a) * d * 0.8;
      const col = ['#8a3a2c', '#2f5a7a', '#d8c8a8', '#3f5a34'][i % 4]!;
      k.cone(0.08, 0.27, { c: col, x, y: PLAIN, z, n: 6 }).ball(0.052, { c: '#c49a74', x, y: PLAIN + 0.23, z, n: 6 });
    }
  }
  // the caravanserai with its courtyard
  at(c, k, -13, 32, 0, () => {
    for (let i = 0; i < 4; i++) k.at({ ry: i * 90 }, () => {
      if (near) arcade(k, 0, -2.1, 4.4, 0, { h: 0.95, d: 0.7 });
      else k.box(4.6, 1, 0.7, { c: PALE, z: -2.1 });
    });
    k.box(1.3, 1.9, 0.9, { c: BRICK, z: 2.25 });
    opening(k, 0, 0, 2.72, 0.72, 1.4, { rim: TEAL });
    dome(k, 0, 1.9, 2.25, 0.42, { n: near ? 12 : 6, drumH: 0.12, finial: near });
    for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) k.cyl(0.36, 0.42, 1.35, { c: BRICK, x, z, n: near ? 10 : 5 });
    if (near) {
      for (let i = 0; i < 9; i++) k.box(0.28, 0.2 + (i % 3) * 0.1, 0.28, { c: i % 2 ? '#a07040' : '#8a5a34', x: -1 + (i % 3) * 0.34, z: -0.6 + Math.floor(i / 3) * 0.34, ry: i * 17 });
      camel(k, 0.7, 0, 0.4, 40);
      camel(k, 0.2, 0, 1.0, 75);
    }
  });
  at(c, k, 8.5, 36, 180, () => {
    k.box(3, 1.1, 2.2, { c: PLASTER });
    dome(k, 0, 1.1, 0, 0.95, { c: GREEN, n: near ? 16 : 6, drumH: 0.4, windows: near, finial: near });
    if (near) for (const x of [-0.95, 0, 0.95]) opening(k, x, 0, 1.12, 0.5, 0.95, { c: x ? LAMP : '#3a2618', glow: x ? 1 : 0, rim: TEAL });
    minaret(k, 2.0, 0, 0.8, 0.28, 4.6, near ? 10 : 5);
  });
  add(k, 1.4, 3.2);
}

function wisdom(c: WorldCtx, add: Add): void {
  const near = c.near;
  const k = c.kit(PALE);
  const { x, z } = WISDOM;
  const y = c.h(x, z) - 0.04;
  k.at({ x, y, z }, () => {
    k.box(7, 0.2, 6.4, { c: '#c2a478' });
    // library hall with a tall iwan and turquoise dome
    k.box(5.2, 1.9, 1.9, { c: BRICK, y: 0.2, z: -2.1 });
    k.box(5.34, 0.18, 2.04, { c: TEAL, y: 1.95, z: -2.1, ao: 0 });
    k.box(1.9, 2.7, 0.5, { c: PALE, y: 0.2, z: -1.05 });
    opening(k, 0, 0.2, -0.78, 1.1, 2.1, { c: '#4a2c1c', rim: TEAL });
    opening(k, 0, 0.2, -0.74, 0.5, 1.0, { c: LAMP, glow: 1 });
    dome(k, 0, 2.1, -2.2, 1.05, { c: TEAL, n: near ? 18 : 8, drumH: 0.6, windows: near, finial: near });
    if (near) for (const s of [-2.1, -1.4, 1.4, 2.1]) opening(k, s, 0.5, -1.13, 0.36, 1.0, { c: LAMP, glow: 1, rim: PALE });
    for (const s of [1, -1]) {
      if (near) arcade(k, s * 3.0, 0.5, 4.0, -s * 90, { h: 0.95, d: 0.7, y: 0.2 });
      else k.box(0.7, 1, 4, { c: PALE, x: s * 3, z: 0.5, y: 0.2 });
    }
    // the observatory tower
    k.cyl(0.72, 0.86, 3.0, { c: PALE, x: -2.9, y: 0.2, z: -2.2, n: near ? 10 : 5 });
    k.cyl(0.95, 0.95, 0.16, { c: TEAL2, x: -2.9, y: 3.2, z: -2.2, n: near ? 10 : 5, ao: 0 });
    if (near) {
      for (let i = 0; i < 3; i++) opening(k, -2.9, 0.6 + i * 0.85, -1.4 - i * 0.04, 0.2, 0.42, { c: LAMP, glow: 1 });
      // tables heaped with books and scrolls, scholars bent over them
      for (const [tx, tz] of [[-1.6, 0.9], [1.6, 0.7], [-1.2, 2.2], [1.3, 2.1]] as const) {
        k.box(0.75, 0.26, 0.42, { c: WOOD, x: tx, y: 0.2, z: tz });
        for (let i = 0; i < 5; i++) k.box(0.14, 0.05 + (i % 2) * 0.04, 0.2, { c: ['#8a2f24', '#2f5a6a', '#d8c89a', '#4a5a2a', '#a8702c'][i]!, x: tx - 0.28 + i * 0.14, y: 0.46, z: tz });
        k.cone(0.12, 0.4, { c: '#e0d4bc', x: tx, y: 0.2, z: tz + 0.42, n: 6 }).ball(0.07, { c: '#c49a74', x: tx, y: 0.55, z: tz + 0.42, n: 6 });
      }
      k.cyl(0.55, 0.62, 0.32, { c: PALE, y: 0.2, z: 1.4, n: 12 });
    }
  });
  add(k, 1.4, 3.2);
  if (!near) return;
  // a great armillary sphere, slowly turning
  const s = c.kit(GOLD);
  s.hoop(0.62, 0.035, { y: -0.62, n: 26, glow: 0.35 });
  s.at({ ry: 90 }, () => s.hoop(0.62, 0.035, { y: -0.62, n: 26, glow: 0.35 }));
  s.at({ rx: 90 }, () => s.hoop(0.62, 0.035, { y: -0.62, n: 26, glow: 0.35 }));
  s.at({ rx: 64, rz: 20 }, () => s.hoop(0.74, 0.03, { y: -0.74, n: 28, glow: 0.35 }));
  s.ball(0.14, { c: TEAL, y: -0.14, n: 10, glow: 0.3 }).beam([0, -0.9, 0], [0, 0.9, 0], 0.035, { glow: 0.3 });
  const m = c.mesh(s, { x, y: y + 1.4, z: z + 1.4, rz: 23 }, { gloss: 0.6, paint: 0.1, glow: 1.6 });
  c.tick((t) => (m.rotation.y = t * 0.25));
}

function gardens(c: WorldCtx, add: Add): void {
  const near = c.near;
  const k = c.kit(PLASTER);
  const { x, z } = ABBASIYAH;
  const y = c.h(x, z) - 0.04;
  k.at({ x, y, z }, () => {
    for (const [px, pz, w, d] of [[0, -3.3, 6.8, 0.25], [-3.4, 0, 0.25, 6.6], [3.4, 0, 0.25, 6.6], [-2.2, 3.3, 2.4, 0.25], [2.2, 3.3, 2.4, 0.25]] as const) k.box(w, 0.8, d, { c: PLASTER, x: px, z: pz }).box(w + 0.1, 0.1, d + 0.1, { c: TEAL2, x: px, y: 0.8, z: pz, ao: 0 });
    k.box(0.55, 0.08, 6.2, { c: '#46aab0', y: 0.02, glow: 0.2, ao: 0 }).box(6.4, 0.08, 0.55, { c: '#46aab0', y: 0.02, glow: 0.2, ao: 0 });
    k.cyl(1.2, 1.3, 0.3, { c: PALE, n: 8, smooth: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.cyl(0.07, 0.08, 1.0, { c: PALE, x: Math.cos(a) * 0.9, y: 0.3, z: Math.sin(a) * 0.9, n: 6 });
    }
    k.cyl(1.15, 1.15, 0.2, { c: BRICK, y: 1.3, n: 8, smooth: false });
    dome(k, 0, 1.5, 0, 0.95, { n: near ? 16 : 6, drumH: 0.15, finial: near });
    k.box(0.2, 0.26, 0.2, { c: LAMP, y: 0.9, glow: 1.6, ao: 0 });
    if (near) for (const px of [-1.7, 1.7]) for (const pz of [-1.7, 1.7]) {
      k.box(2.0, 0.07, 2.0, { c: '#3f5a26', x: px, z: pz, ao: 0 });
      for (let i = 0; i < 14; i++) k.ball(0.07, { c: ['#c4385a', '#e0a030', '#e8e0d0', '#8a4aa0'][i % 4]!, x: px - 0.75 + (i % 4) * 0.5, y: 0.04, z: pz - 0.7 + Math.floor(i / 4) * 0.46, n: 5 });
    }
  });
  add(k, 1.4, 3);
  if (near) {
    const t = c.kit('#27442a');
    t.cyl(0.03, 0.04, 0.15, { c: WOOD, n: 4 }).lathe([[0.02, 0.1], [0.15, 0.3], [0.13, 0.75], [0.001, 1.35]], { n: 7, smooth: true });
    const spots: { x: number; z: number; s: number; y: number }[] = [];
    for (let i = -3; i <= 3; i++) spots.push({ x: x + i * 0.95, z: z - 2.75, s: 1, y: 0 }, { x: x - 2.85, z: z + i * 0.8, s: 0.9, y: 0 }, { x: x + 2.85, z: z + i * 0.8, s: 0.9, y: 0 });
    c.instances(t, spots, { sway: 0.5 });
  }
}

function harbiyah(c: WorldCtx, add: Add): void {
  const near = c.near;
  const k = c.kit(BRICK);
  const r = mulberry(31);
  const { x, z } = HARBIYAH;
  const y = c.h(x, z) - 0.04;
  k.at({ x, y, z }, () => {
    // barracks around the drill yard
    for (const [px, pz, w, ry] of [[0, -3.6, 7, 0], [-5, -0.5, 4.5, 90], [8, -0.5, 4.5, 90]] as const) {
      k.at({ x: px, z: pz, ry }, () => {
        k.box(w, 0.95, 1.3, { c: BRICK }).box(w + 0.1, 0.12, 1.4, { c: PALE, y: 0.95, ao: 0 });
        if (near) for (let i = 0; i < Math.floor(w / 0.75); i++) opening(k, -w / 2 + 0.5 + i * 0.75, 0, 0.66, 0.34, 0.66, { c: i % 3 ? '#3a2618' : LAMP, glow: i % 3 ? 0 : 0.9, rim: PALE, ry: ry === 90 && px > 0 ? 0 : 0 });
      });
    }
    for (const px of [-5, 8]) k.box(1.3, 2.6, 1.3, { c: BRICK2, x: px, z: -3.6 }).box(1.5, 0.16, 1.5, { c: PALE, x: px, y: 2.6, z: -3.6, ao: 0 });
    if (near) {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) soldier(k, -1.6 + i * 0.42, 0, -1.6 + j * 0.45, j % 2 ? '#2f3a46' : '#6a3a32');
      for (let i = 0; i < 5; i++) {
        const px = 4 + (i % 3) * 1.1;
        const pz = 0.6 + Math.floor(i / 3) * 1.1;
        k.cone(0.55, 0.8, { c: i % 2 ? '#d8c8a0' : '#b8a882', x: px, z: pz, n: 8 }).cyl(0.02, 0.02, 0.25, { c: WOOD, x: px, y: 0.78, z: pz, n: 3 });
      }
      for (let i = 0; i < 8; i++) k.box(0.04, 1.2, 0.04, { c: WOOD, x: -3.6 + i * 1.0, z: 2.7 }).box(0.34, 0.45, 0.02, { c: i % 2 ? '#1d1a1a' : '#7a2a22', x: -3.42 + i * 1.0, y: 0.7, z: 2.7, ao: 0 });
      // the smithy
      k.box(1.4, 0.7, 1.1, { c: BRICK2, x: -3, z: 0.8 }).box(0.45, 1.6, 0.45, { c: '#7a5038', x: -3.4, z: 0.6 }).box(0.4, 0.26, 0.05, { c: '#ff6a20', x: -2.8, y: 0.1, z: 1.37, glow: 2.4, ao: 0 });
      for (let i = 0; i < 6; i++) k.box(0.2 + r() * 0.2, 0.18, 0.25, { c: WOOD, x: -1.8 + r() * 0.6, z: 1.4 + r() * 0.8, ry: r() * 90 });
    }
  });
  add(k, 1.4, 3);
  if (near) c.plume({ x: x - 3.4, y: y + 1.6, z: z + 0.6, color: '#5a4a44', hot: '#a0603a', n: 22, height: 5, size: [0.25, 1.4], alpha: 0.5, drift: [2, 0.4], life: 9 });
}

export function camel(k: Kit, x: number, y: number, z: number, ry: number, load = true): void {
  k.at({ x, y, z, ry, s: 1 }, () => {
    const col = '#b8875a';
    for (const px of [-0.07, 0.07]) for (const pz of [-0.17, 0.17]) k.box(0.045, 0.3, 0.05, { c: '#9a6c46', x: px, z: pz });
    k.box(0.2, 0.18, 0.48, { c: col, y: 0.28 }).ball(0.12, { c: col, y: 0.36, z: -0.03, n: 8, squash: 0.9 });
    k.tube([[0, 0.4, 0.22], [0, 0.42, 0.34], [0, 0.66, 0.4]], () => 0.045, { c: col, n: 5 }).box(0.08, 0.08, 0.17, { c: col, y: 0.62, z: 0.45 });
    if (load) k.box(0.34, 0.16, 0.2, { c: '#8a3a2c', y: 0.4, z: -0.04 }).box(0.36, 0.05, 0.22, { c: '#d89a2e', y: 0.47, z: -0.04, ao: 0 });
  });
}

function villages(c: WorldCtx, add: Add): void {
  const near = c.near;
  const k = c.kit(PALE);
  const r = mulberry(8);
  // Anbar: a well in the middle of the little town, where a thief grew up
  at(c, k, ANBAR.x, ANBAR.z, 0, () => {
    k.cyl(0.42, 0.46, 0.45, { c: BRICK2, n: 10 }).cyl(0.34, 0.34, 0.04, { c: '#2a6a78', y: 0.42, n: 10, ao: 0 });
    if (near) for (let i = 0; i < 4; i++) k.at({ ry: i * 90 + 30, z: 0 }, () => k.at({ z: 1.1 }, () => stall(k, i * 3 + 1)));
  });
  at(c, k, ANBAR.x - 2.6, ANBAR.z - 3.6, 0, () => {
    k.box(1.5, 1.3, 1.3, { c: BRICK });
    dome(k, 0, 1.3, 0, 0.55, { n: near ? 12 : 6, drumH: 0.18, finial: near });
    minaret(k, 1.3, 0, 0, 0.2, 3, near ? 8 : 5);
  });
  // Rusafa across the river
  at(c, k, 37.5, 13.5, -90, () => {
    k.box(3.6, 1.3, 2.4, { c: PLASTER });
    dome(k, 0, 1.3, 0, 1.15, { c: GOLD, n: near ? 16 : 6, drumH: 0.45, windows: near, finial: near });
    if (near) for (const x of [-1.2, 0, 1.2]) opening(k, x, 0, 1.22, 0.55, 1.05, { rim: TEAL });
    for (const x of [-2.3, 2.3]) minaret(k, x, 0, 0.9, 0.24, 3.8, near ? 10 : 5);
  });
  // lonely watch towers and ruins out in the sand
  for (const [x, z] of [[-33, 34], [40, -12], [-22, -40]] as const) at(c, k, x, z, r() * 90, () => {
    k.cyl(0.75, 0.95, 2.1, { c: '#b08458', n: near ? 9 : 5 });
    k.ring(near ? 8 : 4, 0.72, (q) => q.box(0.3, 0.3, 0.18, { c: '#b08458', y: 2.1 }));
    k.box(2.4, 0.6, 0.25, { c: '#b08458', x: 1.7, z: 0.3, ry: 14 }).box(0.25, 0.4, 1.8, { c: '#b08458', x: -1.2, z: -1.1 });
  });
  if (near) for (const [x, z] of [[-33, 27], [-36, 29], [-30, 30], [40, -8], [-38, -34]] as const) at(c, k, x, z, r() * 360, () => {
    k.roof(1.3, 0.62, 1.0, { c: ['#4a3028', '#6a4432', '#8a6440'][Math.floor(r() * 3)]!, hip: 0.3 });
    k.box(0.02, 0.3, 0.2, { c: '#1a100c', x: 0.62 });
  });
  add(k, 1.4, 3);
}

// ---------------------------------------------------------------------- the river

/** x of the Tigris at a given z. */
export function riverX(z: number): number {
  for (let i = 0; i < TIGRIS.length - 1; i++) {
    const [ax, az] = TIGRIS[i]!;
    const [bx, bz] = TIGRIS[i + 1]!;
    if (z >= az && z <= bz) return ax + ((bx - ax) * (z - az)) / (bz - az);
  }
  return 28;
}

function hull(k: Kit, len: number, sail: string | null, near: boolean): void {
  const w = len * 0.3;
  k.extrude([[-len * 0.5, 0.3], [-len * 0.32, 0], [len * 0.3, 0], [len * 0.56, 0.42], [len * 0.3, 0.24], [-len * 0.34, 0.24]], w, { c: '#6a3f24', ry: -90 });
  if (near) k.box(w * 0.8, 0.02, len * 0.6, { c: '#a8784a', y: 0.245, ao: 0 });
  if (sail) {
    k.box(0.04, 1.25, 0.04, { c: WOOD, z: 0.1 }).beam([0, 0.5, 0.75], [0, 1.65, -0.5], 0.04, { c: WOOD });
    const tri: P3[] = [[0.02, 0.55, 0.68], [0.12, 1.58, -0.42], [0.04, 0.42, -0.48]];
    k.tris([...tri, ...[...tri].reverse()], { c: sail, ao: 0 });
  } else if (near) for (let i = 0; i < 3; i++) k.ball(0.11, { c: ['#a8702c', '#8a3a2c', '#c8b070'][i]!, y: 0.2, z: -0.25 + i * 0.24, n: 6 });
  if (near) k.cone(0.07, 0.26, { c: '#2f4a6a', y: 0.24, z: -len * 0.3, n: 6 }).ball(0.05, { c: '#c49a74', y: 0.46, z: -len * 0.3, n: 6 }).box(0.09, 0.11, 0.09, { c: LAMP, y: 0.42, z: len * 0.45, glow: 2.2, ao: 0 });
}

export function river(c: WorldCtx, add: Add): void {
  const near = c.near;
  const k = c.kit(WOOD);
  // the bridge of boats
  const z = BOATBRIDGE_Z;
  const x = riverX(z);
  const n = near ? 9 : 5;
  for (let i = 0; i < n; i++) {
    const px = x - 3.9 + (i * 7.8) / (n - 1);
    k.at({ x: px, y: WATER - 0.08, z }, () => hull(k, 1.7, null, false));
  }
  k.box(9.4, 0.1, 0.95, { c: '#a57a50', x, y: WATER + 0.22, z, ao: 0 });
  if (near) {
    for (let i = 0; i < 24; i++) for (const s of [1, -1]) k.box(0.05, 0.28, 0.05, { c: WOOD, x: x - 4.5 + i * 0.39, y: WATER + 0.3, z: z + s * 0.45 });
    for (const s of [1, -1]) for (const e of [1, -1]) k.box(0.13, 0.15, 0.13, { c: LAMP, x: x + e * 4.6, y: WATER + 0.62, z: z + s * 0.45, glow: 2.2, ao: 0 });
    camel(k, x - 1.6, WATER + 0.32, z, 90);
    camel(k, x - 2.6, WATER + 0.32, z, 90);
    // quays with bales
    for (const qz of [-10, 16, 29]) {
      const qx = riverX(qz) - 3.5;
      k.box(1.0, 0.3, 3, { c: BRICK2, x: qx, y: WATER - 0.1, z: qz });
      for (let i = 0; i < 6; i++) k.box(0.26, 0.2 + (i % 3) * 0.07, 0.26, { c: i % 2 ? '#c8b080' : '#8a5a34', x: qx - 0.2 + (i % 2) * 0.3, y: WATER + 0.2, z: qz - 1 + i * 0.36, ry: i * 23 });
      k.at({ x: qx + 0.95, y: WATER - 0.08, z: qz + 0.3 }, () => hull(k, 1.5, null, true));
    }
  }
  add(k, 1.6, 3.2);

  // boats under lateen sails
  const sails = ['#e8d8b4', '#c4553a', '#2f8c8a', '#e0c070', '#e8d8b4'];
  const boats = near ? 9 : 3;
  for (let i = 0; i < boats; i++) {
    const b = c.kit(WOOD);
    hull(b, 1.7, sails[i % sails.length]!, near);
    const m = c.mesh(b, {}, { glow: 2.4 });
    const dir = i % 2 ? 1 : -1;
    const lane = dir * 1.45;
    const span = 84;
    c.tick((t) => {
      const s = (((t - 20) * 0.45 * dir + (i * span) / boats + 12) % span + span) % span;
      let pz = -41 + s;
      // boats wait short of the pontoons and pass to the far side of them
      if (Math.abs(pz - BOATBRIDGE_Z) < 2) pz = BOATBRIDGE_Z + (pz < BOATBRIDGE_Z ? -2 : 2);
      const px = riverX(pz) + lane;
      m.position.set(px, WATER - 0.07 + Math.sin(t * 1.3 + i) * 0.025, pz);
      m.rotation.y = Math.atan2((riverX(pz + 1) - riverX(pz - 1)) * dir, 2 * dir);
    });
  }
}

