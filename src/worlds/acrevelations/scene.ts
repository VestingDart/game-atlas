import { polyDist } from './geom';
import type { Kit, P3 } from '../../engine/kit';
import { sailship } from '../../engine/models';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { BRICK, DARK, GOLD, LEAD, LEAD2, ROSE, ROSE2, STONE, STONE2, TILE, WIN, WOOD, coarse, dome, glider, halfDome, houses, lateen, minaret, ottomanMosque, ringWindows } from './build';
import { AQUEDUCT, ARSENAL, ASIA, BAZAAR, BEYAZIT, CHAIN, CISTERNS, FATIH, GALATA, GALATATOWER, KAPPA, PENINSULA, SOPHIA, TOPKAPI, WALL, type P2 } from './shape';

const COPPER_SAILS = ['#e2cdb0', '#c97b4a', '#b4573c', '#dcbf9a', '#8c4a5a'];

/** x of the land walls at a given z */
function wallX(z: number): number {
  for (let i = 1; i < WALL.length; i++) {
    const a = WALL[i - 1]!;
    const b = WALL[i]!;
    if (z <= b[1]) return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (z - a[1]) / (b[1] - a[1])));
  }
  return WALL[WALL.length - 1]![0];
}

/** The Great Church with its four minarets. Front (+z) is the southern flank. */
function sophia(k: Kit, near: boolean): void {
  k.box(12.4, 0.3, 10.6, { c: STONE2 });
  k.at({ y: 0.3 }, () => {
    // aisles and galleries
    k.box(8.4, 2.3, 7.8, { c: ROSE });
    k.box(8.6, 0.16, 8.0, { c: STONE, y: 2.3, ao: 0 });
    k.box(8.2, 0.24, 7.6, { c: LEAD, y: 2.44, top: 0.94, ao: 0 });
    // the nave rising out of them
    k.box(5.7, 4.5, 5.9, { c: ROSE2 });
    k.box(5.9, 0.18, 6.1, { c: STONE, y: 4.5, ao: 0 });
    for (const s of [1, -1]) {
      // great south and north arches with their rows of windows
      const arch: [number, number][] = [[-2.35, 0]];
      for (let i = 0; i <= 12; i++) arch.push([-Math.cos((i / 12) * Math.PI) * 2.35, Math.sin((i / 12) * Math.PI) * 2.15]);
      k.at({ y: 3.5, z: s * 3.0 }, () => {
        k.extrude(arch.slice(1), 0.2, { c: ROSE2, ao: 0.1 });
        k.hoop(2.38, 0.17, { arc: 180, c: LEAD, y: 0.02, z: s * 0.05, n: 16 });
        if (near) {
          for (let i = -3; i <= 3; i++) k.box(0.26, 0.55, 0.05, { c: WIN, glow: 0.9, x: i * 0.52, y: 0.2, z: s * 0.12, ao: 0 });
          for (let i = -2; i <= 2; i++) k.box(0.24, 0.42, 0.05, { c: WIN, glow: 0.9, x: i * 0.52, y: 0.98, z: s * 0.12, ao: 0 });
        }
      });
      // the four heavy buttresses
      for (const x of [-2.95, 2.95]) {
        k.box(1.0, 4.7, 1.7, { c: ROSE, x, z: s * 3.75, top: 0.9 });
        k.roof(1.7, 0.6, 0.98, { c: LEAD, x, y: 4.7, z: s * 3.72, ry: 90, hip: 0.3 });
        if (near) k.windows(0.6, 3.4, 1, 3, { y: 0.8, x, z: s * 4.62, ry: s > 0 ? 0 : 180, size: 0.2 });
      }
      if (near) {
        k.windows(4.2, 1.9, 8, 2, { y: 0.28, z: s * 3.92, ry: s > 0 ? 0 : 180, size: 0.2 });
        for (const x of [-1.5, 0, 1.5]) dome(k, x, 2.5, s * 3.5, 0.45, { n: 10, finial: false });
      }
    }
    // the great dome on its drum
    k.cyl(3.05, 3.2, 0.5, { c: STONE, y: 4.62, n: 24 });
    k.cyl(2.8, 2.8, 0.75, { c: ROSE2, y: 5.1, n: 24 });
    ringWindows(k, 0, 5.2, 0, 2.84, near ? 28 : 12, 0.25, 0.46);
    k.cyl(3.0, 2.92, 0.14, { c: STONE, y: 5.84, n: 24 });
    dome(k, 0, 5.96, 0, 2.92, { h: 2.15, n: 28, ribs: near ? 24 : 0, c: '#77718c', finial: false });
    k.cyl(0.07, 0.12, 0.9, { c: GOLD, y: 8.05, n: 6, glow: 0.5 }).ball(0.17, { c: GOLD, y: 8.6, n: 8, glow: 0.5 }).hoop(0.18, 0.035, { c: GOLD, arc: 250, y: 9.0, glow: 0.7 });
    // half domes east and west, with their smaller niches
    for (const [s, ry] of [[1, 0], [-1, 180]] as const) {
      k.lathe([[2.75, 0], [2.75, 1.0]], { x: s * 2.85, y: 3.0, n: 16, sweep: 180, ry, c: ROSE2, open: true });
      halfDome(k, s * 2.85, 4.05, 0, 2.72, 1.75, ry, 18);
      if (near) for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) / 9) * Math.PI;
        k.box(0.22, 0.4, 0.05, { c: WIN, glow: 0.9, x: s * (2.85 + Math.sin(a) * 2.78), y: 3.35, z: Math.cos(a) * 2.78, ry: s * ((a * 180) / Math.PI), ao: 0 });
      }
      for (const z of [-2.2, 2.2]) {
        k.cyl(1.2, 1.2, 0.8, { c: ROSE, x: s * 4.1, y: 2.3, z, n: 14 });
        dome(k, s * 4.1, 3.1, z, 1.2, { h: 0.8, n: 14, finial: false });
      }
    }
    // narthex to the west, apse to the east
    k.box(1.5, 2.7, 8.6, { c: ROSE2, x: -4.85 }).roof(8.8, 0.6, 1.7, { c: LEAD, x: -4.85, y: 2.7, ry: 90, hip: 0.15 });
    k.cyl(1.35, 1.35, 3.0, { c: ROSE, x: 4.55, n: 10, smooth: false });
    dome(k, 4.55, 3.0, 0, 1.4, { h: 0.9, n: 12 });
    if (near) k.windows(1.0, 1.6, 2, 2, { x: 5.9, y: 0.8, ry: 90, size: 0.24 });
  });
  // four minarets, one of them of red brick
  for (const [x, z, c, h] of [[5.7, 4.9, BRICK, 13.4], [-5.7, 4.9, STONE, 13.8], [5.7, -4.9, STONE, 13.8], [-5.7, -4.9, STONE, 13.4]] as const) minaret(k, x, z, h, 0.36, { c, near });
}

