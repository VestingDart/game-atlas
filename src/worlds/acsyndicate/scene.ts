import { Matrix4, Quaternion, Vector3, type Group, type InstancedMesh, type Mesh, type ShaderMaterial } from 'three';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { BRICK, DARK, GOLD, IRON, LEAD, LIT, palace, PALE, parliament, PORTLAND, stPauls, tower, trafalgar, dome, CLOCK, type P2, type P3 } from './build';
import { houseTypes } from './houses';
import { inside, onSite, pathDist, SITES, STREETS, THAMES, TW, VIADUCT, water } from './plan';

interface Spot { x: number; z: number; ry: number; s: number; c: string }
interface Terrace { x: number; z: number; ry: number; len: number; d: number; n: number }

const HS = 1.14;
const SOOTY = ['#ffffff', '#d8ccc4', '#eee0d0', '#c8beb8', '#f4e4cc', '#ffffff', '#e4d4cc'];
const DECK = 3.3; // top of the viaduct

/** Long brick terraces, back to back, each quarter with its own direction. */
function cityPlan(): { spots: Spot[][]; rows: Terrace[] } {
  const r = mulberry(1868);
  const types = houseTypes();
  const seeds: { x: number; z: number; a: number }[] = [];
  for (let gz = -1; gz <= 1; gz++)
    for (let gx = -3; gx <= 3; gx++) seeds.push({ x: gx * 15 + (r() - 0.5) * 8, z: gz * 20 + (r() - 0.5) * 9, a: (r() - 0.5) * 56 + (r() < 0.25 ? 90 : 0) });
  const nearest = (x: number, z: number) => {
    let best = 0;
    let d = 1e9;
    seeds.forEach((s, i) => {
      const e = Math.hypot(x - s.x, z - s.z);
      if (e < d) { d = e; best = i; }
    });
    return best;
  };
  const N = 640;
  const occ = new Uint8Array(N * N);
  const cell = (v: number) => Math.round((v + 50) * (N / 100));
  const spots: Spot[][] = types.map(() => []);
  const rows: Terrace[] = [];
  const clear = (x: number, z: number) => inside(x, z) > 0.6 && water(x, z) > 0.55 && !onSite(x, z, 0.1) && pathDist(x, z, VIADUCT) > 1.25 && STREETS.every((b) => pathDist(x, z, b) > 0.8);

  seeds.forEach((q, qi) => {
    const a = (q.a * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const map = (u: number, v: number): P2 => [q.x + u * ca + v * sa, q.z - u * sa + v * ca];
    const poor = q.x > 26 && q.z < -8; // Whitechapel: smaller and tighter
    const sc = HS * (poor ? 0.86 : 1);
    const d = 0.82 * sc;
    let v = -20;
    let pair = 0;
    while (v < 20) {
      const front = pair % 2 === 0;
      let u = -22 + r() * 3;
      while (u < 22) {
        const end = u + 3 + r() * 4.5;
        let first = 1e9;
        let last = -1e9;
        let count = 0;
        const flush = () => {
          if (count > 1) {
            const [x, z] = map((first + last) / 2, v + d / 2);
            rows.push({ x, z, ry: q.a, len: last - first, d, n: count });
          }
          first = 1e9;
          last = -1e9;
          count = 0;
        };
        let t = Math.floor(r() * types.length);
        while (u < end) {
          if (r() < 0.45) t = Math.floor(r() * types.length);
          const h = types[t]!;
          const w = h.w * sc;
          const [x, z] = map(u + w / 2, v + d / 2);
          const turn = q.a + (front ? 180 : 0);
          const rad = (turn * Math.PI) / 180;
          const c = Math.cos(rad);
          const s = Math.sin(rad);
          const cells: number[] = [];
          let ok = nearest(x, z) === qi;
          for (let i = -2; i <= 2 && ok; i++)
            for (let j = -2; j <= 2; j++) {
              const lx = (i / 2) * (w / 2 - 0.1);
              const lz = (j / 2) * (h.d * sc / 2 - 0.1);
              const px = x + lx * c + lz * s;
              const pz = z - lx * s + lz * c;
              const k = cell(pz) * N + cell(px);
              if (occ[k] || !clear(px, pz)) { ok = false; break; }
              cells.push(k);
            }
          if (ok) {
            for (const k of cells) occ[k] = 1;
            spots[t]!.push({ x, z, ry: turn, s: sc * (0.96 + r() * 0.09), c: SOOTY[Math.floor(r() * SOOTY.length)]! });
            first = Math.min(first, u);
            last = Math.max(last, u + w);
            count++;
          } else flush();
          u += w + 0.005;
        }
        flush();
        u += 0.55 + r() * 0.2;
      }
      v += front ? d + (poor ? 0.22 : 0.38) : d + (poor ? 0.42 : 0.62);
      pair++;
    }
  });
  return { spots, rows };
}

const isNight = (c: WorldCtx) => () => c.air.uSunColor.value.b > c.air.uSunColor.value.r;

/** Shows an object only by night (or only by day). */
function when(c: WorldCtx, o: Mesh | InstancedMesh | Group | null, night: boolean): void {
  if (!o) return;
  const n = isNight(c);
  o.visible = !night;
  c.tick(() => (o.visible = n() === night));
}

/** Raises the own light of a material at night. */
function lamps(c: WorldCtx, mats: ShaderMaterial[], day: number, night: number): void {
  const n = isNight(c);
  c.tick(() => { for (const m of mats) m.uniforms.uGlow!.value = n() ? night : day; });
}

function city(c: WorldCtx): void {
  const { spots, rows } = cityPlan();
  if (!c.near) {
    const k = c.kit('#80503c');
    rows.forEach((b, i) => {
      k.at({ x: b.x, y: c.h(b.x, b.z) - 0.1, z: b.z, ry: b.ry }, () => {
        k.box(b.len, 1.3, b.d, { c: ['#86483a', '#6e4a38', '#8f7250'][i % 3], ao: 0.3 });
        k.roof(b.len, 0.4, b.d + 0.06, { c: '#3e3f4a', y: 1.3 });
      });
    });
    c.mesh(k, {}, { paint: 0.5 });
    return;
  }
  const types = houseTypes();
  const mats: ShaderMaterial[] = [];
  types.forEach((t, i) => {
    const m = c.instances(t.kit, spots[i]!.map((s) => ({ ...s, y: -0.04 })), { glow: 1, paint: 0.6 });
    mats.push(m.material as ShaderMaterial);
  });
  lamps(c, mats, 0.6, 2.4);
  const r = mulberry(5);
  for (let i = 0; i < 26; i++) {
    const b = rows[Math.floor(r() * rows.length)]!;
    c.plume({ x: b.x, z: b.z, y: c.h(b.x, b.z) + 1.9, color: i % 2 ? '#8b7a6c' : '#a89884', n: 14, height: 4.5, size: [0.25, 1.7], drift: [4.5, 1.2], life: 9, alpha: 0.45 });
  }
}

// ======================================================================= the Thames
function thames(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#8d7d68');
  if (!near) {
    // the overview has no water on its ground, so the Thames is laid on top
    for (let i = 0; i < THAMES.length - 1; i++) {
      const a = THAMES[i]!;
      const b = THAMES[i + 1]!;
      if (inside(a[0], a[1]) < 0 || inside(b[0], b[1]) < 0) continue;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (-(b[1] - a[1]) / len) * (TW / 2);
      const nz = ((b[0] - a[0]) / len) * (TW / 2);
      k.face([[a[0] + nx, 0.75, a[1] + nz], [b[0] + nx, 0.75, b[1] + nz], [b[0] - nx, 0.75, b[1] - nz], [a[0] - nx, 0.75, a[1] - nz]], { c: '#56686a', ao: 0 });
    }
  }
  if (near) {
    for (const side of [1, -1]) {
      for (let i = 0; i < THAMES.length - 1; i++) {
        const a = THAMES[i]!;
        const b = THAMES[i + 1]!;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const nx = (-(b[1] - a[1]) / len) * side * (TW / 2 + 0.08);
        const nz = ((b[0] - a[0]) / len) * side * (TW / 2 + 0.08);
        const m = Math.ceil(len / 0.9);
        for (let j = 0; j < m; j++) {
          const t = (j + 0.5) / m;
          const x = a[0] + (b[0] - a[0]) * t + nx;
          const z = a[1] + (b[1] - a[1]) * t + nz;
          if (water(x, z) < -0.2 || inside(x, z) < 0.5) continue;
          k.box(len / m + 0.16, 0.72, 0.26, { c: (j + i) % 3 ? '#8d7d68' : '#76685a', x, y: 0.42, z, ry: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, ao: 0.45 });
        }
      }
    }
  }
  const bridge = (a: P2, b: P2, paint: string) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ry = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const n = Math.max(3, Math.round(len / 2.4));
    const span = len / n;
    k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry }, () => {
      for (let i = 0; i <= n; i++) k.box(0.45, 1.05, 1.7, { c: '#9a8a72', x: -len / 2 + i * span, y: 0.3 });
      for (let i = 0; i < n; i++) {
        const pts: P2[] = [[-span / 2, 0.8], [-span / 2, 0]];
        for (let j = 1; j < 6; j++) pts.push([-span / 2 + (j * span) / 6, Math.sin((j / 6) * Math.PI) * 0.55]);
        pts.push([span / 2, 0], [span / 2, 0.8]);
        k.extrude(pts, 1.3, { c: paint, x: -len / 2 + (i + 0.5) * span, y: 0.75, ao: 0 });
      }
      k.box(len + 0.4, 0.14, 1.6, { c: '#857663', y: 1.52, ao: 0 });
      for (const s of [1, -1]) k.box(len + 0.4, 0.2, 0.09, { c: paint, y: 1.66, z: s * 0.76, ao: 0 });
    });
  };
  bridge([-26, 6], [-15, 11], '#44685a');
  bridge([-32, 26.2], [-20.5, 29], '#7a3c30');
  bridge([-8, -2.6], [-7, 9.6], '#a8987c');
  bridge([8, 0.6], [8, 12.2], '#7a3c30');
  bridge([22, -1], [22, 10.8], '#a8987c');

  // the suspension bridge: two stone gates, iron chains, a slender deck
  const X = 31;
  const z0 = 2.4;
  const z1 = 15.4;
  k.box(1.5, 0.18, z1 - z0, { c: '#6e6256', x: X, y: 1.75, z: (z0 + z1) / 2, ao: 0 });
  for (const z of [5.8, 12]) {
    k.box(2.6, 1.7, 1.3, { c: '#8f8270', x: X, y: 0.2, z });
    for (const s of [-1, 1]) k.box(0.55, 4.6, 0.8, { c: '#b3a084', x: X + s * 0.82, y: 1.8, z });
    k.box(2.3, 0.8, 0.9, { c: '#b3a084', x: X, y: 5.3, z, ao: 0 }).box(2.5, 0.2, 1.05, { c: PALE, x: X, y: 6.1, z, ao: 0 });
    for (const s of [-1, 1]) k.spire(0.4, 0.9, 4, { c: LEAD, x: X + s * 0.82, y: 6.3, z });
  }
  for (const s of [-1, 1]) {
    const x = X + s * 0.75;
    const chain = (za: number, ya: number, zb: number, yb: number, sag: number) => {
      const pts: P3[] = [];
      const m = near ? 10 : 4;
      for (let i = 0; i <= m; i++) {
        const t = i / m;
        pts.push([x, ya + (yb - ya) * t - Math.sin(Math.PI * t) * sag, za + (zb - za) * t]);
      }
      k.tube(pts, 0.07, { c: '#3e5f68', n: 4 });
      if (near) for (let i = 1; i < m; i++) k.beam(pts[i]!, [x, 1.9, pts[i]![2]], 0.035, { c: '#3e5f68' });
    };
    chain(z0, 1.9, 5.8, 5.9, 0.4);
    chain(5.8, 5.9, 12, 5.9, 3.4);
    chain(12, 5.9, z1, 1.9, 0.4);
  }
  c.mesh(k, {}, { paint: 0.7 });
  if (!near) return;

  const barge = (hull: string, sail: boolean) => {
    const b = c.kit(hull);
    b.box(0.85, 0.3, 2.3, {}).spire(0.48, 0.65, 4, { z: 1.15, y: 0.15, rx: 90 });
    b.box(0.62, 0.22, 1.2, { c: '#3a302a', y: 0.3, z: -0.1 });
    for (let i = 0; i < 4; i++) b.box(0.26, 0.2, 0.3, { c: i % 2 ? '#8a7048' : '#5a4a3a', x: (i % 2 ? 0.14 : -0.14), y: 0.5, z: -0.5 + i * 0.28 });
    if (sail) {
      b.cyl(0.035, 0.045, 2.3, { c: DARK, y: 0.3, z: 0.6, n: 4 });
      const s: P3[] = [[0.02, 0.8, 0.55], [0.02, 0.9, -0.65], [0.02, 2.1, -0.5], [0.02, 2.5, 0.55]];
      b.face(s, { c: '#8a3c28', ao: 0 }).face([...s].reverse(), { c: '#8a3c28', ao: 0 });
    }
    return b;
  };
  const steamer = () => {
    const b = c.kit('#2c2a2c');
    b.box(0.95, 0.42, 2.9, {}).spire(0.55, 0.85, 4, { z: 1.45, y: 0.21, rx: 90 });
    b.box(0.98, 0.09, 2.92, { c: '#9a3428', y: 0.12, ao: 0 });
    b.box(0.68, 0.32, 1.6, { c: '#cbbd9c', y: 0.42, z: -0.2 });
    for (const s of [-1, 1]) {
      b.cyl(0.46, 0.46, 0.22, { c: '#8a3428', x: s * 0.62, y: 0.3, rz: 90, n: 10 });
      b.box(0.04, 0.16, 0.5, { c: LIT, x: s * 0.35, y: 0.52, z: -0.3, glow: 0.8, ao: 0 });
    }
    b.cyl(0.14, 0.15, 1.15, { c: '#1c1a1c', y: 0.72, z: 0.05, n: 8 }).cyl(0.16, 0.16, 0.18, { c: '#b88a3a', y: 1.6, z: 0.05, n: 8 });
    return b;
  };
  const lane = (off: number): P3[] => {
    const down: P3[] = THAMES.map(([x, z]) => [x + off * 0.5, 0.58, z + off] as P3).filter((p) => p[0] > -30 && p[0] < 47 && p[2] < 30);
    const up: P3[] = [...THAMES].reverse().map(([x, z]) => [x - off * 0.5, 0.58, z - off] as P3).filter((p) => p[0] > -30 && p[0] < 47 && p[2] < 30);
    return [...down, ...up];
  };
  for (let i = 0; i < 9; i++) {
    const m = c.mesh(barge(['#4a362a', '#3a3438', '#5b3b28'][i % 3]!, i % 3 === 0));
    c.travel(m, lane(i % 2 ? 1.9 : 1.1), { speed: 0.55, offset: i / 9, bob: 0.02 });
  }
  for (let i = 0; i < 3; i++) {
    const m = c.mesh(steamer());
    c.travel(m, lane(1.6), { speed: 1.5, offset: i / 3 + 0.06, bob: 0.02 });
    const p = c.plume({ x: 0, y: 2, z: 0, color: '#4e4644', n: 22, height: 3.6, size: [0.3, 1.8], drift: [3, 1], life: 6, alpha: 0.6 });
    const u = (p.material as ShaderMaterial).uniforms.uPos!.value as Vector3;
    c.tick(() => u.set(m.position.x, m.position.y + 1.9, m.position.z));
  }
}

