/** Gothic, baroque and palace parts for revolutionary Paris. Everything faces +z unless noted. */
import type { Kit } from '../../engine/kit';

export type P3 = [number, number, number];
export type P2 = [number, number];

export const STONE = '#e2d3ac';
export const STONE2 = '#c4b18b';
export const PALE = '#e6dabc';
export const SHADE = '#8d7f66';
export const LEAD = '#6f8089';
export const SLATE = '#55647c';
export const SLATE2 = '#6b7890';
export const GOLD = '#e2b04a';
export const DARK = '#2c2a30';
export const LIT = '#ffc166';
export const RED = '#c03027';
export const BLUE = '#2b4a8c';
export const WHITE = '#e8e2d2';

/** Outline of a pointed arch window, width w, total height h, standing on y = 0. */
function lancetShape(w: number, h: number): P2[] {
  const a = w / 2;
  const s = h - w * 0.85;
  return [[-a, 0], [a, 0], [a, s], [a * 0.75, s + w * 0.45], [0, h], [-a * 0.75, s + w * 0.45], [-a, s]];
}

/** Pointed window on a wall that faces the direction ry, just proud of it. */
export function lancet(k: Kit, x: number, y: number, z: number, w: number, h: number, ry: number, o: { lit?: boolean; frame?: boolean; c?: string } = {}): void {
  k.at({ x, y, z, ry }, () => {
    if (o.frame !== false) k.extrude(lancetShape(w * 1.34, h * 1.1), 0.05, { c: PALE, y: -h * 0.04, z: 0.005, ao: 0 });
    k.extrude(lancetShape(w, h), 0.05, { c: o.c ?? (o.lit ? LIT : DARK), glow: o.lit ? 0.85 : 0, z: 0.025, ao: 0 });
    if (w > 0.3) k.box(w * 0.07, h * 0.72, 0.02, { c: STONE2, z: 0.055, ao: 0 });
  });
}

/** Rose window: stone ring, coloured glass, spokes. */
export function rose(k: Kit, x: number, y: number, z: number, r: number, ry: number, near: boolean): void {
  k.at({ x, y, z, ry }, () => {
    const n = near ? 16 : 8;
    k.cyl(r * 1.16, r * 1.16, 0.08, { c: PALE, rx: 90, n, smooth: false, ao: 0 });
    k.cyl(r, r, 0.04, { c: '#6b4a86', z: 0.075, rx: 90, n, glow: 0.45, ao: 0 });
    k.cyl(r * 0.55, r * 0.55, 0.02, { c: '#e08a3a', z: 0.11, rx: 90, n, glow: 0.7, ao: 0 });
    if (near) {
      for (let i = 0; i < 12; i++) k.box(r * 0.055, r, 0.04, { c: PALE, z: 0.13, rz: i * 30, ao: 0 });
      k.hoop(r * 0.55, r * 0.05, { c: PALE, z: 0.14, y: -r * 0.55, n: 16 });
    }
    k.cyl(r * 0.16, r * 0.16, 0.04, { c: PALE, z: 0.13, rx: 90, n: 8, ao: 0 });
  });
}

/** Little stone spike with a cap. */
export function pinnacle(k: Kit, x: number, y: number, z: number, h: number): void {
  k.box(h * 0.2, h * 0.45, h * 0.2, { c: STONE, x, y, z, ao: 0 });
  k.spire(h * 0.17, h * 0.55, 4, { c: PALE, x, y: y + h * 0.45, z });
}

/** Flying buttress: pier at distance d from the wall in direction ry, arch up to the wall. */
function flyer(k: Kit, x: number, z: number, ry: number, d: number, wallY: number, near: boolean): void {
  k.at({ x, z, ry }, () => {
    k.box(0.24, 2.7, 0.5, { c: STONE2, z: d, top: 0.9 });
    pinnacle(k, 0, 2.65, d + 0.08, near ? 1.05 : 0.8);
    const arch: P3[] = [];
    const m = near ? 6 : 2;
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      arch.push([0, 2.5 + (wallY - 2.5) * Math.sin((t * Math.PI) / 2), d * (1 - t)]);
    }
    k.tube(arch, 0.1, { c: PALE, n: 4 });
    if (near) k.beam([0, 2.1, d], [0, wallY - 0.6, 0.05], 0.1, { c: STONE });
  });
}