function galataTower(k: Kit, near: boolean): void {
  k.lathe([[1.85, 0], [1.6, 0.5], [1.45, 6.0]], { c: STONE, n: 18, smooth: true });
  for (const y of [2.2, 4.1]) k.lathe([[1.6 - y * 0.02, y], [1.6 - y * 0.02, y + 0.16]], { c: STONE2, n: 18, open: true });
  k.lathe([[1.45, 5.75], [1.85, 6.2], [1.85, 6.4]], { c: STONE2, n: 18 });
  k.cyl(1.4, 1.4, 1.1, { c: STONE, y: 6.4, n: 18 });
  ringWindows(k, 0, 6.6, 0, 1.43, near ? 14 : 8, 0.3, 0.6);
  k.lathe([[1.75, 7.5], [1.75, 7.64]], { c: STONE2, n: 18 });
  k.cone(1.72, 3.1, { c: '#57506e', y: 7.64, n: 18, smooth: true });
  k.cyl(0.04, 0.07, 0.8, { c: GOLD, y: 10.6, n: 5, glow: 0.5 }).ball(0.13, { c: GOLD, y: 11.2, n: 7, glow: 0.6 });
  if (near) for (let i = 0; i < 8; i++) {
    const a = i * 137;
    const r = (a * Math.PI) / 180;
    const y = 0.9 + i * 0.6;
    k.box(0.16, 0.34, 0.06, { c: WIN, glow: 1, x: Math.sin(r) * (1.6 - y * 0.025), y, z: Math.cos(r) * (1.6 - y * 0.025), ry: a, ao: 0 });
  }
}

/** Triple land wall: moat, breastwork, outer wall and the tall inner wall with its towers. */
function landWalls(ctx: WorldCtx): void {
  const k = ctx.kit(STONE);
  const gates = [-8, 4, 25];
  const step = ctx.near ? 1.3 : 4;
  let i = 0;
  for (let z = -18.2; z < 32.2; z += step, i++) {
    const zm = z + step / 2;
    const ry = (-Math.atan2(step, wallX(z + step) - wallX(z)) * 180) / Math.PI;
    const gate = gates.some((g) => Math.abs(zm - g) < step / 2 + 0.01);
    for (const [off, h, th, tw, c] of [[0, 1.6, 0.5, 1.0, STONE], [-1.35, 0.85, 0.3, 0.62, STONE2], [-2.0, 0.3, 0.16, 0, STONE2]] as const) {
      if (!ctx.near && off < -1.5) continue;
      const x = wallX(zm) + off;
      const y = ctx.h(x, zm) - 0.15;
      if (gate) continue;
      k.box(Math.hypot(step, wallX(z + step) - wallX(z)) + 0.1, h, th, { c, x, y, z: zm, ry });
      // the band of red brick every Byzantine wall has
      k.box(step + 0.12, 0.09, th + 0.03, { c: BRICK, x, y: y + h * 0.6, z: zm, ry, ao: 0 });
      if (ctx.near) for (const m of [-0.3, 0.3]) k.box(0.2, 0.2, th, { c, x, y: y + h, z: zm + m, ry, ao: 0 });
      if (tw && i % 2 === (off < -1 ? 1 : 0)) {
        const th2 = h * 1.62;
        k.box(tw, th2, tw, { c, x: x - 0.12, y, z, ry, top: 0.94 });
        k.box(tw * 1.08, 0.12, tw * 1.08, { c: BRICK, x: x - 0.12, y: y + th2 * 0.62, z, ry, ao: 0 });
        if (ctx.near) {
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(tw * 0.28, 0.22, tw * 0.28, { c, x: x - 0.12 + sx * tw * 0.33, y: y + th2, z: z + sz * tw * 0.33, ao: 0 });
          if (off === 0) k.box(0.04, 0.22, 0.16, { c: WIN, glow: 0.8, x: x - 0.12 - tw * 0.5, y: y + th2 * 0.72, z, ao: 0 });
        }
      }
    }
  }
  for (const g of gates) {
    const x = wallX(g);
    const y = ctx.h(x, g) - 0.15;
    for (const s of [1, -1]) {
      k.box(1.3, 3.1, 0.9, { c: STONE, x, y, z: g + s * 1.0, top: 0.94 });
      k.box(1.4, 0.14, 1.0, { c: BRICK, x, y: y + 1.9, z: g + s * 1.0, ao: 0 });
      for (const m of [-0.4, 0.4]) k.box(0.3, 0.26, 0.3, { c: STONE, x: x + m, y: y + 3.1, z: g + s * 1.0, ao: 0 });
    }
    k.box(0.6, 0.8, 1.3, { c: STONE, x, y: y + 1.5, z: g });
  }
  ctx.mesh(k, {}, { glow: 2.5 });
}