// ======================================================================= the sights
function westminster(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit();
  parliament(k, near);
  const g = c.h(-31, 14.5);
  const m = c.mesh(k, { x: -31, y: g - 0.05, z: 14.6, ry: 90 }, { glow: 1.3, paint: 0.55 });
  m.scale.set(1.04, 1.16, 1.04);
  if (!near) return;
  lamps(c, [m.material as ShaderMaterial], 1.25, 2);
  const y = g + 15.2;
  when(c, c.glow({ x: -31.7, y, z: 7.3, color: '#ffc460', size: 7, power: 0.5 }), true);
  when(c, c.glow({ x: -29.5, y, z: 7.3, color: '#ffc460', size: 3, power: 0.3 }), false);
}

function sights(c: WorldCtx): void {
  const near = c.near;
  // St Paul's on Ludgate Hill
  const sp = c.kit();
  stPauls(sp, near);
  const m1 = c.mesh(sp, { x: 11.8, y: c.h(11.5, -11) - 0.1, z: -11, s: 1.08 }, { glow: 1.2, paint: 0.55 });
  const t = c.kit();
  tower(t, near);
  const m2 = c.mesh(t, { x: 37, y: c.h(37, -4) - 0.05, z: -4, ry: -6, s: 1.08 }, { glow: 1.3, paint: 0.65 });
  const p = c.kit();
  palace(p, near);
  const m3 = c.mesh(p, { x: -42.6, y: c.h(-42.6, 2) - 0.02, z: 1.6, ry: 90, s: 1.02 }, { glow: 1.3, paint: 0.55 });
  const tr = c.kit();
  trafalgar(tr, near);
  c.mesh(tr, { x: -31, y: c.h(-31, -3), z: -3 }, { paint: 0.6 });
  if (near) lamps(c, [m1, m2, m3].map((m) => m.material as ShaderMaterial), 1.1, 2.1);
}