/** The cathedral: two west towers, rose windows, flying buttresses, a thin spire. About 14 long, west is -x. */
export function notreDame(k: Kit, near: boolean): void {
  const nave = 2.6; // width of the high nave
  const aisle = 4.6;
  const H = 4.6;
  // steps and terrace
  k.box(14.6, 0.22, 6.2, { c: '#a99a7c', x: 0.1 });
  k.at({ y: 0.22 }, () => {
    // aisles
    k.box(9.8, 2.1, aisle, { c: STONE, x: 0 });
    for (const s of [1, -1]) {
      k.face(s > 0
        ? [[-4.9, 2.1, aisle / 2], [4.9, 2.1, aisle / 2], [4.9, 2.6, nave / 2], [-4.9, 2.6, nave / 2]]
        : [[4.9, 2.1, -aisle / 2], [-4.9, 2.1, -aisle / 2], [-4.9, 2.6, -nave / 2], [4.9, 2.6, -nave / 2]], { c: LEAD, ao: 0 });
      k.box(9.8, 0.12, 0.14, { c: PALE, y: 2.05, z: (s * aisle) / 2, ao: 0 });
    }
    // high nave and its steep lead roof
    k.box(10.4, H, nave, { c: STONE, x: 0.3 });
    for (const s of [1, -1]) k.box(10.4, 0.16, 0.14, { c: PALE, x: 0.3, y: H - 0.06, z: (s * nave) / 2, ao: 0 });
    k.roof(10.3, 1.9, nave + 0.1, { c: LEAD, x: 0.3, y: H });
    k.box(10.3, 0.09, 0.09, { c: GOLD, x: 0.3, y: H + 1.87, ao: 0, glow: 0.15 });
    // transept
    const tx = 1.1;
    k.box(2.1, H, 5.6, { c: STONE, x: tx });
    k.roof(5.6, 1.9, 2.2, { c: LEAD, x: tx, y: H, ry: 90 });
    for (const s of [1, -1]) {
      k.at({ x: tx, z: s * 2.8, ry: s > 0 ? 0 : 180 }, () => {
        k.extrude([[-1.05, 0], [1.05, 0], [0, 1.95]], 0.14, { c: PALE, y: H, ao: 0 });
        rose(k, 0, 3.3, 0.02, 0.78, 0, near);
        lancet(k, 0, 0, 0.02, 0.6, 1.5, 0, { lit: true });
        for (const e of [-1, 1]) {
          k.box(0.26, H + 0.4, 0.26, { c: STONE2, x: e * 1.05, ao: 0.2 });
          pinnacle(k, e * 1.05, H + 0.4, 0, 1.2);
        }
        if (near) for (let i = -2; i <= 2; i++) lancet(k, i * 0.34, 1.75, 0.02, 0.2, 0.55, 0);
        pinnacle(k, 0, H + 1.9, 0, 0.8);
      });
    }
    // windows and flyers along the nave
    const bays = [-3.5, -2.3, -1.1, 3.3, 4.5];
    for (const s of [1, -1]) {
      const ry = s > 0 ? 0 : 180;
      for (const x of bays) {
        lancet(k, x, 2.8, (s * nave) / 2, 0.52, 1.45, ry, { lit: near && (x * 3 + s) % 2 > 0 });
        lancet(k, x, 0.35, (s * aisle) / 2, 0.5, 1.4, ry, { lit: x > -2 && x < 4 });
      }
      for (const x of [-4.1, -2.9, -1.7, -0.3, 2.6, 3.9, 5.1]) flyer(k, x, (s * nave) / 2, ry, 1.9, 4.2, near);
    }
    // the round east end with its crown of buttresses
    const ex = 5.4;
    k.lathe([[aisle / 2, 0], [aisle / 2, 2.1], [nave / 2, 2.55]], { c: STONE, x: ex, n: near ? 12 : 8, sweep: 180, smooth: false });
    k.lathe([[nave / 2, 0], [nave / 2, H]], { c: STONE, x: ex, n: near ? 10 : 6, sweep: 180, smooth: false });
    k.lathe([[nave / 2 + 0.06, 0], [0.01, 1.9]], { c: LEAD, x: ex, y: H, n: near ? 10 : 6, sweep: 180, smooth: false });
    for (let i = 0; i < 5; i++) {
      const a = 18 + i * 36;
      const rad = (a * Math.PI) / 180;
      flyer(k, ex + Math.sin(rad) * (nave / 2), Math.cos(rad) * (nave / 2), a, 1.85, 4.1, near);
      const b = a * 1;
      lancet(k, ex + Math.sin((b * Math.PI) / 180) * (nave / 2 - 0.02), 2.8, Math.cos((b * Math.PI) / 180) * (nave / 2 - 0.02), 0.4, 1.35, b, { lit: true });
    }
    // the crossing spire
    k.at({ x: tx, y: H + 1.7 }, () => {
      k.cyl(0.36, 0.5, 0.7, { c: LEAD, n: 8, smooth: false });
      k.ring(8, 0.34, (q) => q.box(0.07, 0.65, 0.07, { c: PALE, y: 0.65, ao: 0 }));
      k.cyl(0.4, 0.4, 0.12, { c: PALE, y: 1.3, n: 8, ao: 0 });
      k.cone(0.34, 4.4, { c: LEAD, y: 1.4, n: 8, smooth: false });
      if (near) for (let i = 0; i < 6; i++) k.ring(4, 0.33 - i * 0.045, (q) => q.box(0.05, 0.14, 0.05, { c: GOLD, y: 1.9 + i * 0.55, ao: 0 }));
      k.box(0.05, 0.6, 0.05, { c: GOLD, y: 5.7, ao: 0, glow: 0.5 }).box(0.3, 0.05, 0.05, { c: GOLD, y: 6, ao: 0, glow: 0.5 });
    });
    // the west front with its towers
    const fx = -5.6;
    const TH = 9;
    k.box(1.6, 6.1, 4.9, { c: STONE, x: fx });
    for (const s of [1, -1]) {
      const z = s * 1.6;
      k.box(1.9, TH, 1.75, { c: STONE, x: fx, z, ao: 0.2 });
      // corner buttresses
      for (const ex2 of [-1, 1])
        for (const ez of [-1, 1]) {
          k.box(0.24, TH, 0.24, { c: PALE, x: fx + ex2 * 0.92, z: z + ez * 0.85, ao: 0.25 });
          pinnacle(k, fx + ex2 * 0.92, TH + 0.2, z + ez * 0.85, near ? 1.15 : 0.9);
        }
      k.box(2.2, 0.22, 2.05, { c: PALE, x: fx, y: TH - 0.05, z, ao: 0 });
      // tall belfry openings on all four sides
      for (const e of [-0.34, 0.34]) {
        lancet(k, fx - 0.95, 6.25, z + e, 0.4, 2.35, -90);
        lancet(k, fx + 0.95, 6.25, z + e, 0.4, 2.35, 90);
        lancet(k, fx + e, 6.25, z + s * 0.875, 0.4, 2.35, s > 0 ? 0 : 180);
      }
      lancet(k, fx - 0.95, 3.35, z, 0.5, 1.6, -90, { lit: near });
    }
    // bands across the whole front
    for (const [y, h] of [[2.55, 0.34], [5.55, 0.3], [6.1, 0.14]] as const) k.box(2.14, h, 5.2, { c: PALE, x: fx, y, ao: 0 });
    // gallery of kings and the open arcade above the rose
    if (near) {
      for (let i = 0; i < 18; i++) {
        const z = -2.35 + i * 0.277;
        k.box(0.06, 0.26, 0.1, { c: SHADE, x: fx - 1.08, y: 2.6, z, ao: 0 });
        k.box(0.08, 0.6, 0.07, { c: PALE, x: fx - 1.06, y: 5.85, z, ao: 0 });
      }
    }
    rose(k, fx - 0.82, 4.4, 0, 0.82, -90, near);
    // three deep portals
    for (const z of [-1.6, 0, 1.6]) {
      const w = z === 0 ? 1.15 : 0.95;
      k.at({ x: fx - 0.83, z, ry: -90 }, () => {
        const h = z === 0 ? 2.35 : 2.1;
        k.extrude(lancetShape(w * 1.3, h * 1.14), 0.1, { c: PALE, z: 0.02, ao: 0 });
        k.extrude(lancetShape(w, h), 0.1, { c: SHADE, z: 0.07, ao: 0 });
        k.extrude(lancetShape(w * 0.66, h * 0.76), 0.08, { c: '#c4803a', z: 0.11, glow: 0.35, ao: 0 });
      });
    }
  });
}

