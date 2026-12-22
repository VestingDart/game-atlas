/** The castle: an own design. Gate and bridge in the west, great hall above the water, keep and tall tower behind. */
import type { Kit } from '../../engine/kit';
import { COPPER, curtain, DARK, gableRoof, GOLD, lancet, pepper, slit, SLATE, SLATE2, STONE, STONE2, tower, TRIM, WIN, WIN2, wing, WOOD } from './build';

/** Drawn around its own origin on the top of the rock (y = 0), south is +z. */
export function castle(k: Kit, near: boolean): void {
  greatHall(k, near);
  keep(k, near);

  // the tall slender tower, the first thing one sees from anywhere
  tower(k, { x: 8.4, z: -4.6, r: 1.05, h: 10.6, cone: 4.4, near, gallery: true, rows: 9, c: '#cbb58d', roof: SLATE2 });
  pepper(k, 9.45, 7.4, -4.0, 0.36, 2.0, near, SLATE2);
  tower(k, { x: 7.0, z: -5.7, r: 0.5, h: 12.2, cone: 2.4, near, n: 8, rows: 7, roof: SLATE2 });

  // eastern drum
  tower(k, { x: 10.9, z: -1.2, r: 1.35, h: 5.2, cone: 3.0, near, gallery: true });
  tower(k, { x: 9.6, z: 2.8, r: 0.8, h: 4.2, cone: 2.2, near, roof: COPPER });

  // western towers, all of different height
  tower(k, { x: -4.6, z: -4.6, r: 1.35, h: 7.0, cone: 3.4, near, gallery: true });
  tower(k, { x: -3.0, z: -6.4, r: 0.66, h: 10.4, cone: 2.9, near, rows: 8 });
  tower(k, { x: -7.6, z: -4.0, r: 0.95, h: 4.8, cone: 2.5, near, roof: SLATE2 });
  tower(k, { x: -6.2, z: 1.9, r: 0.9, h: 3.8, cone: 0, near });

  // gatehouse where the bridge arrives
  tower(k, { x: -10.1, z: -0.6, r: 0.72, h: 3.5, cone: 1.9, near });
  tower(k, { x: -9.4, z: 1.9, r: 0.72, h: 3.5, cone: 1.9, near });
  k.at({ x: -9.75, z: 0.65, ry: -74 }, () => {
    k.box(1.5, 2.6, 0.9, { c: STONE });
    lancet(k, 0, 0, 0.46, 0.8, 1.5, { c: '#c4742f', glow: 0.55 });
    lancet(k, 0, 1.75, 0.46, 0.25, 0.55, { frame: near });
    gableRoof(k, 1.55, 0.95, 0.85, 2.6, SLATE, near);
  });

  // ranges that tie it together
  wing(k, { x: -1.6, z: -5.6, w: 5.4, d: 2.0, h: 3.4, roofH: 1.6, rows: 3, near });
  wing(k, { x: 4.9, z: -5.2, w: 4.4, d: 1.8, h: 4.2, roofH: 1.5, rows: 3, near, roof: SLATE2 });
  wing(k, { x: -6.9, z: -1.7, ry: 82, w: 4.4, d: 1.8, h: 2.6, roofH: 1.4, rows: 2, near });
  wing(k, { x: 10.0, z: -3.2, ry: 104, w: 2.8, d: 1.6, h: 3.4, roofH: 1.3, near });

  clockTower(k, -1.7, -0.9, near);
  courtyards(k, near);

  curtain(k, [-9.2, 2.4], [-6.6, 2.0], 0, 1.3, near);
  curtain(k, [-5.6, 2.2], [-2.4, 1.5], 0, 1.3, near);
  curtain(k, [-2.4, 1.5], [0.4, 2.6], 0, 1.3, near);
  curtain(k, [-10.3, -1.2], [-8.0, -4.6], 0, 1.4, near);
  curtain(k, [-8, -5.2], [-4.8, -5.8], 0, 1.4, near);
  curtain(k, [-2.6, -7], [3, -7.2], 0, 1.2, near);
  curtain(k, [3, -7.2], [7, -6.6], 0, 1.2, near);
  curtain(k, [9.4, -5], [11.3, -2], 0, 1.3, near);
  curtain(k, [11.4, 0], [10, 2.8], 0, 1.3, near);
}