/** Lambeth: the asylum and its dome. */
function lambeth(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit(BRICK);
  const y = c.h(-12, 28);
  k.at({ x: -12, y, z: 28.2 }, () => {
    for (const x of [-3, 0, 3]) {
      const h = x ? 2.1 : 2.6;
      k.box(x ? 3 : 2.6, h, x ? 1.3 : 1.9, { c: x ? '#8e5440' : '#9a5c44', x }).roof(x ? 3 : 2.6, 0.55, x ? 1.4 : 2, { c: LEAD, x, y: h });
    }
    for (const x of [-4.6, 4.6]) k.box(0.9, 2.6, 2, { c: '#8e5440', x }).spire(0.75, 0.9, 4, { c: LEAD, x, y: 2.6 });
    for (let i = 0; i < 6; i++) k.cyl(0.08, 0.1, 1.7, { c: PORTLAND, x: -0.8 + i * 0.32, z: 1.15, n: 6 });
    k.extrude([[-1.1, 0], [1.1, 0], [0, 0.6]], 0.4, { c: PORTLAND, y: 1.7, z: 1.1, ao: 0 });
    if (near) for (let i = 0; i < 20; i++) for (let f = 0; f < 3; f++) {
      const x = -4.1 + i * 0.43;
      if (Math.abs(x) < 1.3) continue;
      k.box(0.17, 0.3, 0.03, { c: (i + f * 3) % 8 === 0 ? LIT : DARK, glow: (i + f * 3) % 8 === 0 ? 1 : 0, x, y: 0.25 + f * 0.6, z: 0.67, ao: 0 });
    }
    k.at({ y: 0 }, () => dome(k, 3, 0.75, near));
  });
  c.mesh(k, {}, { glow: 1.6 });
}