/** Low walls with towers along the shores. */
function seaWalls(ctx: WorldCtx): void {
  const k = ctx.kit(STONE2);
  const run = (poly: P2[], keep: (x: number, z: number) => boolean) => {
    let n = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = Math.max(1, Math.round(len / 1.6));
      let nx = -(b[1] - a[1]) / len;
      let nz = (b[0] - a[0]) / len;
      if (polyDist((a[0] + b[0]) / 2 + nx, (a[1] + b[1]) / 2 + nz, poly) < 0) {
        nx = -nx;
        nz = -nz;
      }
      const ry = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      for (let j = 0; j < m; j++, n++) {
        const t = (j + 0.5) / m;
        const x = a[0] + (b[0] - a[0]) * t + nx * 0.85;
        const z = a[1] + (b[1] - a[1]) * t + nz * 0.85;
        if (!keep(x, z) || !ctx.dry(x, z)) continue;
        const y = ctx.h(x, z) - 0.3;
        k.box(len / m + 0.12, 0.85, 0.26, { x, y, z, ry });
        for (const s of [-0.4, 0.4]) k.box(0.2, 0.14, 0.26, { x: x + ((b[0] - a[0]) / len) * s, y: y + 0.85, z: z + ((b[1] - a[1]) / len) * s, ry, ao: 0 });
        if (n % 3 === 0) k.box(0.55, 1.35, 0.55, { c: STONE, x, y, z, ry }).box(0.62, 0.1, 0.62, { c: BRICK, x, y: y + 1.35, z, ry, ao: 0 });
      }
    }
  };
  run(PENINSULA, (x, z) => x > wallX(z) + 0.5 && x < 46);
  run(GALATA, (x, z) => x > -6 && z < -16 && z > -40);
  ctx.mesh(k);
}

function aqueduct(ctx: WorldCtx): void {
  const [a, b] = AQUEDUCT;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = 11;
  const bay = len / n;
  let top = 0;
  for (let i = 0; i <= n; i++) top = Math.max(top, ctx.h(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n));
  top += 3.6;
  const k = ctx.kit('#cfae8c');
  const arch = (w: number, h: number, pier: number): [number, number][] => {
    const s = w - pier;
    const rad = Math.min(s / 2, h * 0.7);
    const p: [number, number][] = [[-w / 2, 0], [-s / 2, 0], [-s / 2, h - 0.18 - rad]];
    for (let q = 1; q < 8; q++) p.push([(-Math.cos((q / 8) * Math.PI) * s) / 2, h - 0.18 - rad + Math.sin((q / 8) * Math.PI) * rad]);
    p.push([s / 2, h - 0.18 - rad], [s / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]);
    return p;
  };
  k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }, () => {
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (i + 0.5) * bay;
      const t = (i + 0.5) / n;
      const g = ctx.h(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) - 0.3;
      const low = top - 1.5 - g;
      k.extrude(arch(bay, low, bay * 0.3), 0.75, { x, y: g });
      k.box(bay + 0.04, 0.16, 0.9, { c: BRICK, x, y: top - 1.5, ao: 0 });
      for (const s of [-0.25, 0.25]) k.extrude(arch(bay / 2, 1.2, bay * 0.14), 0.6, { x: x + s * bay, y: top - 1.34 });
      k.box(bay + 0.04, 0.2, 0.74, { c: STONE, x, y: top - 0.14, ao: 0 });
    }
    for (const s of [1, -1]) k.box(0.9, 3.4, 1.1, { x: (s * len) / 2, y: top - 3.4, top: 0.92 });
  });
  ctx.mesh(k);
}

/** The covered bazaar: a whole field of little domes. */
function bazaar(ctx: WorldCtx): void {
  const k = ctx.kit('#c2a184');
  const g = ctx.h(BAZAAR[0], BAZAAR[1]);
  const r = mulberry(99);
  k.box(9.4, 0.5, 7.2, { c: '#9a7d69', y: -0.45 });
  const nx = 10;
  const nz = 8;
  const cell = 0.9;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = (i - (nx - 1) / 2) * cell;
      const z = (j - (nz - 1) / 2) * cell;
      const street = i === 4 || j === 3;
      if (street) {
        k.box(cell, 1.15, cell * 0.78, { c: '#caa98a', x, z });
        k.roof(cell, 0.36, cell * 0.92, { c: TILE, x, y: 1.15, z, ry: i === 4 ? 90 : 0 });
        k.box(0.2, 0.14, 0.2, { c: WIN, glow: 1.1, x, y: 1.45, z, ao: 0 });
      } else {
        const h = 0.72 + r() * 0.18;
        k.box(cell * 0.96, h, cell * 0.96, { c: ['#c2a184', '#b39079', '#d0b293'][Math.floor(r() * 3)], x, z });
        dome(k, x, h, z, 0.38, { n: 9, finial: false, c: r() > 0.7 ? '#9a5f50' : LEAD2 });
        if ((i + j) % 2 === 0) k.box(0.09, 0.12, 0.09, { c: WIN, glow: 1, x, y: h + 0.26, z, ao: 0 });
      }
    }
  for (const s of [1, -1]) {
    k.box(1.1, 1.8, 0.5, { c: STONE, x: -0.45, z: s * 3.75 }).box(0.45, 0.9, 0.55, { c: WIN, glow: 0.7, x: -0.45, z: s * 3.75, ao: 0 });
    if (ctx.near) for (let i = 0; i < 9; i++) k.box(0.55, 0.05, 0.42, { c: ['#a63f46', '#d08a3c', '#5f3f74', '#cbb089'][i % 4], x: -4.2 + i * 1.05, y: 0.5, z: s * 4.05, rx: s * 22, ao: 0 });
  }
  ctx.mesh(k, { x: BAZAAR[0], y: g, z: BAZAAR[1] }, { glow: 2.6 });
}

