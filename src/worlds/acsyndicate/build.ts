/** Victorian and perpendicular gothic parts for London. Everything faces +z unless noted. */
import type { Kit } from '../../engine/kit';

export type P3 = [number, number, number];
export type P2 = [number, number];

export const HONEY = '#c8a46a';
export const HONEY2 = '#a98650';
export const PALE = '#d9c49a';
export const PORTLAND = '#cfc3a8';
export const SOOT = '#4a3c34';
export const LEAD = '#566468';
export const COPPER = '#4f7a6c';
export const BRICK = '#8a4432';
export const IRON = '#2a2628';
export const GOLD = '#dca63c';
export const DARK = '#221d1f';
export const LIT = '#ffb052';
export const CLOCK = '#ffdc8a';

function pinnacle(k: Kit, x: number, y: number, z: number, h: number, c = HONEY): void {
  k.box(h * 0.16, h * 0.42, h * 0.16, { c, x, y, z, ao: 0 });
  k.spire(h * 0.14, h * 0.58, 4, { c: PALE, x, y: y + h * 0.42, z });
}

/** One clock face with ring, ticks and hands, looking towards +z. */
function clock(k: Kit, y: number, z: number, r: number, near: boolean): void {
  k.cyl(r * 1.18, r * 1.18, 0.08, { c: GOLD, y, z, rx: 90, n: near ? 20 : 10, ao: 0, glow: 0.15 });
  k.cyl(r, r, 0.03, { c: CLOCK, y, z: z + 0.08, rx: 90, n: near ? 20 : 10, ao: 0, glow: 1.15 });
  k.box(r * 0.09, r * 0.62, 0.03, { c: DARK, y, z: z + 0.13, ao: 0 });
  k.box(r * 0.74, r * 0.08, 0.03, { c: DARK, x: r * 0.3, y: y - r * 0.04, z: z + 0.13, ao: 0 });
  if (near) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.box(r * 0.08, r * 0.16, 0.02, { c: DARK, x: Math.sin(a) * r * 0.82, y: y + Math.cos(a) * r * 0.82 - r * 0.08, z: z + 0.12, rz: 0, ao: 0 });
  }
}