// ======================================================================= Southwark: smoke and iron
function works(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#5e3c30');
  const g = c.h(SITES.works[0], SITES.works[1]);
  const r = mulberry(30);
  // saw-tooth sheds in rows
  const hall = (x: number, z: number, w: number, d: number) => {
    k.at({ x, y: g, z }, () => {
      k.box(w, 1.3, d, { c: ['#6b4234', '#543a30', '#76503a'][Math.floor(r() * 3)] });
      const teeth = Math.round(w / 1.1);
      for (let i = 0; i < teeth; i++) {
        const tx = -w / 2 + (i + 0.5) * (w / teeth);
        const tw = w / teeth / 2;
        k.extrude([[-tw, 0], [tw, 0], [tw, 0.62]], d, { c: '#38383f', x: tx, y: 1.3, ao: 0 });
        k.box(0.03, 0.4, d * 0.86, { c: i % 3 ? '#7a8288' : LIT, glow: i % 3 ? 0 : 0.9, x: tx + tw + 0.01, y: 1.4, ao: 0 });
      }
      if (near) for (let i = 0; i < w * 2; i++) k.box(0.2, 0.34, 0.03, { c: i % 3 === 0 ? '#ff8a30' : DARK, glow: i % 3 === 0 ? 1.2 : 0, x: -w / 2 + 0.3 + i * 0.48, y: 0.45, z: d / 2 + 0.01, ao: 0 });
    });
  };
  hall(7, 21.6, 6, 2.2);
  hall(14.6, 20.8, 5, 2);
  hall(20, 24.4, 4.4, 2.4);
  hall(8.4, 26.4, 5.4, 2.4);
  hall(15, 27.4, 5.6, 2);
  // thirty chimneys
  const stacks: [number, number, number][] = [];
  for (let i = 0; i < 30; i++) {
    const x = 4.2 + (i % 10) * 1.95 + (r() - 0.5) * 0.6;
    const z = [20, 24, 28.6][Math.floor(i / 10)]! + (r() - 0.5) * 0.9;
    const h = 3.4 + r() * 3.6;
    stacks.push([x, z, h]);
    k.box(0.62, 0.8, 0.62, { c: '#4e342c', x, y: g, z });
    k.cyl(0.17, 0.3, h, { c: ['#8a4a34', '#6e4032', '#9a6444'][i % 3], x, y: g + 0.6, z, n: near ? 9 : 4 });
    k.cyl(0.23, 0.19, 0.3, { c: '#241c1a', x, y: g + 0.5 + h, z, n: near ? 9 : 4 });
    if (near) k.cyl(0.21, 0.21, 0.09, { c: PALE, x, y: g + h * 0.8, z, n: 9, ao: 0 });
  }
  // gasholders
  for (const [x, z] of [[2.5, 29.3], [23.6, 21.2]] as const) {
    k.cyl(1.25, 1.25, 1.7, { c: '#54524e', x, y: g, z, n: near ? 16 : 8 });
    k.ball(1.25, { c: '#66625a', x, y: g + 1.7, z, half: true, squash: 0.25, n: near ? 16 : 8 });
    k.at({ x, y: g, z }, () => {
      k.ring(near ? 10 : 5, 1.42, (q) => q.box(0.08, 2.8, 0.08, { c: IRON }));
      k.hoop(1.42, 0.04, { c: IRON, y: 2.75, rx: 90, z: -1.42, n: near ? 20 : 8 });
    });
  }
  c.mesh(k, {}, { glow: 2 });
  if (!near) return;
  stacks.forEach(([x, z, h], i) => {
    if (i % 2) return;
    c.plume({ x, z, y: g + h + 0.8, color: i % 4 ? '#55484a' : '#7a6658', hot: '#2e2426', n: 44, height: 9, size: [0.7, 3.6], drift: [9, 1.5], life: 11, alpha: 0.68 });
  });
  for (const [x, z] of [[11, 24], [18, 22.6]] as const) c.glow({ x, y: g + 1, z, color: '#ff7a28', size: 2.6, power: 0.4, pulse: 0.3 });
}