/** Long hall on the edge of the cliff, seven tall windows towards the lake. */
function greatHall(k: Kit, near: boolean): void {
  const w = 8.4;
  const d = 3.1;
  const h = 3.9;
  k.at({ x: 4.6, z: 2.0 }, () => {
    // undercroft that grows out of the rock
    k.box(w + 0.5, 2.6, d + 0.5, { c: STONE2, y: -2.5 }).box(w + 0.7, 0.14, d + 0.7, { c: TRIM, y: 0.02, ao: 0 });
    if (near) for (let i = 0; i < 9; i++) {
      slit(k, -3.6 + i * 0.9, -0.9, d / 2 + 0.26, 0, 0.18, 0.34, '#e8913c');
      k.box(0.3, 2.3, 0.3, { c: DARK, x: -4.05 + i * 1.01, y: -2.5, z: d / 2 + 0.3, top: 0.7 });
    }
    k.box(w, h, d, { c: '#c3ad86' });
    k.box(w + 0.16, 0.12, d + 0.16, { c: TRIM, y: h - 0.08, ao: 0 });
    gableRoof(k, w, d, 2.5, h, SLATE, near);
    const bays = 7;
    for (let i = 0; i < bays; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / bays;
      for (const s of [1, -1]) lancet(k, x, 0.7, s * (d / 2 + 0.01), 0.56, 2.65, { ry: s > 0 ? 0 : 180, frame: near, c: WIN2 });
    }
    // buttresses with pinnacles
    for (let i = 0; i <= bays; i++) {
      const x = -w / 2 + (i * w) / bays;
      for (const s of [1, -1]) {
        k.box(0.22, 2.3, 0.5, { c: STONE, x, z: s * (d / 2 + 0.17) }).box(0.2, 1.4, 0.3, { c: STONE, x, y: 2.3, z: s * (d / 2 + 0.08) });
        if (near) k.spire(0.13, 0.75, 4, { c: TRIM, x, y: 3.7, z: s * (d / 2 + 0.1) }).box(0.26, 0.08, 0.55, { c: TRIM, x, y: 2.28, z: s * (d / 2 + 0.17), ao: 0 });
      }
    }
    // great windows in both gables
    for (const s of [1, -1]) {
      k.at({ x: (s * w) / 2 + s * 0.1, ry: s * 90 }, () => {
        lancet(k, 0, 0.8, 0.01, 1.5, 3.1, { frame: true, c: WIN2 });
        if (near) {
          for (const x of [-0.38, 0, 0.38]) k.box(0.05, 2.4, 0.13, { c: DARK, x, y: 0.82, ao: 0 });
          for (const y of [1.5, 2.3]) k.box(1.5, 0.05, 0.13, { c: DARK, y, ao: 0 });
          k.lathe([[0.3, 0], [0.3, 0.06]], { c: WIN, x: 0, y: 4.75, z: 0.02, rx: 90, n: 12, glow: 1 }).hoop(0.34, 0.05, { c: TRIM, y: 4.41, z: 0.08, n: 14 });
        }
      });
    }
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) tower(k, { x, z, r: 0.42, h: 5.2, cone: 1.9, near, n: 8, rows: 4 });
    // fleche on the ridge
    k.at({ y: h + 2.45 }, () => {
      k.box(0.62, 0.55, 0.62, { c: STONE }).spire(0.48, 2.4, 8, { c: COPPER, y: 0.55 }).cyl(0.02, 0.025, 0.4, { c: GOLD, y: 2.85, n: 3 });
      if (near) for (const a of [0, 90, 180, 270]) k.at({ ry: a }, () => slit(k, 0, 0.1, 0.315, 0, 0.2, 0.36, WIN2));
    });
    // dormers on the big roof
    if (near) for (const x of [-2.7, -1, 1, 2.7]) k.at({ x, y: h + 0.7, z: 1.25 }, () => {
      k.box(0.34, 0.36, 0.4, { c: STONE }).spire(0.3, 0.45, 4, { c: SLATE, y: 0.36 });
      slit(k, 0, 0.06, 0.21, 0, 0.15, 0.24, WIN2);
    });
  });
}

/** Massive square tower in the middle with four corner turrets and a lantern. */
function keep(k: Kit, near: boolean): void {
  k.at({ x: 2.0, z: -3.0 }, () => {
    const s = 3.6;
    const h = 8.4;
    k.box(s + 0.5, 1.2, s + 0.5, { c: STONE2, y: -0.5 }).box(s, h, s, { c: STONE });
    for (const y of [3.4, 5.9, h - 0.1]) k.box(s + 0.18, 0.11, s + 0.18, { c: TRIM, y, ao: 0 });
    for (const a of [0, 90, 180, 270]) k.at({ ry: a }, () => {
      for (const x of [-0.85, 0, 0.85]) {
        lancet(k, x, 6.35, s / 2 + 0.01, 0.34, 1.25, { frame: near });
        if (near) {
          lancet(k, x, 4.1, s / 2 + 0.01, 0.24, 0.9);
          slit(k, x, 2.2, s / 2 + 0.012, 0, 0.16, 0.42);
        }
      }
      if (near) for (let i = 0; i < 7; i++) k.box(0.26, 0.3, 0.18, { c: STONE, x: -1.35 + i * 0.45, y: h, z: s / 2 - 0.06, ao: 0 });
    });
    for (const x of [-1, 1]) for (const z of [-1, 1]) pepper(k, (x * s) / 2, h - 0.9, (z * s) / 2, 0.46, 2.2, near);
    // lantern storey and spire
    k.cyl(1.15, 1.25, 2.0, { c: '#c3ad86', y: h, n: 8, smooth: false });
    for (let i = 0; i < 8; i++) k.at({ ry: i * 45 + 22.5 }, () => lancet(k, 0, h + 0.5, 1.13, 0.3, 1.15, { c: WIN2, frame: near }));
    k.cyl(1.36, 1.36, 0.12, { c: TRIM, y: h + 1.96, n: 8, smooth: false });
    k.lathe([[1.38, 0], [0.82, 0.9], [0.4, 2.3], [0.02, 4.4]], { c: SLATE, y: h + 2.05, n: 8, smooth: false });
    k.cyl(0.02, 0.035, 0.9, { c: GOLD, y: h + 6.3, n: 4 }).box(0.55, 0.22, 0.03, { c: '#a5392c', x: 0.3, y: h + 6.9, ao: 0 });
  });
}