/** The royal chapel: all window, one steep roof, a gilded needle. */
export function sainteChapelle(k: Kit, near: boolean): void {
  k.box(2.6, 2.5, 1, { c: STONE });
  k.roof(2.65, 1.2, 1.1, { c: SLATE, y: 2.5 });
  for (let i = 0; i < 4; i++) {
    for (const s of [1, -1]) {
      const x = -0.95 + i * 0.64;
      lancet(k, x, 0.55, s * 0.5, 0.36, 1.8, s > 0 ? 0 : 180, { c: i % 2 ? '#6d4a9a' : '#3f64a8', frame: near });
      pinnacle(k, x - 0.32, 2.45, s * 0.55, 0.65);
    }
  }
  k.lathe([[0.5, 0], [0.5, 2.5]], { c: STONE, x: 1.3, n: 8, sweep: 180, smooth: false });
  k.cone(0.54, 1.2, { c: SLATE, x: 1.3, y: 2.5, n: 8, smooth: false });
  rose(k, -1.34, 1.8, 0, 0.36, -90, near);
  k.cone(0.14, 2.1, { c: GOLD, x: 0.3, y: 3.5, n: 6, glow: 0.3 });
}

/** A palace wing: stone storeys, rows of windows, slate mansard. Runs along x. */
export function wing(k: Kit, len: number, d: number, h: number, near: boolean, o: { dormers?: boolean; wall?: string } = {}): void {
  k.box(len, h, d, { c: o.wall ?? PALE });
  k.box(len + 0.06, 0.09, d + 0.06, { c: STONE2, y: h * 0.5, ao: 0 }).box(len + 0.1, 0.11, d + 0.1, { c: PALE, y: h - 0.02, ao: 0 });
  const a = len / 2;
  const b = d / 2;
  const top = h + 0.09;
  const rh = d * 0.5;
  const lo: P3[] = [[-a, top, b], [a, top, b], [a, top, -b], [-a, top, -b]];
  const hi: P3[] = [[-a + 0.14, top + rh, b - 0.3], [a - 0.14, top + rh, b - 0.3], [a - 0.14, top + rh, -b + 0.3], [-a + 0.14, top + rh, -b + 0.3]];
  for (let i = 0; i < 4; i++) k.face([lo[i]!, lo[(i + 1) % 4]!, hi[(i + 1) % 4]!, hi[i]!], { c: SLATE, ao: 0 });
  k.roof(len - 0.28, d * 0.18, d - 0.6, { c: SLATE2, y: top + rh, hip: 0.15 });
  if (!near) return;
  const n = Math.floor(len / 0.34);
  for (let i = 0; i < n; i++) {
    const x = -a + ((i + 0.5) * len) / n;
    for (const s of [1, -1]) {
      for (let f = 0; f < 2; f++) {
        const lit = (i * 5 + f * 3 + (s > 0 ? 0 : 2)) % 7 === 0;
        k.box(0.13, h * 0.3, 0.02, { c: lit ? LIT : DARK, glow: lit ? 1 : 0, x, y: h * (0.12 + f * 0.5), z: s * (b + 0.01), ao: 0 });
      }
      if (o.dormers !== false && i % 2 === 0) k.box(0.15, 0.2, 0.14, { c: PALE, x, y: top + 0.04, z: s * (b - 0.1), ao: 0 }).roof(0.19, 0.09, 0.2, { c: SLATE2, x, y: top + 0.24, z: s * (b - 0.09), ry: 90 });
    }
    if (i % 5 === 2) k.box(0.1, 0.34, 0.22, { c: STONE2, x, y: top + rh - 0.05, ao: 0 });
  }
}