// ======================================================================= station, viaduct, steam train
function railway(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#7a4434');
  const g = c.h(-10, 17.5);
  const path: P2[] = [[-15.5, 17.5], ...VIADUCT];
  // viaduct on brick arches
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ry = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const n = Math.max(1, Math.round(len / 1.5));
    const span = len / n;
    k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry }, () => {
      for (let j = 0; j <= n; j++) k.box(0.34, 2, 1.5, { c: '#6e3c2e', x: -len / 2 + j * span, y: 1.05 });
      for (let j = 0; j < n; j++) {
        const h = span / 2;
        const pts: P2[] = [[-h, 1], [-h, 0]];
        for (let q = 1; q < (near ? 6 : 2); q++) {
          const t = q / (near ? 6 : 2);
          pts.push([-h + t * span, Math.sin(t * Math.PI) * 0.6]);
        }
        pts.push([h, 0], [h, 1]);
        k.extrude(pts, 1.42, { c: '#80462f', x: -len / 2 + (j + 0.5) * span, y: 2.05, ao: 0 });
      }
      k.box(len + 0.3, 0.16, 1.62, { c: '#a08a6c', y: DECK - 0.14, ao: 0 });
      if (near) for (const s of [-0.3, 0.3]) k.box(len + 0.3, 0.06, 0.07, { c: '#c4c0b8', y: DECK + 0.02, z: s, ao: 0 });
    });
  }
  // the station: brick plinth, head building with clock, glass vault
  k.box(10.6, DECK - g, 6.2, { c: '#754232', x: -10.2, y: g, z: 17.5 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(0.65, 1.1, 0.04, { c: i % 3 === 1 ? LIT : DARK, glow: i % 3 === 1 ? 0.9 : 0, x: -14.6 + i * 1.1, y: g + 0.15, z: 17.5 + s * 3.11, ao: 0 });
  k.box(1.5, 4.6, 6.6, { c: '#9a7c52', x: -15.6, y: g, z: 17.5 });
  k.box(1.7, 0.2, 6.8, { c: PALE, x: -15.6, y: g + 4.5, z: 17.5, ao: 0 });
  k.box(1.6, 3.2, 1.6, { c: '#9a7c52', x: -15.6, y: g + 4.6, z: 17.5 }).spire(1.25, 1.8, 4, { c: LEAD, x: -15.6, y: g + 7.8, z: 17.5 });
  for (const s of [-1, 1]) {
    k.cyl(0.55, 0.55, 0.06, { c: CLOCK, x: -15.6, y: g + 6.5, z: 17.5 + s * 0.84, rx: 90, n: 12, glow: 0.9 });
    k.box(1.4, 0.7, 6.4 / 3, { c: LEAD, x: -15.6, y: g + 4.7, z: 17.5 + s * 2.2, top: 0.6 });
    // platforms along the long sides
    k.box(9.4, 0.7, 0.2, { c: '#8a5a40', x: -9.6, y: DECK, z: 17.5 + s * 2.95 });
  }
  const R = 2.95;
  const arc = (t: number): [number, number] => [DECK + 0.7 + Math.sin(t * Math.PI) * 2.5, 17.5 - Math.cos(t * Math.PI) * R];
  const glass = c.kit('#9fc0c4');
  const seg = near ? 10 : 5;
  for (let i = 0; i < seg; i++) {
    const [y0, z0] = arc(i / seg);
    const [y1, z1] = arc((i + 1) / seg);
    const q: P3[] = [[-14.4, y0, z0], [-4.8, y0, z0], [-4.8, y1, z1], [-14.4, y1, z1]];
    glass.face([...q].reverse(), { c: i === 2 || i === seg - 3 ? '#e8d8a4' : '#8fb0b8', glow: 0.22, ao: 0 });
  }
  const ribs = near ? 9 : 3;
  for (let j = 0; j < ribs; j++) {
    const x = -14.4 + (j * 9.6) / (ribs - 1);
    k.tube(Array.from({ length: seg + 1 }, (_, i) => { const [y, z] = arc(i / seg); return [x, y + 0.03, z] as P3; }), 0.09, { c: '#3a4a4c', n: 4 });
  }
  k.tube([[-14.4, DECK + 3.24, 17.5], [-4.8, DECK + 3.24, 17.5]], 0.13, { c: '#3a4a4c', n: 4 });
  c.mesh(k, {}, { glow: 1.5 });
  c.mesh(glass, {}, { opacity: 0.55, gloss: 0.7, side: 2, paint: 0.2, glow: 1.2 });
  if (!near) return;

  // ---- the train
  const loco = c.kit('#1d2a24');
  loco.box(0.66, 0.14, 2, { c: IRON, y: 0.16 });
  loco.cyl(0.29, 0.29, 1.25, { c: '#2e5a44', y: 0.6, z: -0.2, rx: 90, n: 12 }).cyl(0.31, 0.31, 0.16, { c: IRON, y: 0.6, z: 1.0, rx: 90, n: 12 });
  for (const z of [0, 0.45, 0.9]) loco.cyl(0.305, 0.305, 0.06, { c: GOLD, y: 0.6, z: z - 0.1, rx: 90, n: 12, ao: 0 });
  loco.cyl(0.11, 0.09, 0.55, { c: IRON, y: 0.8, z: 0.78, n: 8 }).cyl(0.14, 0.14, 0.1, { c: GOLD, y: 1.32, z: 0.78, n: 8 });
  loco.ball(0.15, { c: GOLD, y: 0.82, z: 0.2, half: true, n: 8 });
  loco.box(0.7, 0.75, 0.6, { c: '#2e5a44', y: 0.3, z: -0.7 }).box(0.8, 0.09, 0.72, { c: IRON, y: 1.05, z: -0.72, ao: 0 });
  loco.box(0.72, 0.2, 0.2, { c: '#8a2a22', y: 0.14, z: 1.06 }).box(0.14, 0.14, 0.04, { c: LIT, y: 0.62, z: 1.11, glow: 2, ao: 0 });
  for (const s of [-1, 1]) {
    loco.box(0.02, 0.24, 0.24, { c: LIT, x: s * 0.36, y: 0.62, z: -0.7, glow: 1, ao: 0 });
    for (const [z, rr] of [[-0.55, 0.23], [0.1, 0.23], [0.7, 0.15]] as const) loco.cyl(rr, rr, 0.07, { c: '#8a2a22', x: s * 0.34, y: rr, z, rz: 90, n: 10 });
  }
  const car = (body: string) => {
    const b = c.kit(body);
    b.box(0.64, 0.6, 1.5, { y: 0.24 }).box(0.7, 0.14, 1.56, { c: '#2c2a2c', y: 0.84, top: 0.7, ao: 0 });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) b.box(0.02, 0.22, 0.18, { c: LIT, x: s * 0.325, y: 0.52, z: -0.56 + i * 0.28, glow: 0.9, ao: 0 });
      for (const z of [-0.5, 0.5]) b.cyl(0.15, 0.15, 0.07, { c: IRON, x: s * 0.3, y: 0.15, z, rz: 90, n: 8 });
    }
    return b;
  };
  const trainParts = [loco, car('#6e2a24'), car('#6e2a24'), car('#8a6a3a'), car('#6e2a24')];
  const meshes = trainParts.map((p) => c.mesh(p, {}, { glow: 1.6, paint: 0.3, gloss: 0.3 }));
  const offs = [0, 1.9, 3.55, 5.2, 6.85];
  const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i]![0], p[1] - path[i]![1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const at = (s: number): [number, number, number] => {
    let i = 0;
    let u = Math.max(0, Math.min(total - 0.001, s));
    while (u > lens[i]!) u -= lens[i++]!;
    const a = path[i]!;
    const b = path[i + 1]!;
    const t = u / lens[i]!;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
  };
  // the loco starts out on the open line, so that the train is seen at once
  const head = (time: number) => ((time * 2.6 + 36) % (total + 8));
  const puffKit = c.kit('#d8cfc4');
  puffKit.crown(0.5, { n: 1, squash: 1, lumps: 0.4 });
  const N = 34;
  const puffs = c.instances(puffKit, Array.from({ length: N }, () => ({ x: 0, z: 0 })), { opacity: 0.62, paint: 0.3 }, true);
  puffs.frustumCulled = false;
  const M = new Matrix4();
  const Q = new Quaternion();
  const P = new Vector3();
  const S = new Vector3();
  c.tick((t) => {
    meshes.forEach((m, i) => {
      const s = head(t) - offs[i]!;
      const [x, z, a] = at(s);
      m.visible = s > 0.2 && s < total - 0.4;
      m.position.set(x, DECK + 0.08, z);
      m.rotation.y = a;
    });
    for (let i = 0; i < N; i++) {
      const age = i * 0.14 + ((t * 3) % 1) * 0.14;
      const s = head(t - age) + 0.75;
      const [x, z] = at(s);
      const vis = s > 0.5 && s < total && age < head(t) / 2.6;
      const k = vis ? 0.34 + age * 0.34 - Math.max(0, age - 3.4) * 0.9 : 0;
      P.set(x + Math.sin(i * 7) * age * 0.12, DECK + 1.4 + age * 0.62, z + age * 0.3 + Math.cos(i * 5) * age * 0.12);
      M.compose(P, Q, S.setScalar(Math.max(0, k)));
      puffs.setMatrixAt(i, M);
    }
    puffs.instanceMatrix.needsUpdate = true;
  });
  c.plume({ x: -8, z: 17.5, y: DECK + 3, color: '#cfc6ba', n: 24, height: 4, size: [0.5, 2.4], drift: [5, 1], life: 8, alpha: 0.5 });
}