function topkapi(ctx: WorldCtx): void {
  const k = ctx.kit('#dcc6a8');
  const g = ctx.h(TOPKAPI[0], TOPKAPI[1]);
  k.wall([[-3.3, -2.6], [1.4, -3.0], [3.6, -0.4], [3.0, 1.8], [-0.4, 3.0], [-3.3, 2.4]], 0.7, 0.3, { closed: true, c: STONE, merlon: 0.18 });
  for (const [x, z] of [[-3.3, -2.6], [1.4, -3], [3.6, -0.4], [3, 1.8], [-0.4, 3]] as const) k.tower(0.34, 1.2, { x, z, c: STONE, n: 8, roof: 0.55, roofC: LEAD });
  // kiosks with wide, low roofs
  const kiosk = (x: number, z: number, w: number, d: number, h: number) => {
    k.box(w, h, d, { x, z });
    k.roof(w * 1.4, 0.34, d * 1.5, { c: LEAD, x, y: h, z, hip: 0.55 });
    dome(k, x, h + 0.2, z, Math.min(w, d) * 0.28, { n: 9 });
    if (ctx.near) k.windows(w * 0.85, h * 0.6, Math.round(w * 3), 1, { x, y: h * 0.2, z: z + d / 2 + 0.01, size: 0.13 });
  };
  kiosk(-1.7, -1.3, 1.6, 0.9, 0.8);
  kiosk(0.7, -1.6, 1.0, 1.0, 1.0);
  kiosk(2.0, 0.3, 0.9, 1.3, 0.85);
  kiosk(-2.0, 1.1, 1.1, 1.2, 0.7);
  kiosk(0.5, 1.6, 1.8, 0.8, 0.75);
  // the tower of justice
  k.box(0.72, 3.2, 0.72, { x: -0.4, z: -0.3 }).box(0.9, 0.16, 0.9, { c: STONE2, x: -0.4, y: 3.2, z: -0.3, ao: 0 }).box(0.6, 0.7, 0.6, { x: -0.4, y: 3.36, z: -0.3 }).spire(0.6, 1.4, 8, { c: LEAD, x: -0.4, y: 4.06, z: -0.3 }).spire(0.05, 0.5, 4, { c: GOLD, x: -0.4, y: 5.4, z: -0.3, glow: 0.6 });
  if (ctx.near) k.windows(0.5, 0.4, 2, 1, { x: -0.4, y: 3.5, z: 0.02 });
  ctx.mesh(k, { x: TOPKAPI[0], y: g - 0.1, z: TOPKAPI[1] }, { glow: 2.6 });
}

/** The Ottoman shipyard: open sheds on the Golden Horn, two of them on fire. */
function arsenal(ctx: WorldCtx): void {
  const k = ctx.kit(WOOD);
  const dir: P2 = [0.91, 0.41];
  const ry = -24;
  for (let i = 0; i < 6; i++) {
    const s = (i - 2.5) * 1.75;
    const x = ARSENAL[0] + dir[0] * s;
    const z = ARSENAL[1] + dir[1] * s + 0.4;
    const burnt = i === 1 || i === 4;
    k.at({ x, y: ctx.h(x, z) - 0.2, z, ry }, () => {
      for (const sx of [-0.66, 0.66]) for (let j = 0; j < 4; j++) k.box(0.18, 1.15, 0.18, { c: STONE, x: sx, z: -1.4 + j * 0.95 });
      if (!burnt) k.roof(3.4, 0.75, 1.62, { c: i % 2 ? TILE : '#8d4436', y: 1.15, ry: 90 });
      else for (let j = 0; j < 4; j++) for (const sx of [-1, 1]) k.beam([sx * 0.75, 1.15, -1.4 + j * 0.95], [0, 1.85, -1.4 + j * 0.95], 0.1, { c: DARK });
      // a hull on the slip, ribs still open
      k.box(0.5, 0.3, 2.6, { c: '#7a5440', y: 0.15, z: 0.3, top: 1.3 });
      if (ctx.near) for (let j = 0; j < 6; j++) for (const sx of [-1, 1]) k.beam([sx * 0.3, 0.45, -0.7 + j * 0.42], [sx * 0.46, 0.85, -0.7 + j * 0.42], 0.06, { c: '#a5764e' });
    });
    if (burnt) {
      ctx.fire({ x, z: z + 0.2, y: 0.5, size: 1.0 });
      ctx.fire({ x: x + 0.4, z: z - 0.9, y: 1.0, size: 0.6 });
      ctx.plume({ x, z: z - 0.4, y: 1.8, ground: true, color: '#3d2f3c', hot: '#c5603a', n: ctx.near ? 26 : 10, height: 8, size: [0.6, 3.0], drift: [4, 1], alpha: 0.6 });
    }
  }
  ctx.mesh(k);
}

/** The great chain across the mouth of the Golden Horn. */
function chain(ctx: WorldCtx): void {
  const [a, b] = CHAIN;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  const k = ctx.kit('#3a3038');
  const n = Math.round(len / (ctx.near ? 0.74 : 1.6));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    const sag = 0.16 + Math.abs(Math.sin(t * Math.PI * 4)) * -0.06 + (Math.abs(t - 0.5) > 0.44 ? (Math.abs(t - 0.5) - 0.44) * 16 : 0);
    k.at({ x, y: sag, z, ry: ang + 90 }, () => k.hoop(0.44, 0.13, { n: ctx.near ? 10 : 5, c: i % 2 ? '#d08a52' : '#8a6a62', glow: 0.12, rx: i % 2 ? 90 : 12, y: i % 2 ? 0.2 : -0.14, z: i % 2 ? -0.44 : 0 }));
    if (ctx.near && i % 6 === 3) k.cyl(0.34, 0.34, 0.8, { c: WOOD, x, y: -0.12, z, rz: 90, ry: ang + 90, n: 8 });
  }
  for (const [p, s] of [[a, 1], [b, -1]] as const) {
    const x = p[0];
    const z = p[1] + s * 0.9;
    k.tower(1.1, 3.8, { x, y: Math.max(0, ctx.h(x, z)) - 0.3, z, c: STONE, n: 10, merlons: 8 });
    k.box(0.2, 0.34, 0.06, { c: WIN, glow: 1, x, y: ctx.h(x, z) + 2.2, z: z + 1.13, ao: 0 });
  }
  ctx.mesh(k, {}, { glow: 2.4, gloss: 0.15 });
}

/** Open cisterns: columns standing in a pit, lit from below. */
function cisterns(ctx: WorldCtx): void {
  const k = ctx.kit(STONE2);
  for (const [x, z] of CISTERNS) {
    const y = ctx.h(x, z) - 0.05;
    k.at({ x, y, z }, () => {
      k.box(3.0, 0.1, 2.3, { c: '#ff7a2c', glow: 0.75, y: 0.05, ao: 0 });
      for (const s of [1, -1]) {
        k.box(3.35, 0.75, 0.22, { x: 0, z: s * 1.22, y: -0.1 });
        k.box(0.22, 0.75, 2.3, { x: s * 1.56, y: -0.1 });
      }
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          const px = -1.05 + i * 0.7;
          const pz = -0.7 + j * 0.7;
          k.cyl(0.09, 0.11, 0.8, { c: '#d9b490', x: px, z: pz, n: 7 }).box(0.3, 0.1, 0.3, { c: '#d9b490', x: px, y: 0.8, z: pz, ao: 0 });
        }
      for (let j = 0; j < 3; j++) k.box(2.5, 0.12, 0.16, { c: STONE, y: 0.9, z: -0.7 + j * 0.7, ao: 0 });
    });
    ctx.glow({ x, y: y + 0.8, z, color: '#ff8a34', size: 4.2, power: 0.5, pulse: 0.3 });
  }
  ctx.mesh(k, {}, { glow: 2.2, flicker: 0.35 });
}