/** The clock tower, about 19 high. */
export function clockTower(k: Kit, near: boolean): void {
  const w = 2.3;
  const H = 11.2;
  k.box(w + 0.5, 0.8, w + 0.5, { c: HONEY2 });
  k.box(w, H, w, { c: HONEY, ao: 0.2 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.box(0.34, H + 0.3, 0.34, { c: PALE, x: (x * w) / 2, z: (z * w) / 2, ao: 0.2 });
    pinnacle(k, (x * w) / 2, H + 3.4, (z * w) / 2, 1.5);
  }
  for (const ry of [0, 90, 180, 270]) {
    k.at({ ry }, () => {
      if (near) {
        for (let i = -2; i <= 2; i++) k.box(0.07, H - 1.4, 0.07, { c: PALE, x: i * 0.36, y: 0.9, z: w / 2 + 0.02, ao: 0 });
        for (let f = 1; f < 9; f++) {
          k.box(w, 0.09, 0.1, { c: PALE, y: f * 1.22, z: w / 2 + 0.02, ao: 0 });
          for (let i = -1; i <= 2; i++) k.box(0.13, 0.62, 0.03, { c: (f * 3 + i + ry) % 7 === 0 ? LIT : DARK, glow: (f * 3 + i + ry) % 7 === 0 ? 1 : 0, x: i * 0.36 - 0.18, y: f * 1.22 + 0.3, z: w / 2 + 0.01, ao: 0 });
        }
      }
    });
  }
  // the clock stage, a little wider than the shaft
  const c = w + 0.62;
  k.box(c, 3, c, { c: PALE, y: H, ao: 0 });
  k.box(c + 0.24, 0.24, c + 0.24, { c: HONEY2, y: H - 0.05, ao: 0 }).box(c + 0.28, 0.26, c + 0.28, { c: GOLD, y: H + 2.9, ao: 0 });
  for (const ry of [0, 90, 180, 270]) k.at({ ry }, () => clock(k, H + 1.5, c / 2, 1.04, near));
  for (const x of [-1, 1]) for (const z of [-1, 1]) pinnacle(k, (x * c) / 2, H + 3.1, (z * c) / 2, 1.2);
  // belfry and the steep double roof
  k.box(w * 0.92, 1.3, w * 0.92, { c: HONEY, y: H + 3.1, ao: 0 });
  for (const ry of [0, 90, 180, 270]) k.at({ ry }, () => { for (let i = -1; i <= 1; i++) k.box(0.34, 0.9, 0.04, { c: DARK, x: i * 0.55, y: H + 3.3, z: w * 0.47, ao: 0 }); });
  k.lathe([[w * 0.8, 0], [w * 0.36, 1.9]], { c: LEAD, y: H + 4.4, n: 4, ry: 45, smooth: false });
  k.box(w * 0.56, 0.75, w * 0.56, { c: GOLD, y: H + 6.3, ao: 0, glow: 0.2 });
  for (const ry of [0, 90, 180, 270]) k.at({ ry }, () => k.box(0.5, 0.5, 0.04, { c: CLOCK, y: H + 6.42, z: w * 0.285, glow: 0.9, ao: 0 }));
  k.spire(w * 0.44, 2.4, 4, { c: LEAD, y: H + 7.05 });
  k.box(0.08, 0.9, 0.08, { c: GOLD, y: H + 9.2, ao: 0, glow: 0.4 }).ball(0.14, { c: GOLD, y: H + 9.8, n: 6, glow: 0.4 });
}

/** The great square tower at the other end. */
function victoriaTower(k: Kit, near: boolean): void {
  const w = 3.3;
  const H = 12;
  k.box(w, H, w, { c: HONEY, ao: 0.2 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.cyl(0.36, 0.42, H + 1.2, { c: PALE, x: (x * w) / 2, z: (z * w) / 2, n: 8, smooth: false });
    k.cone(0.42, 1.6, { c: LEAD, x: (x * w) / 2, y: H + 1.2, z: (z * w) / 2, n: 8, smooth: false });
    k.box(0.06, 0.6, 0.06, { c: GOLD, x: (x * w) / 2, y: H + 2.7, z: (z * w) / 2, ao: 0, glow: 0.3 });
  }
  for (const y of [3.2, 7.4, H - 0.3]) k.box(w + 0.2, 0.22, w + 0.2, { c: PALE, y, ao: 0 });
  for (const ry of [0, 90, 180, 270]) k.at({ ry }, () => {
    for (const x of [-0.7, 0, 0.7]) {
      k.box(0.4, 3.2, 0.04, { c: DARK, x, y: 3.8, z: w / 2 + 0.005, ao: 0 }).spire(0.26, 0.45, 4, { c: PALE, x, y: 7, z: w / 2 - 0.05 });
      if (near) k.box(0.06, 3.2, 0.03, { c: HONEY2, x, y: 3.8, z: w / 2 + 0.035, ao: 0 });
      k.box(0.34, 1.6, 0.04, { c: x === 0 ? LIT : DARK, glow: x === 0 ? 0.9 : 0, x, y: 8.4, z: w / 2 + 0.005, ao: 0 });
    }
    for (let i = -2; i <= 2; i++) pinnacle(k, i * 0.55, H, w / 2, 0.75);
  });
  k.lathe([[w * 0.62, 0], [0.1, 1.3]], { c: LEAD, y: H, n: 4, ry: 45, smooth: false });
  k.cyl(0.04, 0.05, 2.6, { c: IRON, y: H + 1.1, n: 4 });
  k.box(1.3, 0.75, 0.04, { c: '#2c3c6c', x: 0.68, y: H + 2.9, ao: 0 });
  k.box(1.3, 0.2, 0.05, { c: '#d8ccb4', x: 0.68, y: H + 3.17, ao: 0 }).box(0.24, 0.75, 0.05, { c: '#d8ccb4', x: 0.68, y: H + 2.9, ao: 0 });
  k.box(1.3, 0.09, 0.06, { c: '#a8322a', x: 0.68, y: H + 3.23, ao: 0 }).box(0.11, 0.75, 0.06, { c: '#a8322a', x: 0.68, y: H + 2.9, ao: 0 });
}

/** The houses of parliament: a long river front with both towers. Length runs along x, the clock is at +x. */
export function parliament(k: Kit, near: boolean): void {
  const front = (z: number, len: number, x: number, h: number) => {
    const bays = Math.floor(len / 0.56);
    for (let i = 0; i <= bays; i++) {
      const px = x - len / 2 + (i * len) / bays;
      k.box(0.11, h + 0.15, 0.14, { c: PALE, x: px, z, ao: 0.25 });
      pinnacle(k, px, h + 0.15, z, i % 4 === 0 ? 1.25 : 0.65);
      if (i < bays && near) {
        const mx = px + len / bays / 2;
        for (let f = 0; f < 3; f++) {
          const lit = (i * 5 + f * 2) % 4 !== 0;
          k.box(0.22, h * 0.21, 0.03, { c: lit ? LIT : DARK, glow: lit ? 0.75 : 0, x: mx, y: 0.3 + f * h * 0.3, z, ao: 0 });
        }
        k.box(len / bays, 0.08, 0.08, { c: PALE, x: mx, y: h * 0.38, z, ao: 0 });
      }
    }
    if (!near) k.box(len, h * 0.16, 0.03, { c: LIT, glow: 0.6, x, y: h * 0.4, z, ao: 0 });
  };
  // terrace on the water
  k.box(17.6, 0.55, 6.2, { c: '#8b7a62', x: -0.4 });
  k.at({ y: 0.5 }, () => {
    k.box(12.4, 2.7, 2.4, { c: HONEY, x: -0.2, z: 1.2 });
    k.roof(12.4, 1, 2.5, { c: LEAD, x: -0.2, y: 2.7, z: 1.2 });
    front(2.44, 12.2, -0.2, 2.75);
    // pavilions of the river front
    for (const x of [-4.6, -1.5, 1.5, 4.4]) {
      k.box(1.15, 3.6, 0.7, { c: HONEY, x, z: 2.3 });
      k.lathe([[0.76, 0], [0.18, 0.9]], { c: LEAD, x, y: 3.6, z: 2.3, n: 4, ry: 45, smooth: false });
      for (const e of [-1, 1]) pinnacle(k, x + e * 0.57, 3.55, 2.65, 1.3);
      for (let f = 0; f < 3; f++) k.box(0.55, 0.55, 0.04, { c: LIT, glow: 0.8, x, y: 0.35 + f * 1.05, z: 2.66, ao: 0 });
    }
    // inner courts and the back
    k.box(12, 2.3, 1.5, { c: HONEY2, z: -1.7 });
    k.roof(12, 0.8, 1.6, { c: LEAD, y: 2.3, z: -1.7 });
    front(-2.46, 11.6, -0.2, 2.3);
    for (const x of [-5.4, -3, 2.6, 5]) {
      k.box(1.1, 2.5, 2.6, { c: HONEY, x, z: -0.3 });
      k.roof(2.6, 0.85, 1.2, { c: LEAD, x, y: 2.5, z: -0.3, ry: 90 });
    }
    // central lobby with its spire
    k.cyl(1.1, 1.15, 4.2, { c: HONEY, x: -0.3, z: -0.4, n: 8, smooth: false });
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      pinnacle(k, -0.3 + Math.sin(a) * 1.1, 4.1, -0.4 + Math.cos(a) * 1.1, 1.5);
    }
    k.cone(0.95, 1.6, { c: LEAD, x: -0.3, y: 4.2, z: -0.4, n: 8, smooth: false });
    k.cyl(0.3, 0.34, 1.3, { c: PALE, x: -0.3, y: 5.4, z: -0.4, n: 8 });
    k.cone(0.4, 3, { c: LEAD, x: -0.3, y: 6.7, z: -0.4, n: 8, smooth: false });
    k.box(0.07, 0.7, 0.07, { c: GOLD, x: -0.3, y: 9.6, z: -0.4, ao: 0, glow: 0.4 });
  });
  k.at({ x: -7.5, y: 0.5, z: 0 }, () => victoriaTower(k, near));
  k.at({ x: 7.3, y: 0.5, z: 0.7 }, () => clockTower(k, near));
}

/** Drum, columns, tall dome and golden cross. Returns nothing above `y + 2.9 r`. */
export function dome(k: Kit, y: number, r: number, near: boolean): void {
  const n = near ? 24 : 10;
  const dh = r * 1.15;
  k.cyl(r * 1.05, r * 1.1, r * 0.3, { c: PORTLAND, y, n });
  k.cyl(r * 0.86, r * 0.86, dh, { c: PORTLAND, y: y + r * 0.3, n });
  const cols = near ? 24 : 8;
  k.ring(cols, r * 1.04, (q) => q.cyl(r * 0.05, r * 0.06, dh * 0.82, { c: PALE, y: y + r * 0.3, n: 5, ao: 0 }));
  if (near) k.ring(cols, r * 0.87, (q) => q.box(r * 0.12, dh * 0.5, 0.03, { c: DARK, y: y + r * 0.55, ao: 0 }), 7.5);
  k.cyl(r * 1.13, r * 1.13, r * 0.14, { c: PALE, y: y + r * 0.3 + dh * 0.82, n, ao: 0 });
  const b = y + r * 0.44 + dh * 0.82;
  k.cyl(r * 0.9, r * 0.92, r * 0.34, { c: PORTLAND, y: b, n });
  const prof: P2[] = [];
  const m = near ? 9 : 4;
  for (let i = 0; i <= m; i++) {
    const a = ((i / m) * Math.PI) / 2.18;
    prof.push([Math.cos(a) * r * 0.93, Math.sin(a) * r * 1.2]);
  }
  k.lathe(prof, { c: LEAD, y: b + r * 0.34, n });
  k.ring(near ? 16 : 8, 0, (q) => q.tube(prof.map((p) => [0, b + r * 0.34 + p[1], p[0] * 1.015] as P3), r * 0.03, { c: '#8d9a98', n: 3 }));
  const t = b + r * 0.34 + prof[m]![1];
  k.cyl(r * 0.28, r * 0.3, r * 0.12, { c: GOLD, y: t, n: 10, ao: 0 });
  k.ring(8, r * 0.2, (q) => q.box(r * 0.04, r * 0.42, r * 0.04, { c: PALE, y: t + r * 0.12, ao: 0 }));
  k.cyl(r * 0.13, r * 0.13, r * 0.42, { c: LIT, y: t + r * 0.12, n: 8, glow: 0.8, ao: 0 });
  k.cone(r * 0.26, r * 0.4, { c: LEAD, y: t + r * 0.54, n: 10 });
  k.ball(r * 0.11, { c: GOLD, y: t + r * 0.9, n: 8, glow: 0.35 });
  k.box(r * 0.05, r * 0.4, r * 0.05, { c: GOLD, y: t + r * 1.08, ao: 0, glow: 0.35 }).box(r * 0.22, r * 0.05, r * 0.05, { c: GOLD, y: t + r * 1.32, ao: 0, glow: 0.35 });
}

/** St Paul's: cross plan, two west towers (-x), the great dome. About 13 long. */
export function stPauls(k: Kit, near: boolean): void {
  k.box(14.2, 0.3, 6, { c: '#8f836c' });
  k.at({ y: 0.3 }, () => {
    k.box(11.4, 2.9, 3.2, { c: PORTLAND, x: 0.3 });
    k.box(11.5, 0.22, 3.34, { c: PALE, x: 0.3, y: 2.85, ao: 0 });
    k.roof(11.4, 0.85, 3, { c: LEAD, x: 0.3, y: 3.05 });
    k.box(3.4, 2.9, 7.6, { c: PORTLAND, x: 1 });
    k.box(3.54, 0.22, 7.74, { c: PALE, x: 1, y: 2.85, ao: 0 });
    k.roof(7.6, 0.85, 3.2, { c: LEAD, x: 1, y: 3.05, ry: 90 });
    k.lathe([[1.55, 0], [1.55, 2.9]], { c: PORTLAND, x: 6, n: 10, sweep: 180 });
    k.lathe([[1.6, 0], [0.01, 0.85]], { c: LEAD, x: 6, y: 2.9, n: 10, sweep: 180 });
    for (const s of [1, -1]) {
      k.at({ x: 1, z: s * 3.85, ry: s > 0 ? 0 : 180 }, () => {
        for (let i = 0; i < 6; i++) k.cyl(0.11, 0.13, 2.5, { c: PALE, x: -1.25 + i * 0.5, n: near ? 8 : 4 });
        k.box(3.1, 0.3, 0.5, { c: PALE, y: 2.5 });
        k.extrude([[-1.6, 0], [1.6, 0], [0, 0.95]], 0.3, { c: PORTLAND, y: 2.8, ao: 0 });
      });
      if (near) for (const x of [-4.4, -3.5, -2.6, -1.7, -0.8, 3.6, 4.5, 5.4]) {
        for (let f = 0; f < 2; f++) k.box(0.34, 0.75, 0.04, { c: f === 0 && x > -3 ? LIT : DARK, glow: f === 0 && x > -3 ? 0.9 : 0, x, y: 0.35 + f * 1.35, z: s * 1.61, ao: 0 });
        k.box(0.12, 2.8, 0.1, { c: PALE, x: x + 0.45, z: s * 1.63, ao: 0.2 });
      }
    }
    // the dome over the crossing
    k.box(3.6, 0.9, 3.6, { c: PORTLAND, x: 1, y: 3 });
    k.at({ x: 1 }, () => dome(k, 3.8, 2.1, near));
    // west front: two storeys of columns between two towers
    k.box(1.4, 3.5, 4.8, { c: PORTLAND, x: -5.7 });
    k.at({ x: -6.55, ry: -90 }, () => {
      for (let f = 0; f < 2; f++) {
        for (let i = 0; i < 6; i++) k.cyl(0.1, 0.12, 1.55, { c: PALE, x: -1.25 + i * 0.5, y: f * 1.8, n: near ? 8 : 4 });
        k.box(3, 0.26, 0.4, { c: PALE, y: 1.55 + f * 1.8 });
      }
      k.extrude([[-1.55, 0], [1.55, 0], [0, 0.95]], 0.34, { c: PORTLAND, y: 3.6, ao: 0 });
    });
    for (const s of [1, -1]) {
      k.at({ x: -5.7, z: s * 2.55 }, () => {
        k.box(1.5, 4.4, 1.5, { c: PORTLAND });
        k.box(1.68, 0.2, 1.68, { c: PALE, y: 4.3, ao: 0 });
        k.cyl(0.55, 0.62, 1.3, { c: PORTLAND, y: 4.5, n: 8, smooth: false });
        k.ring(8, 0.66, (q) => q.cyl(0.06, 0.07, 1.1, { c: PALE, y: 4.5, n: 5 }));
        k.cyl(0.75, 0.75, 0.14, { c: PALE, y: 5.7, n: 12, ao: 0 });
        k.lathe([[0.55, 0], [0.45, 0.35], [0.22, 0.55], [0.3, 0.8], [0.08, 1.35]], { c: LEAD, y: 5.84, n: 10 });
        k.ball(0.13, { c: GOLD, y: 7.1, n: 6, glow: 0.3 });
        if (near) k.cyl(0.34, 0.34, 0.05, { c: CLOCK, x: -0.76, y: 3.5, rz: 90, n: 12, glow: 0.8 });
      });
    }
  });
}

/** The old fortress: the white keep with four capped turrets inside two rings of walls. */
export function tower(k: Kit, near: boolean): void {
  const stone = '#b7a98c';
  k.box(10.8, 0.14, 9.4, { c: '#5d5a3a' });
  k.box(4, 3.8, 3.4, { c: '#d6cdb6', y: 0.1 });
  if (near) for (const ry of [0, 90, 180, 270]) k.at({ ry }, () => {
    const half = ry % 180 === 0 ? 1.7 : 2;
    for (let i = -2; i <= 2; i++) {
      for (let f = 0; f < 3; f++) k.box(0.2, 0.42, 0.03, { c: (i + f * 2 + ry) % 5 === 0 ? LIT : DARK, glow: (i + f * 2 + ry) % 5 === 0 ? 1 : 0, x: i * 0.55, y: 0.7 + f * 1.05, z: half + 0.01, ao: 0 });
      k.box(0.28, 0.24, 0.2, { c: '#d6cdb6', x: i * 0.6, y: 3.9, z: half - 0.1, ao: 0 });
    }
  });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.box(0.95, 5.1, 0.95, { c: '#c9bfa6', x: x * 1.95, y: 0.1, z: z * 1.65 });
    k.lathe([[0.55, 0], [0.62, 0.28], [0.45, 0.68], [0.08, 1.05]], { c: LEAD, x: x * 1.95, y: 5.2, z: z * 1.65, n: 8 });
    k.box(0.04, 0.55, 0.04, { c: GOLD, x: x * 1.95, y: 6.2, z: z * 1.65, ao: 0, glow: 0.3 });
    k.box(0.36, 0.2, 0.03, { c: GOLD, x: x * 1.95 + 0.2, y: 6.5, z: z * 1.65, ao: 0 });
  }
  const ring = (a: number, b: number, h: number, t: number) => {
    const p: P2[] = [[-a, -b], [a, -b], [a, b], [-a, b]];
    k.wall(p, h, 0.42, { c: stone, closed: true, merlon: near ? 0.22 : 0 });
    for (let i = 0; i < 4; i++) {
      const [x, z] = p[i]!;
      const [x2, z2] = p[(i + 1) % 4]!;
      for (const [px, pz] of [[x, z], [(x + x2) / 2, (z + z2) / 2]] as const) k.tower(t, h + 0.8, { x: px, z: pz, c: '#a79a80', n: near ? 10 : 6, merlons: near ? 7 : 0 });
    }
  };
  ring(3.7, 3.2, 1.5, 0.55);
  ring(5.2, 4.5, 0.85, 0.45);
  k.box(1.5, 1.7, 0.9, { c: stone, x: -5.2, y: 0.1, z: 2 }).box(0.04, 1, 0.55, { c: DARK, x: -5.96, y: 0.1, z: 2, ao: 0 });
}