/** Square pavilion with a tall four-sided dome roof. */
export function pavilion(k: Kit, x: number, z: number, w: number, h: number, near: boolean, ry = 0): void {
  k.at({ x, z, ry }, () => {
    k.box(w, h, w, { c: PALE });
    k.box(w + 0.14, 0.14, w + 0.14, { c: STONE2, y: h - 0.04, ao: 0 });
    const q = w * 0.7;
    k.lathe([[q, 0], [q * 0.92, w * 0.34], [q * 0.66, w * 0.62], [q * 0.3, w * 0.76]], { c: SLATE, y: h + 0.1, n: 4, ry: 45, smooth: false });
    k.box(w * 0.34, 0.16, w * 0.34, { c: GOLD, y: h + 0.1 + w * 0.76, ao: 0 });
    k.spire(w * 0.12, w * 0.3, 4, { c: SLATE2, y: h + 0.26 + w * 0.76 });
    if (!near) return;
    for (const s of [0, 90, 180, 270])
      k.at({ ry: s }, () => {
        for (let f = 0; f < 3; f++) for (const e of [-0.24, 0.24]) k.box(0.15, h * 0.2, 0.03, { c: (f + s / 90) % 3 === 0 ? LIT : DARK, glow: (f + s / 90) % 3 === 0 ? 1 : 0, x: e * w, y: h * (0.08 + f * 0.31), z: w / 2 + 0.005, ao: 0 });
        k.extrude([[-w * 0.24, 0], [w * 0.24, 0], [0, w * 0.2]], 0.1, { c: PALE, y: h + 0.1, z: w / 2 - 0.02, ao: 0 });
      });
  });
}