function clockTower(k: Kit, x: number, z: number, near: boolean): void {
  k.at({ x, z }, () => {
    k.box(1.7, 6.0, 1.7, { c: '#c3ad86' }).box(1.86, 0.12, 1.86, { c: TRIM, y: 4.2, ao: 0 }).box(1.9, 0.14, 1.9, { c: TRIM, y: 6, ao: 0 });
    for (let j = 0; j < 3; j++) slit(k, 0, 0.8 + j * 1.05, 0.86, 0, 0.2, 0.5);
    for (const a of [0, -90]) k.at({ ry: a }, () => {
      k.lathe([[0.56, 0], [0.56, 0.07]], { c: '#fff0c4', y: 5.1, z: 0.84, rx: 90, n: 18, glow: 0.75, ao: 0 });
      k.hoop(0.6, 0.06, { c: GOLD, y: 4.5, z: 0.93, n: 18 });
      k.box(0.05, 0.42, 0.03, { c: WOOD, y: 5.08, z: 0.95, ao: 0 }).box(0.3, 0.055, 0.03, { c: WOOD, x: 0.13, y: 5.08, z: 0.95, ao: 0 });
    });
    k.spire(1.35, 2.8, 4, { c: SLATE, y: 6.12 });
    k.cyl(0.02, 0.03, 0.6, { c: GOLD, y: 8.8, n: 4 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.spire(0.16, 0.9, 4, { c: COPPER, x: a * 0.8, y: 6.1, z: b * 0.8 });
  });
}

/** Cloister walk, lawn, fountain and a golden tree between the western ranges. */
function courtyards(k: Kit, near: boolean): void {
  k.box(4.6, 0.06, 3.6, { c: '#66713a', x: -4.0, z: -0.9, ao: 0 });
  if (!near) return;
  const arcade = (x: number, z: number, len: number, ry: number) =>
    k.at({ x, z, ry }, () => {
      const n = Math.round(len / 0.6);
      for (let i = 0; i <= n; i++) k.box(0.13, 0.85, 0.18, { c: TRIM, x: -len / 2 + (i * len) / n });
      for (let i = 0; i < n; i++) k.hoop(len / n / 2, 0.05, { c: TRIM, x: -len / 2 + ((i + 0.5) * len) / n, y: 0.78, arc: 180, n: 6 });
      k.box(len + 0.2, 0.18, 0.7, { c: STONE, y: 1.08, z: -0.22, ao: 0 }).roof(len + 0.2, 0.35, 0.8, { c: SLATE2, y: 1.26, z: -0.22 });
    });
  arcade(-3.6, -2.9, 4.2, 0);
  arcade(-5.8, -0.8, 3.2, 82);
  k.lathe([[0.55, 0], [0.62, 0.24], [0.5, 0.26]], { c: TRIM, x: -3.9, z: -0.7, n: 12 }).cyl(0.48, 0.48, 0.04, { c: '#5c9aa6', x: -3.9, y: 0.2, z: -0.7, n: 12, glow: 0.2 });
  k.cyl(0.07, 0.1, 0.8, { c: TRIM, x: -3.9, z: -0.7, n: 6 }).ball(0.14, { c: GOLD, x: -3.9, y: 0.75, z: -0.7, n: 8, glow: 0.4 });
  k.cyl(0.08, 0.12, 0.6, { c: WOOD, x: -5.0, z: 0.5, n: 5 });
  k.crown(0.62, { c: '#a35c14', tip: '#e8ae38', x: -5.0, y: 0.45, z: 0.5, seed: 4 });
  for (const [x, z] of [[-2.9, 0.4], [-4.6, -1.8], [-3, -1.9]] as const) k.box(0.05, 0.5, 0.05, { c: WOOD, x, z }).box(0.13, 0.15, 0.13, { c: WIN, x, y: 0.5, z, glow: 1.4, ao: 0 });
}