/** A buckingham-like palace front with forecourt. */
export function palace(k: Kit, near: boolean): void {
  const c = '#cdbd9a';
  k.box(11, 2.5, 2, { c, z: -1.4 });
  for (const x of [-5.4, 5.4]) k.box(1.8, 2.5, 4.4, { c, x, z: -0.4 });
  const cornice = (w: number, d: number, x: number, z: number) => {
    k.box(w + 0.16, 0.16, d + 0.16, { c: PALE, x, y: 2.45, z, ao: 0 });
    k.roof(w - 0.3, 0.45, d - 0.3, { c: LEAD, x, y: 2.6, z, hip: 0.2 });
  };
  cornice(11, 2, 0, -1.4);
  for (const x of [-5.4, 5.4]) cornice(1.8, 4.4, x, -0.4);
  for (const x of [-3.9, 0, 3.9]) {
    k.box(2.1, 2.9, 0.6, { c, x, z: -0.35 });
    for (let i = 0; i < 6; i++) k.cyl(0.08, 0.09, 1.7, { c: PALE, x: x - 0.9 + i * 0.36, y: 0.75, z: 0.02, n: near ? 7 : 4 });
    k.extrude([[-1.15, 0], [1.15, 0], [0, 0.6]], 0.55, { c: PALE, x, y: 2.9, z: -0.3, ao: 0 });
  }
  if (near) {
    for (let i = 0; i < 26; i++) for (let f = 0; f < 3; f++) {
      const x = -5 + i * 0.4;
      const bay = Math.abs(x) < 1 || Math.abs(Math.abs(x) - 3.9) < 1;
      const lit = (i * 3 + f) % 5 === 0;
      k.box(0.18, 0.4, 0.03, { c: lit ? LIT : DARK, glow: lit ? 1 : 0, x, y: 0.25 + f * 0.75, z: bay ? -0.04 : -0.39, ao: 0 });
    }
    // railings, gates and the memorial mound
    for (let i = 0; i <= 56; i++) {
      const x = -6 + i * 0.214;
      if (Math.abs(x) < 0.7) continue;
      k.box(0.04, 0.55, 0.04, { c: IRON, x, z: 3.1, ao: 0 });
    }
    k.box(12, 0.05, 0.05, { c: GOLD, y: 0.5, z: 3.1, ao: 0 });
    for (const x of [-0.75, 0.75]) k.box(0.28, 0.95, 0.28, { c: PALE, x, z: 3.1 }).ball(0.13, { c: GOLD, x, y: 0.95, z: 3.1, n: 6 });
    for (let i = 0; i < 14; i++) k.box(0.1, 0.2, 0.08, { c: '#a8322a', x: -3.25 + i * 0.5, z: 1.8, ao: 0 }).ball(0.07, { c: IRON, x: -3.25 + i * 0.5, y: 0.2, z: 1.8, n: 4 });
  }
  k.cyl(0.04, 0.04, 1.4, { c: IRON, y: 3.2, z: -1.4, n: 4 }).box(0.7, 0.42, 0.03, { c: '#8a2a2a', x: 0.37, y: 4.15, z: -1.4, ao: 0 });
}