/** A piece of Cappadocia: a fluted hill of tuff riddled with torchlit caves, fairy chimneys on top and around its foot. */
function cappadocia(ctx: WorldCtx): void {
  const [cx, cz] = KAPPA;
  const k = ctx.kit('#c9a98a');
  const r = mulberry(17);
  // the wall from the foot to the rim: how wide, how high (below the shelf in units, above it as a share of the rim)
  const PROFILE = [[1.34, -0.7], [1.26, 0.06], [1.08, 0.14], [1.03, 0.26], [1.0, 0.45], [0.98, 0.64], [0.95, 0.84], [0.9, 0.95], [0.8, 1]] as const;
  const BANDS = ['#8d6f68', '#a98d72', '#a37c6c', '#cfae8e', '#b58b72', '#d9bc9c', '#c29a7e', '#e0c6a6'];
  const rim = (a: number): number => 3.7 + Math.sin(a * 2 + 1) * 0.4 + Math.sin(a * 7) * 0.22;
  const wall = (a: number, i: number, push = 0): P3 => {
    const [w, h] = PROFILE[i]!;
    // rain has cut grooves: round ribs, sharp valleys, strongest half way up
    const rib = Math.abs(Math.sin(a * 13 + Math.sin(a * 4) * 1.7)) ** 0.7 * 0.12 * Math.sin((i / 8) * Math.PI);
    const s = w * (1 + Math.sin(a * 3 + 0.6) * 0.07 + Math.sin(a * 5 - 1.1) * 0.045) + rib + push;
    return [Math.cos(a) * 7 * s, i < 2 ? h : h * rim(a), Math.sin(a) * 4.6 * s];
  };
  const n = ctx.near ? 150 : 24;
  const turn = (i: number): number => (i / n) * Math.PI * 2;
  for (let b = 0; b < BANDS.length; b++) {
    const pts: P3[] = [];
    for (let i = 0; i < n; i++) {
      const [p, q, u, v] = [wall(turn(i), b), wall(turn(i + 1), b), wall(turn(i), b + 1), wall(turn(i + 1), b + 1)];
      pts.push(p, u, q, q, u, v);
    }
    k.tris(pts, { c: BANDS[b]!, ao: 0.1 });
  }
  const top: P3[] = [];
  for (let i = 0; i < n; i++) {
    const [p, q] = [wall(turn(i), 8), wall(turn(i + 1), 8)];
    const inner = ([x, y, z]: P3): P3 => [x * 0.6, y + 0.22, z * 0.6];
    top.push(p, inner(p), q, q, inner(p), inner(q), inner(p), [0, 4.1, 0], inner(q));
  }
  k.tris(top, { c: '#b3a06c', ao: 0 });

  // caves on three levels, each facing out of the wall
  const arch = (w: number, h: number): [number, number][] => {
    const out: [number, number][] = [[-w / 2, 0], [w / 2, 0]];
    for (let i = 0; i <= 8; i++) out.push([Math.cos((i / 8) * Math.PI) * (w / 2), h - 0.32 + Math.sin((i / 8) * Math.PI) * 0.32]);
    return out;
  };
  const caves: [number, number, number, number][] = [
    [2.62, 3, 0.8, 0.6], [2.28, 3, 1.5, 0.78], [1.82, 3, 1.0, 0.66], [1.4, 3, 1.7, 0.84], [0.94, 3, 1.0, 0.64], [0.55, 3, 0.8, 0.6],
    [2.45, 5, 0.9, 0.6], [2.02, 5, 1.4, 0.72], [1.6, 5, 0.8, 0.6], [1.18, 5, 1.3, 0.72], [0.74, 5, 0.9, 0.6],
    [2.2, 6, 0.6, 0.5], [1.78, 6, 0.7, 0.52], [1.34, 6, 0.6, 0.5], [0.98, 6, 0.6, 0.48],
  ];
  for (const [a, level, w, h] of caves) {
    const [x, y, z] = wall(a, level);
    k.at({ x, y, z, ry: (Math.atan2(Math.cos(a) / 7, Math.sin(a) / 4.6) * 180) / Math.PI }, (k) => {
      k.extrude(arch(w + 0.22, h + 0.14), 0.5, { c: '#8a6558', z: -0.13, y: -0.05 });
      k.extrude(arch(w, h), 0.5, { c: '#ffb062', tip: '#7a2a14', glow: 0.62, z: -0.1, ao: 0 });
      if (!ctx.near) return;
      const posts = Math.round(w * 1.7);
      for (let i = 1; i < posts; i++) k.box(0.1, h - 0.1, 0.1, { c: '#6b473e', x: -w / 2 + (i * w) / posts, z: 0.17, ao: 0 });
      if (w > 1.2) k.box(w + 0.5, 0.08, 0.42, { c: '#7d5b4c', y: -0.1, z: 0.26 });
    });
  }
  if (ctx.near) {
    // stairs from level to level, dovecotes and little windows
    const step = (a: number, i: number): P3 => wall(a, i, 0.05);
    for (const [a, b, i, j] of [[2.5, 2.3, 2, 3], [2.1, 1.98, 3, 5], [1.62, 1.72, 3, 5], [1.08, 1.2, 3, 5], [1.9, 1.8, 5, 6], [1.24, 1.32, 5, 6], [0.7, 0.86, 2, 3], [1.36, 1.5, 6, 8]] as const)
      k.beam(step(a, i), step(b, j), 0.15, { c: '#6b4d44' });
    for (let i = 0; i < 90; i++) {
      const a = 0.35 + r() * 2.5;
      const [x, y, z] = wall(a, 3 + Math.floor(r() * 4), -0.02);
      const big = r() > 0.8;
      k.box(big ? 0.15 : 0.08, big ? 0.2 : 0.09, 0.2, { c: big ? WIN : '#573a36', ...(big && { glow: 0.8 }), x, y: y + 0.1 + r() * 0.2, z, ry: 90 - (a * 180) / Math.PI, ao: 0 });
    }
  }

  // fairy chimneys: soft cones under a cap of hard dark rock
  const chimney = (x: number, y: number, z: number, h: number): void => {
    const w = 0.3 + h * 0.13;
    const lean = (r() - 0.5) * 9;
    k.at({ x, y, z, rz: lean, rx: (r() - 0.5) * 7 }, (k) => {
      k.lathe([[w * 1.55, -0.2], [w * 1.12, h * 0.16], [w * 0.88, h * 0.42], [w * 0.72, h * 0.7], [w * 0.4, h * 0.93]], { c: r() > 0.5 ? '#dcc2a2' : '#c9a88a', tip: '#e6d2b4', n: ctx.near ? 11 : 5, smooth: true });
      k.lathe([[w * 0.46, 0], [w * 0.74, h * 0.04], [w * 0.56, h * 0.14], [0.001, h * 0.27]], { c: '#6a4c50', y: h * 0.9, rz: lean * 1.4, n: ctx.near ? 9 : 5, smooth: true });
      if (ctx.near) {
        k.extrude(arch(0.24, 0.4), 0.2, { c: WIN, glow: 0.9, y: 0.12, z: w * 1.16, ao: 0 });
        if (h > 2.4) k.box(0.13, 0.17, 0.2, { c: DARK, x: 0.05, y: h * 0.46, z: w * 0.76, ao: 0 });
      }
    });
  };
  for (const [x, z, h] of [[-3.9, -0.9, 2.9], [-3.0, -2.3, 2.0], [-2.1, 0.2, 4.0], [-0.7, -2.2, 3.3], [0.3, 0.9, 1.7], [0.9, -1.0, 4.6], [2.3, -2.1, 2.7], [2.8, 0.5, 3.2], [4.1, -0.7, 1.9], [-1.0, 1.7, 1.3], [1.7, 1.8, 1.5]] as const)
    chimney(x, 3.86, z, h);
  for (const [x, z, h] of [[-8.1, 1.6, 2.9], [-7.0, 3.3, 1.9], [-4.6, 5.0, 1.3], [7.9, 1.9, 3.3], [6.6, 3.7, 2.2], [8.8, 0.0, 1.8], [4.4, 5.2, 1.2], [-8.7, -0.8, 1.6]] as const)
    chimney(x, 0.1, z, h);
  if (ctx.near)
    for (const [x, y, z, h] of [[-5.9, 0.1, 4.2, 1.1], [-3.3, 0.1, 5.4, 0.8], [0.4, 0.1, 5.7, 1.0], [2.6, 0.1, 5.5, 0.8], [5.6, 0.1, 4.6, 1.2], [-4.4, 3.85, 0.9, 0.8], [3.9, 3.85, 1.2, 0.9], [-0.2, 3.95, 0.2, 0.8]] as const)
      k.lathe([[0.03, 0], [0.2, h * 0.25], [0.24, h * 0.55], [0.001, h * 1.25]], { c: '#66713a', tip: '#8a8a48', x, y, z, n: 7, smooth: true });
  ctx.mesh(k, { x: cx, z: cz }, { glow: 2.2, flicker: 0.2 });
}