// ======================================================================= street life
function streets(c: WorldCtx): void {
  if (!c.near) return;
  const r = mulberry(19);
  // gas lamps along the streets and the water
  const lamp = c.kit(IRON);
  lamp.cyl(0.025, 0.045, 0.85, { n: 4 }).box(0.14, 0.18, 0.14, { c: '#ffc466', y: 0.85, glow: 1, ao: 0 }).spire(0.13, 0.11, 4, { y: 1.03, ry: 45 });
  const spots: { x: number; z: number; ry: number }[] = [];
  const along = (path: P2[], off: number, step: number) => {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, az] = path[i]!;
      const [bx, bz] = path[i + 1]!;
      const len = Math.hypot(bx - ax, bz - az);
      for (let s = step / 2; s < len; s += step) {
        for (const side of [1, -1]) {
          const x = ax + ((bx - ax) * s) / len - ((bz - az) / len) * off * side;
          const z = az + ((bz - az) * s) / len + ((bx - ax) / len) * off * side;
          if (inside(x, z) > 0.4 && water(x, z) > 0.2) spots.push({ x, z, ry: 0 });
        }
      }
    }
  };
  for (const s of STREETS) along(s, 0.72, 2.6);
  along(THAMES, TW / 2 + 0.55, 2.3);
  const m = c.instances(lamp, spots, { glow: 1 });
  lamps(c, [m.material as ShaderMaterial], 0.9, 4.5);
  const halo = c.kit('#ffb44a');
  halo.ball(0.3, { glow: 1, n: 8, y: -0.3 });
  when(c, c.instances(halo, spots.map((s) => ({ ...s, y: 0.94 })), { opacity: 0.2, glow: 2.4, noHaze: true, paint: 0 }), true);
  spots.filter((_, i) => i % 9 === 0).slice(0, 26).forEach((s) => when(c, c.glow({ x: s.x, y: c.h(s.x, s.z) + 0.95, z: s.z, color: '#ffa63c', size: 2.2, power: 0.45 }), true));

  // carriages and omnibuses
  const cab = (body: string, long: boolean) => {
    const k = c.kit(body);
    const l = long ? 0.8 : 0.45;
    k.box(0.4, long ? 0.5 : 0.36, l, { y: 0.2, z: -0.35 }).box(0.44, 0.06, l + 0.06, { c: DARK, y: long ? 0.7 : 0.56, z: -0.35, ao: 0 });
    for (const s of [-1, 1]) {
      k.cyl(0.18, 0.18, 0.05, { c: '#3a2a20', x: s * 0.23, y: 0.18, z: -0.5, rz: 90, n: 10 });
      k.box(0.02, 0.13, l * 0.6, { c: LIT, x: s * 0.205, y: 0.4, z: -0.35, glow: 0.7, ao: 0 });
    }
    k.box(0.2, 0.24, 0.46, { c: '#3a2a22', y: 0.24, z: 0.42 }).beam([0, 0.45, 0.6], [0, 0.68, 0.74], 0.11, { c: '#3a2a22' }).box(0.11, 0.11, 0.2, { c: '#3a2a22', y: 0.62, z: 0.78 });
    for (const x of [-0.07, 0.07]) for (const z of [0.26, 0.58]) k.box(0.05, 0.26, 0.05, { c: '#241a16', x, z });
    k.box(0.16, 0.22, 0.14, { c: DARK, y: 0.56, z: -0.02 }).cyl(0.07, 0.07, 0.14, { c: DARK, y: 0.84, z: -0.02, n: 6 });
    return k;
  };
  let i = 0;
  for (const s of STREETS.slice(0, 8)) {
    for (let j = 0; j < 2; j++, i++) {
      const way: P3[] = [...s.map(([x, z]) => [x, 0, z + 0.25] as P3), ...[...s].reverse().map(([x, z]) => [x, 0, z - 0.25] as P3)];
      const m2 = c.mesh(cab(['#2a2628', '#8a2a22', '#2f4a3a', '#8a6a2a'][i % 4]!, i % 4 === 1), { s: 1.15 });
      c.travel(m2, way, { speed: 0.8 + r() * 0.5, offset: j * 0.45 + r() * 0.2, ground: true });
    }
  }

  // people: top hats, bonnets and the green jackets of the Rooks
  const person = (coat: string, hat: string) => {
    const k = c.kit(coat);
    k.box(0.09, 0.14, 0.07, { c: DARK }).box(0.14, 0.16, 0.1, { y: 0.13, top: 0.8 }).ball(0.048, { c: '#c9a184', y: 0.28, n: 5 }).cyl(0.05, 0.05, 0.09, { c: hat, y: 0.36, n: 6 });
    return k;
  };
  const crowds: { x: number; z: number; ry: number; s: number }[][] = [[], [], []];
  const put = (x: number, z: number) => {
    if (water(x, z) > 0.3 && inside(x, z) > 0.5) crowds[Math.floor(r() * 3)]!.push({ x, z, ry: r() * 360, s: 1.1 + r() * 0.3 });
  };
  for (const s of STREETS) for (let k = 0; k < s.length - 1; k++) for (let j = 0; j < 16; j++) { const t = r(); put(s[k]![0] + (s[k + 1]![0] - s[k]![0]) * t + (r() - 0.5), s[k]![1] + (s[k + 1]![1] - s[k]![1]) * t + (r() - 0.5)); }
  for (let j = 0; j < 90; j++) put(-31 + (r() - 0.5) * 6.4, -3 + (r() - 0.5) * 5.6);
  for (let j = 0; j < 40; j++) put(-39 + r() * 1.4, 1.6 + (r() - 0.5) * 8);
  [['#2c2a30', '#18161a'], ['#6a3a30', '#3a2420'], ['#2f6a3c', '#18161a']].forEach(([a, b], k) => c.instances(person(a!, b!), crowds[k]!));
}