/** Nelson on his column, four lions, two basins. */
export function trafalgar(k: Kit, near: boolean): void {
  k.box(1.7, 0.4, 1.7, { c: '#8f836c' }).box(1, 0.9, 1, { c: PORTLAND, y: 0.4 });
  k.cyl(0.24, 0.34, 5.6, { c: PORTLAND, y: 1.3, n: near ? 10 : 6, smooth: false });
  k.box(0.75, 0.3, 0.75, { c: COPPER, y: 6.9, ao: 0 });
  k.box(0.22, 0.75, 0.2, { c: SOOT, y: 7.2, top: 0.7 }).ball(0.13, { c: SOOT, y: 7.92, n: 6 }).box(0.42, 0.07, 0.12, { c: SOOT, y: 8.14, ao: 0 });
  for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) {
    k.box(0.45, 0.32, 0.85, { c: '#857a66', x, z });
    k.box(0.3, 0.24, 0.6, { c: IRON, x, y: 0.32, z }).ball(0.19, { c: IRON, x, y: 0.42, z: z + Math.sign(z) * 0.3, n: 6 });
  }
  for (const x of [-2.6, 2.6]) k.cyl(0.8, 0.86, 0.22, { c: PORTLAND, x, z: 0.3, n: near ? 14 : 8 }).cyl(0.68, 0.68, 0.03, { c: '#4a6468', x, y: 0.21, z: 0.3, n: near ? 14 : 8 }).cyl(0.03, 0.06, 0.8, { c: '#cfd8d8', x, y: 0.22, z: 0.3, n: 5, glow: 0.3 });
}