/** On the overview map the city is just a sprinkle of red roofs. */
function farRoofs(ctx: WorldCtx): void {
  const r = mulberry(5);
  const house = ctx.kit('#cfb394');
  house.box(1.3, 0.6, 1.0).roof(1.5, 0.5, 1.2, { c: TILE, y: 0.6 });
  const spots: { x: number; z: number; ry: number; y: number }[] = [];
  for (let i = 0; i < 4000 && spots.length < 110; i++) {
    const x = (r() - 0.5) * 90;
    const z = (r() - 0.5) * 80;
    const town = (polyDist(x, z, PENINSULA) > 1.5 && x > wallX(z) + 2) || (polyDist(x, z, GALATA) > 1.5 && Math.hypot(x - 4, z + 25) < 13);
    if (!town || Math.hypot(x - SOPHIA[0], z - SOPHIA[1]) < 9 || !ctx.dry(x, z)) continue;
    spots.push({ x, z, y: -0.1, ry: r() * 90 });
  }
  ctx.instances(house, spots);
}

/** The city itself: thousands of roofs from six kinds of house. */
function city(ctx: WorldCtx): void {
  const r = mulberry(4711);
  const kits = houses();
  const per: { x: number; z: number; y: number; ry: number; s: number; c: string }[][] = kits.map(() => []);
  const free: [number, number, number][] = [
    [SOPHIA[0], SOPHIA[1], 8.6], [BAZAAR[0] - 2.4, BAZAAR[1], 3.6], [BAZAAR[0] + 2.4, BAZAAR[1], 3.6], [TOPKAPI[0], TOPKAPI[1], 4.2], [FATIH[0], FATIH[1], 3.3], [BEYAZIT[0], BEYAZIT[1], 2.3],
    [GALATATOWER[0], GALATATOWER[1], 2.3], [ARSENAL[0] - 3.6, ARSENAL[1] - 1.2, 2.6], [ARSENAL[0], ARSENAL[1], 2.8], [ARSENAL[0] + 3.6, ARSENAL[1] + 1.8, 2.6], [11, 19.5, 2.6], [43.5, 1, 2.0],
    ...CISTERNS.map(([x, z]) => [x, z, 2.1] as [number, number, number]),
  ];
  const [a, b] = AQUEDUCT;
  const nearAq = (x: number, z: number) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
    return Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[1] - (b[1] - a[1]) * t) < 1.0;
  };
  const tints = ['#ffffff', '#f4e4d8', '#e6d2cc', '#fff0dc', '#d8c6c8'];
  const gap = 0.98;
  for (let gz = -46; gz < 36; gz += gap)
    for (let gx = -46; gx < 46; gx += gap) {
      const x = gx + (r() - 0.5) * 0.3;
      const z = gz + (r() - 0.5) * 0.3;
      const inPen = polyDist(x, z, PENINSULA);
      let p = 0;
      if (inPen > 1.3 && x > wallX(z) + 1.6) p = 0.9 - (x < -28 ? 0.45 : 0);
      else if (z < -17) {
        if (polyDist(x, z, GALATA) > 1.2) p = Math.max(Math.hypot((x - 4) / 15, (z + 25) / 10) < 1 ? 0.85 : 0, Math.hypot((x + 22) / 12, (z + 34) / 5) < 1 ? 0.4 : 0);
      }
      if (x > 36 && polyDist(x, z, ASIA) > 1.2) p = Math.max(Math.hypot((x - 43) / 5, (z - 3) / 9) < 1 ? 0.8 : 0, Math.hypot((x - 43) / 5, (z + 27) / 8) < 1 ? 0.6 : 0);
      if (r() > p) continue;
      if (free.some(([fx, fz, fr]) => Math.hypot(x - fx, z - fz) < fr) || nearAq(x, z) || !ctx.dry(x, z) || ctx.slope(x, z) > 1.1) continue;
      // streets: leave lanes that bend with the hills
      if (Math.abs(Math.sin(x * 0.62 + Math.sin(z * 0.23) * 2.2)) < 0.11 || Math.abs(Math.sin(z * 0.7 + Math.sin(x * 0.19) * 2)) < 0.08) continue;
      const ry = Math.round(Math.sin(x * 0.11 + z * 0.07) * 3) * 14 + (r() > 0.7 ? 90 : 0) + (r() - 0.5) * 14;
      per[Math.floor(r() * kits.length)]!.push({ x, z, y: -0.07, ry, s: 0.9 + r() * 0.32, c: tints[Math.floor(r() * tints.length)]! });
    }
  per.forEach((list, i) => ctx.instances(kits[i]!, list, { glow: 2.6 }));
}