const build: SceneBuilder = (ctx) => {
  city(ctx);
  thames(ctx);
  westminster(ctx);
  sights(ctx);
  lambeth(ctx);
  works(ctx);
  railway(ctx);
  streets(ctx);
  if (!ctx.near) return;

  // the parks
  const r = mulberry(33);
  const tree = ctx.kit();
  tree.cyl(0.06, 0.09, 0.45, { c: '#3a2c22', n: 4 }).crown(0.5, { c: '#515c2c', y: 0.35, n: 0, seed: 5 });
  const trees: Spot[] = [];
  const grove = (x: number, z: number, a: number, b: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const px = x + (r() - 0.5) * 2 * a;
      const pz = z + (r() - 0.5) * 2 * b;
      if (inside(px, pz) > 0.5 && water(px, pz) > 0.6) trees.push({ x: px, z: pz, ry: r() * 360, s: 0.7 + r() * 0.6, c: ['#ffffff', '#e8d8a0', '#d8e0c0', '#f0c890'][Math.floor(r() * 4)]! });
    }
  };
  grove(-41, 15, 4.6, 4.6, 110);
  grove(-42.5, -3.4, 4.4, 1.4, 34);
  grove(-43, 9.6, 4, 0.8, 16);
  ctx.instances(tree, trees, { leaf: 0.8 });

  ctx.birds({ x: -25, y: 17, z: 8, n: 20, r: 6, size: 0.36, speed: 1, color: '#221e22' });
  when(ctx, ctx.weather({ kind: 'rain', amount: 1.1, reach: 52, height: 28 }), true);
  when(ctx, ctx.weather({ kind: 'dust', amount: 0.6, reach: 48, height: 14, color: '#e8c890', size: 0.8 }), false);
};

export default build;