/** Drum with columns, ribbed dome, lantern. The radius is that of the drum; returns the height of the tip. */
export function dome(k: Kit, y: number, r: number, o: { near: boolean; shell: string; rib: string; drum?: number; tall?: number; gold?: boolean }): number {
  const dh = o.drum ?? r * 1.1;
  const t = o.tall ?? 1.15;
  const n = o.near ? 20 : 10;
  k.cyl(r * 0.92, r * 0.92, dh, { c: STONE, y, n });
  k.cyl(r * 1.16, r * 1.16, dh * 0.1, { c: PALE, y, n, ao: 0 }).cyl(r * 1.14, r * 1.14, dh * 0.14, { c: PALE, y: y + dh * 0.86, n, ao: 0 });
  const cols = o.near ? 16 : 8;
  k.ring(cols, r * 1.04, (q) => q.cyl(r * 0.06, r * 0.07, dh * 0.78, { c: PALE, y: y + dh * 0.1, n: 5, ao: 0 }));
  if (o.near) k.ring(cols, r * 0.93, (q) => q.box(r * 0.17, dh * 0.5, 0.03, { c: DARK, y: y + dh * 0.22, ao: 0 }), 180 / cols);
  k.cyl(r * 0.92, r, r * 0.3, { c: PALE, y: y + dh, n, ao: 0 });
  const b = y + dh + r * 0.3;
  const prof: P2[] = [];
  const m = o.near ? 8 : 4;
  for (let i = 0; i <= m; i++) {
    const a = ((i / m) * Math.PI) / 2.15;
    prof.push([Math.cos(a) * r * 0.98, Math.sin(a) * r * t]);
  }
  k.lathe(prof, { c: o.shell, y: b, n });
  k.ring(o.near ? 12 : 6, 0, (q) => q.tube(prof.map((p) => [0, b + p[1], p[0] * 1.015] as P3), r * 0.035, { c: o.rib, n: 3 }));
  const top = b + prof[m]![1];
  const lr = prof[m]![0];
  k.cyl(lr * 1.15, lr * 1.15, r * 0.1, { c: o.rib, y: top, n: 8, ao: 0 });
  k.ring(8, lr * 0.85, (q) => q.box(lr * 0.16, r * 0.45, lr * 0.16, { c: o.gold ? GOLD : PALE, y: top + r * 0.1, ao: 0, glow: o.gold ? 0.25 : 0 }));
  k.cyl(lr * 0.55, lr * 0.55, r * 0.45, { c: LIT, y: top + r * 0.1, n: 8, glow: 0.7, ao: 0 });
  k.cone(lr * 1.1, r * 0.75, { c: o.rib, y: top + r * 0.55, n: 8 });
  const tip = top + r * 1.3;
  k.box(r * 0.05, r * 0.55, r * 0.05, { c: GOLD, y: tip - r * 0.1, ao: 0, glow: 0.4 }).box(r * 0.26, r * 0.05, r * 0.05, { c: GOLD, y: tip + r * 0.2, ao: 0, glow: 0.4 });
  return tip + r * 0.45;
}