function harbour(ctx: WorldCtx): void {
  const r = mulberry(8);
  // moored along both shores of the Golden Horn and under the sea walls
  const moored: [number, number, number][] = [];
  const along = (from: P2, to: P2, n: number, off: number) => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      moored.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + off + (r() - 0.5) * 0.5, (Math.atan2(to[0] - from[0], to[1] - from[1]) * 180) / Math.PI + (r() - 0.5) * 30]);
    }
  };
  along([-34, -19], [-13, -10], 9, -1.5);
  along([-13, -10], [13, -6], 11, -1.6);
  along([-12, -21.5], [12, -18.5], 9, 1.5);
  along([-10, 28.6], [16, 20.6], 7, 2.0);
  const kinds = [lateen('#e2cdb0'), lateen('#c97b4a'), lateen('#9c4a55', { masts: 2 })];
  kinds.forEach((kit, i) => ctx.instances(kit, moored.filter((_, j) => j % 3 === i).map(([x, z, ry]) => ({ x, z, y: -0.06, ry, s: 0.95 })), {}, true));
  // jetties
  const k = ctx.kit(WOOD);
  for (const [x, z] of [[-27, -17.2], [-18, -13.2], [-7, -9], [2, -7.3], [9, -7]] as const) {
    k.box(0.5, 0.14, 2.6, { x, y: 0.12, z: z - 0.9 });
    for (let j = 0; j < 3; j++) k.cyl(0.08, 0.08, 0.7, { x: x + 0.2, y: -0.4, z: z - 0.2 - j * 0.9, n: 5 });
    k.box(0.14, 0.18, 0.14, { c: WIN, glow: 1.4, x, y: 0.5, z: z - 2.1, ao: 0 });
  }
  ctx.mesh(k, {}, { glow: 3 });
  // under sail
  const run = (s: number, sail: string, path: [number, number][], speed: number, offset: number, big = false) => {
    const m = ctx.mesh(big ? sailship({ s: 5.6, hull: '#452c29', sail, stripe: '#a24a3c' }) : lateen(sail, { masts: 2 }), { s: big ? 1 : s });
    ctx.travel(m, path.map(([x, z]) => [x, -0.05, z] as [number, number, number]), { speed, offset, bob: 0.05 });
  };
  const bos: [number, number][] = [[31, -42], [33, -24], [34, -6], [35, 12], [36.5, 25], [36.5, 36], [27, 42], [13, 41], [12.8, 32], [20, 24.4], [28, 21], [32.4, 12], [30, -12], [27, -30]];
  run(2.1, COPPER_SAILS[1]!, bos, 1.0, 0);
  run(1.7, COPPER_SAILS[0]!, bos, 1.0, 0.27);
  run(1.5, COPPER_SAILS[2]!, bos, 1.0, 0.71);
  run(1, COPPER_SAILS[0]!, bos, 0.9, 0.5, true);
  const horn: [number, number][] = [[-34, -25], [-20, -18.5], [-6, -12], [8, -11], [11, -14], [0, -15], [-14, -19], [-27, -24.5]];
  run(1.15, COPPER_SAILS[3]!, horn, 0.6, 0.1);
  run(1.0, COPPER_SAILS[4]!, horn, 0.6, 0.6);
  const marmara: [number, number][] = [[-36, 40], [-18, 38], [0, 35], [10, 39], [-4, 43], [-26, 45]];
  run(1.9, COPPER_SAILS[1]!, marmara, 0.8, 0.15);
  run(1.6, COPPER_SAILS[0]!, marmara, 0.8, 0.65);
  run(1, COPPER_SAILS[3]!, marmara, 0.7, 0.4, true);
  // a burning galley adrift in the Golden Horn
  ctx.mesh(lateen('#3a2a2c', { hull: '#2b1c1c' }), { x: -16, y: -0.14, z: -16.5, ry: 66, rz: 9, s: 1.3 });
  ctx.fire({ x: -16.2, z: -16.5, y: 0.5, size: 0.8 });
  ctx.plume({ x: -16.2, z: -16.5, y: 1.2, color: '#3d2f3c', n: 14, height: 5, size: [0.4, 2.0], drift: [3, 1], alpha: 0.5 });
}

const build: SceneBuilder = (ctx) => {
  coarse(!ctx.near);
  const at = (x: number, z: number) => ({ x, z, y: ctx.h(x, z) - 0.1 });

  const s = ctx.kit(STONE);
  sophia(s, ctx.near);
  ctx.mesh(s, { ...at(SOPHIA[0], SOPHIA[1]), s: 1.2, ry: -6 }, { glow: 2.6 });

  const g = ctx.kit(STONE);
  galataTower(g, ctx.near);
  ctx.mesh(g, { ...at(GALATATOWER[0], GALATATOWER[1]), s: 1.05 }, { glow: 2.6 });

  for (const [p, size, n] of [[FATIH, 1.15, 2], [BEYAZIT, 0.75, 2], [[43.5, 1] as P2, 0.62, 2]] as const) {
    const m = ctx.kit(STONE);
    ottomanMosque(m, size, ctx.near, n);
    ctx.mesh(m, at(p[0], p[1]), { glow: 2.6 });
  }

  landWalls(ctx);
  aqueduct(ctx);
  topkapi(ctx);
  arsenal(ctx);
  chain(ctx);
  cappadocia(ctx);

  if (!ctx.near) {
    farRoofs(ctx);
    return;
  }
  seaWalls(ctx);
  bazaar(ctx);
  cisterns(ctx);
  city(ctx);
  harbour(ctx);

  // Hippodrome with its obelisk and columns, south of the Great Church
  {
    const k = ctx.kit(STONE);
    k.box(4.6, 0.14, 2.1, { c: '#b59579' });
    k.box(2.6, 0.22, 0.34, { c: STONE2, y: 0.14 });
    k.box(0.3, 0.3, 0.3, { x: -1, y: 0.3 }).box(0.24, 2.4, 0.24, { c: '#d39a80', x: -1, y: 0.6, top: 0.7 }).spire(0.13, 0.26, 4, { c: GOLD, x: -1, y: 3.0, ry: 45, glow: 0.4 });
    k.box(0.22, 1.7, 0.22, { c: STONE, x: 1, y: 0.36, top: 0.7 });
    k.tube([[0.1, 0.36, 0], [0.18, 0.7, 0.08], [0.02, 1.0, 0], [0.14, 1.3, -0.04]], 0.07, { c: '#5f8070', n: 5 });
    for (let i = 0; i < 9; i++) k.cyl(0.08, 0.09, 0.8, { c: '#d9c3a8', x: -2.2 + i * 0.55, z: 1.2, y: 0, n: 7 }).box(0.24, 0.1, 0.24, { c: '#d9c3a8', x: -2.2 + i * 0.55, z: 1.2, y: 0.8 });
    ctx.mesh(k, at(11, 19), { glow: 2 });
  }

  // fountain and tombs in the court of the Great Church
  {
    const k = ctx.kit(STONE);
    for (const [x, z, q] of [[-7.6, 3.2, 1], [-7.8, -0.6, 0.8]] as const) {
      k.cyl(0.62 * q, 0.62 * q, 0.7 * q, { x, z, n: 8, smooth: false });
      dome(k, x, 0.7 * q, z, 0.64 * q, { n: 8 });
    }
    k.cyl(0.8, 0.85, 0.25, { x: 0, z: 7.0, n: 8 }).cyl(0.6, 0.6, 0.05, { c: '#5f8f9c', x: 0, z: 7, y: 0.25, n: 8 });
    for (let i = 0; i < 8; i++) k.box(0.07, 0.7, 0.07, { x: Math.sin(i * 0.785) * 0.7, z: 7 + Math.cos(i * 0.785) * 0.7, y: 0.25 });
    k.spire(1.05, 0.55, 8, { c: LEAD, x: 0, z: 7, y: 0.95 });
    ctx.mesh(k, at(SOPHIA[0], SOPHIA[1]));
  }

  // Üsküdar landing and Maiden's Tower on its rock
  {
    const k = ctx.kit(STONE);
    k.rock(0.9, { c: '#6e5c5a', y: -0.45, squash: 0.45 });
    k.box(1.1, 0.5, 1.1, { y: 0.1 }).cyl(0.34, 0.4, 1.5, { y: 0.6, n: 8 }).cyl(0.46, 0.46, 0.14, { y: 2.1, n: 8, c: STONE2 }).spire(0.42, 0.8, 8, { c: LEAD, y: 2.24 });
    k.box(0.16, 0.24, 0.05, { c: WIN, glow: 1.5, y: 1.6, z: 0.38, ao: 0 });
    ctx.mesh(k, { x: 34, z: 9 }, { glow: 3 });
  }

  ctx.plant('cypress', { n: 650, size: [0.7, 1.4], area: (x, z) => (polyDist(x, z, PENINSULA) > 1 || polyDist(x, z, GALATA) > 1 ? (Math.hypot(x - SOPHIA[0], z - SOPHIA[1]) < 7.6 || (Math.abs(x - BAZAAR[0]) < 5 && Math.abs(z - BAZAAR[1]) < 4) ? 0 : 1) : 0.25) });
  // cypress grove of the sultan's gardens
  ctx.plant('cypress', { n: 110, seed: 3, size: [0.8, 1.5], area: (x, z) => (Math.hypot(x - 20.5, z - 14) < 4.5 || Math.hypot(x - 22, z + 1.5) < 3 ? 1 : 0) });
  ctx.plant('broad', { mask: 'wood', n: 2600, size: [0.5, 1.0], tint: ['#c9c6b4', '#e2d2b0', '#b8b4b4'] });
  ctx.plant('pine', { mask: 'wood', n: 900, seed: 2, size: [0.5, 1.0], tint: ['#cfc0c0'] });
  ctx.plant('olive', { mask: 'garden', n: 700, size: [0.5, 0.9] });

  for (const [i, path] of ([[[-4, 14, 16], [12, 16, 20], [22, 13, 6], [8, 15, -8], [-8, 13, 2]], [[2, 12, -28], [-12, 11, -18], [-22, 12, -2], [-6, 13, -6]]] as [number, number, number][][]).entries()) {
    const m = ctx.mesh(glider(), { s: 1.3 });
    ctx.travel(m, path, { speed: 1.6 + i * 0.3, bank: 0.6, bob: 0.2 });
  }
  ctx.birds({ x: 18, y: 7, z: -10, n: 26, r: 11, size: 0.34, color: '#efe2da' });
  ctx.birds({ x: -6, y: 11, z: 10, n: 14, r: 9, size: 0.3, color: '#38303c' });
  ctx.weather({ kind: 'embers', amount: 0.35, x: -19, z: -26, reach: 12, height: 9 });
  ctx.clouds({ y: 17, n: 5, reach: 72, alpha: 0.24, color: '#e8b8b0', hole: 0.65 });
};
export default build;