/** Temple front: columns under a triangular gable, facing +z. */
export function portico(k: Kit, w: number, h: number, cols: number, near: boolean): void {
  k.box(w + 0.3, 0.2, 1.3, { c: STONE2 });
  for (let i = 0; i < cols; i++) k.cyl(0.13, 0.16, h, { c: PALE, x: -w / 2 + (i * w) / (cols - 1), y: 0.2, z: 0.4, n: near ? 8 : 4 });
  k.box(w + 0.3, 0.3, 1.2, { c: PALE, y: h + 0.2, ao: 0 });
  k.extrude([[-w / 2 - 0.2, 0], [w / 2 + 0.2, 0], [0, w * 0.22]], 1.1, { c: STONE, y: h + 0.5, ao: 0 });
  for (const s of [1, -1]) k.beam([(s * w) / 2 + s * 0.24, h + 0.5, 0.56], [0, h + 0.56 + w * 0.22, 0.56], 0.11, { c: PALE });
}

/** Blue, white, red. The pole stands at x = 0, the cloth flies towards +x. */
export function flag(k: Kit, x: number, y: number, z: number, s = 1, pole = 1.2): void {
  k.at({ x, y, z, s }, () => {
    k.cyl(0.028, 0.035, pole, { c: DARK, n: 4 });
    k.ball(0.055, { c: GOLD, y: pole - 0.02, n: 6, glow: 0.3 });
    cloth(k, pole);
  });
}
export function cloth(k: Kit, pole: number): void {
  [BLUE, WHITE, RED].forEach((c, i) => {
    const x0 = 0.02 + i * 0.22;
    const x1 = x0 + 0.22;
    const w = (x: number) => Math.sin(x * 8) * 0.05;
    const y = pole - 0.42;
    const q: P3[] = [[x0, y - x0 * 0.1, w(x0)], [x1, y - x1 * 0.1, w(x1)], [x1, y + 0.4 - x1 * 0.1, w(x1)], [x0, y + 0.4 - x0 * 0.1, w(x0)]];
    k.face(q, { c, ao: 0, glow: 0.12 }).face([...q].reverse(), { c, ao: 0, glow: 0.12 });
  });
}

/** A townsman with cockade, about 0.36 tall; optionally with pike or torch. */
export function person(k: Kit, coat: string, carry: 'none' | 'pike' | 'torch' | 'flag' = 'none'): void {
  k.box(0.09, 0.14, 0.07, { c: '#3a342e' });
  k.box(0.14, 0.15, 0.1, { c: coat, y: 0.13, top: 0.8 });
  k.ball(0.05, { c: '#c9a184', y: 0.27, n: 5 });
  k.box(0.1, 0.04, 0.08, { c: '#7c2a24', y: 0.35, ao: 0 });
  if (carry === 'pike') k.beam([0.09, 0.05, 0], [0.11, 0.62, 0.03], 0.018, { c: '#6a4c30' }).spire(0.022, 0.09, 4, { c: '#c9ced2', x: 0.11, y: 0.61, z: 0.03 });
  if (carry === 'torch') {
    k.beam([0.09, 0.17, 0.02], [0.13, 0.46, 0.05], 0.022, { c: '#6a4c30' });
    k.box(0.06, 0.09, 0.06, { c: '#ff8a2a', x: 0.135, y: 0.45, z: 0.05, glow: 1.6, ao: 0 });
  }
  if (carry === 'flag') flag(k, 0.09, 0.1, 0, 0.62, 1.1);
}
