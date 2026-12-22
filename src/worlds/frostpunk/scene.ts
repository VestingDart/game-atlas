import type { SceneBuilder } from '../../engine/world';
import { CORE, IRON, LAMP, SNOW, VERDIGRIS, WOOD, emberHeart, stiltHouse, strider } from './things';

const HX = 0;
const HZ = 0;
const TAUL = Math.PI * 2;

const build: SceneBuilder = (ctx) => {
  const heart = emberHeart(ctx, HX, HZ);
  const hy = ctx.h(HX, HZ);

  // ---- its light and its smoke
  ctx.glow({ x: HX, z: HZ, y: hy + 7, color: CORE, size: 11, power: 0.55, pulse: 0.08 });
  ctx.glow({ x: HX, z: HZ, y: hy + 3, color: '#ff8a4a', size: 17, power: 0.26 });
  ctx.plume({ x: HX, z: HZ, y: heart.top, color: '#4c4662', hot: '#ff8a6a', n: ctx.near ? 46 : 14, size: [1.3, 6.5], height: 17, spread: 0.5, life: 11, alpha: 0.72, drift: [6, 1.5] });
  if (ctx.near) for (const f of heart.flues.slice(1)) ctx.plume({ x: f[0], y: f[1], z: f[2], color: '#6a6480', hot: '#ffb08a', n: 9, size: [0.4, 1.6], height: 3, life: 4, alpha: 0.5, drift: [1.6, 0.4] });

  // ---- houses in two arms winding out from the heart, lit by it
  {
    const spots: { x: number; z: number; ry: number; s: number; c: string; v: number }[] = [];
    const taken: [number, number][] = [];
    const keep: [number, number, number][] = [[-9, 4, 3], [18, -14, 3.5], [-19, -9, 4], [2, 24, 3]];
    for (let arm = 0; arm < 2; arm++)
      for (let i = 0; i < 260; i++) {
        const w = i * 0.07;
        const r = 6.6 + i * 0.079;
        const a = w * 1.0 + arm * Math.PI + 1.3;
        const side = (i % 2 ? 1 : -1) * 0.75 + (ctx.rnd() - 0.5) * 0.5;
        const x = HX - 1 + Math.sin(a) * (r + side) * 1.12;
        const z = HZ + 1 + Math.cos(a) * (r + side) * 0.82;
        if (ctx.h(x, z) > 1.9 || ctx.slope(x, z) > 0.5) continue;
        if (taken.some(([u, v]) => Math.hypot(x - u, z - v) < 1.55) || keep.some(([u, v, rr]) => Math.hypot(x - u, z - v) < rr)) continue;
        taken.push([x, z]);
        const d = Math.hypot(x - HX, z - HZ);
        const c = d < 10 ? '#ffc4ae' : d < 15 ? '#f4d0c8' : d < 20 ? '#d0c8da' : '#aab4d4';
        spots.push({ x, z, ry: (Math.atan2(HX - x, HZ - z) * 180) / Math.PI + (ctx.rnd() - 0.5) * 24, s: 0.95 + ctx.rnd() * 0.3, c, v: Math.floor(ctx.rnd() * 3) });
      }
    for (let v = 0; v < 3; v++) {
      const list = spots.filter((p, i) => p.v === v && (ctx.near || i % 5 === 0)).map((p) => (ctx.near ? p : { ...p, s: p.s * 1.7 }));
      if (list.length) ctx.instances(stiltHouse(ctx, v), list, { glow: 2.4, flicker: 0.12 });
    }
    if (ctx.near) {
      // street lamps with a pool of light
      const lamp = ctx.kit('#2e2a38').cyl(0.035, 0.05, 1.05, { n: 5 }).ball(0.13, { y: 1, c: LAMP, glow: 2.6, n: 6 });
      ctx.instances(lamp, spots.filter((_, i) => i % 4 === 0).map((p) => ({ x: p.x + 0.75, z: p.z + 0.55 })), { glow: 2.6, flicker: 0.2 });
    }
  }

  // ---- warm pipes from the heart, on short trestles
  {
    const k = ctx.kit('#8a5a48');
    for (const [tx, tz] of [[-9, 4], [-13, -11], [17, -13], [8, 15]] as const) {
      const pts = Array.from({ length: 13 }, (_, i) => {
        const t = 0.16 + (0.84 * i) / 12;
        const x = HX + (tx - HX) * t + Math.sin(t * 7) * 0.5;
        const z = HZ + (tz - HZ) * t;
        return [x, ctx.h(x, z) + 0.55, z] as const;
      });
      k.tube(pts, 0.19, { n: 6 });
      for (const p of pts) k.box(0.12, 0.6, 0.45, { x: p[0], y: p[1] - 0.7, z: p[2], c: IRON });
    }
    ctx.mesh(k, {}, { gloss: 0.4 });
  }

  // ---- infirmary
  {
    const k = ctx.kit('#6a5a68');
    k.box(3.4, 1.1, 1.8, { y: 0.35 }).roof(3.8, 0.9, 2.2, { y: 1.45, c: '#343a50' }).roof(3.85, 0.7, 1.7, { y: 1.75, c: SNOW });
    k.windows(2.9, 0.6, 6, 1, { y: 0.6, z: 0.92, c: LAMP, glow: 1.6 });
    k.box(0.14, 0.62, 0.05, { y: 1.3, z: 1.18, c: '#e84a50', glow: 1.4 }).box(0.5, 0.14, 0.05, { y: 1.54, z: 1.19, c: '#e84a50', glow: 1.4 });
    for (const sx of [-2.6, 2.6]) k.cone(0.85, 1.25, { x: sx, z: 0.4, n: 8, c: '#b8a890' }).box(0.3, 0.5, 0.05, { x: sx, z: 1.12, c: LAMP, glow: 1.2 });
    ctx.mesh(k, { x: -9, z: 4, ry: 12, y: ctx.h(-9, 4) - 0.05, s: 1.1 }, { glow: 2.4 });
  }

  // ---- beacon: a double-gourd balloon on its tether
  {
    const x = 18;
    const z = -14;
    const y = ctx.h(x, z);
    const tower = ctx.kit(IRON);
    for (let a = 0; a < 4; a++) tower.beam([Math.sin(a * 1.57 + 0.78) * 1.4, 0, Math.cos(a * 1.57 + 0.78) * 1.4], [0, 4.2, 0], 0.18);
    tower.cyl(0.9, 0.9, 0.25, { y: 3.2, n: 8, c: WOOD }).box(1.8, 0.9, 1.4, { x: 2.2, c: WOOD }).roof(2, 0.6, 1.7, { x: 2.2, y: 0.9, c: SNOW }).windows(1.3, 0.4, 3, 1, { x: 2.2, y: 0.3, z: 0.72, c: LAMP });
    ctx.mesh(tower, { x, z, y: y - 0.1 }, { glow: 2.4 });
    const b = ctx.kit('#c9785a');
    b.lathe([[0.3, 0], [1.5, 1], [1.6, 1.8], [0.75, 2.8], [1.15, 3.5], [1, 4.1], [0.05, 4.6]], { n: 14, c: '#c9785a', tip: '#e8c49a' });
    b.cyl(0.8, 0.8, 0.22, { y: 2.7, n: 14, c: VERDIGRIS }).box(0.9, 0.5, 0.9, { y: -0.9, c: WOOD });
    b.ball(0.38, { y: -0.45, c: '#fff0c0', glow: 2.6, n: 10 });
    for (const sx of [-0.4, 0.4]) b.beam([sx, -0.4, 0], [sx * 2, 0.45, 0], 0.04, { c: IRON });
    const balloon = ctx.mesh(b, { x, z, y: y + 9.5 }, { glow: 2.6 });
    const rope = ctx.kit('#20242e').beam([0, 4.2, 0], [0, 8.8, 0], 0.06);
    ctx.mesh(rope, { x, z, y });
    ctx.tick((t) => (balloon.position.y = y + 9.5 + Math.sin(t * 0.6) * 0.3));
    ctx.glow({ x, z, y: y + 9.2, color: '#ffd890', size: 4, power: 0.6, pulse: 0.3 });
    ctx.beam({ x, z, y: 10, color: '#ffe2a8', height: 16, r: 0.7, power: 0.28 });
  }

  // ---- coal mine in the western wall with a conveyor to the heart
  {
    const x = -19;
    const z = -9;
    const y = ctx.h(x, z);
    const k = ctx.kit(WOOD);
    k.box(3.2, 2.4, 2.4, { x: -0.6, c: '#4a3c40' }).roof(3.6, 1.1, 2.8, { x: -0.6, y: 2.4, c: SNOW });
    k.windows(2.6, 1.2, 4, 2, { x: -0.6, y: 0.6, z: 1.22, c: LAMP });
    // headframe
    for (const sx of [1.5, 3.1]) for (const sz of [-0.7, 0.7]) k.beam([sx + (sx > 2 ? 0.4 : -0.4), 0, sz * 1.5], [sx, 4.6, sz * 0.6], 0.2, { c: IRON });
    k.box(2.2, 0.3, 1.4, { x: 2.3, y: 4.5, c: IRON }).hoop(0.7, 0.12, { x: 2.3, y: 4.8, c: VERDIGRIS }).ball(0.2, { x: 2.3, y: 6.4, c: LAMP, glow: 2.4, n: 6 });
    for (const [cx, cz, r] of [[-3, 1.8, 0.9], [-1.6, 2.6, 0.65]] as const) k.cone(r, r * 0.9, { x: cx, z: cz, n: 7, c: '#16161e' });
    ctx.mesh(k, { x, z, y: y - 0.1, ry: 25 }, { glow: 2.4 });
    const path: [number, number][] = [[-17, -7.5], [-12, -6.5], [-8, -4.5], [-3.8, -2.6]];
    const belt = ctx.kit(IRON);
    path.slice(1).forEach(([bx, bz], i) => {
      const [ax, az] = path[i]!;
      const ya = ctx.h(ax, az) + 1.2;
      const yb = ctx.h(bx, bz) + 1.2;
      belt.beam([ax, ya, az], [bx, yb, bz], 0.42, { c: '#2a2e3c' });
      for (let t = 0; t <= 1; t += 0.25) {
        const px = ax + (bx - ax) * t;
        const pz = az + (bz - az) * t;
        belt.box(0.14, 1.3, 0.14, { x: px, z: pz, y: ctx.h(px, pz) - 0.1 });
      }
    });
    ctx.mesh(belt, {});
    if (ctx.near) {
      const cart = ctx.kit('#6a4434').box(0.5, 0.3, 0.55, { top: 1.2 }).cone(0.24, 0.28, { y: 0.28, c: '#16161e', n: 6 });
      const geo = cart.build();
      const pts = path.map(([px, pz]) => [px, ctx.h(px, pz) + 1.42, pz] as [number, number, number]);
      for (let n = 0; n < 7; n++) {
        const m = ctx.mesh(geo, {});
        ctx.tick((t) => {
          const u = ((t * 0.04 + n / 7) % 1) * 3;
          const i = Math.min(2, Math.floor(u));
          const f = u - i;
          const a = pts[i]!;
          const b = pts[i + 1]!;
          m.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
          m.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]);
        });
      }
    }
  }

  // ---- expedition gate on the southern way out
  {
    const k = ctx.kit(IRON);
    for (const sx of [-2.6, 2.6]) k.box(1, 4, 1, { x: sx, top: 0.7, c: '#4a3c46' }).ball(0.3, { x: sx, y: 4.2, c: LAMP, glow: 2.4, n: 8 });
    k.beam([-2.6, 3.6, 0], [2.6, 3.6, 0], 0.35, { c: VERDIGRIS }).box(1.8, 0.7, 0.2, { y: 2.8, c: WOOD });
    k.box(2, 1.1, 1.5, { x: -4.6, c: WOOD }).roof(2.3, 0.8, 1.8, { x: -4.6, y: 1.1, c: SNOW }).windows(1.4, 0.4, 3, 1, { x: -4.6, y: 0.4, z: 0.77, c: LAMP });
    ctx.mesh(k, { x: 2, z: 25, y: ctx.h(2, 25) - 0.15 }, { glow: 2.4 });
  }

  // ---- ice teeth along the crest
  {
    const k = ctx.kit('#9cc8dc').spire(0.55, 2.4, 5, { tip: '#e4f4fa' }).spire(0.35, 1.4, 5, { x: 0.55, z: 0.2, tip: '#e4f4fa' }).spire(0.3, 1.1, 5, { x: -0.5, z: -0.2, tip: '#e4f4fa' });
    const items: { x: number; z: number; y: number; ry: number; s: number }[] = [];
    for (let i = 0; i < 9000 && items.length < (ctx.near ? 190 : 24); i++) {
      const x = (ctx.rnd() - 0.5) * 90;
      const z = (ctx.rnd() - 0.5) * 80 - 6;
      const sl = ctx.slope(x, z);
      const h = ctx.h(x, z);
      if (sl > 0.7 && h > 2 && h < 9 && Math.hypot(x, z) < 38) items.push({ x, z, y: -0.4, ry: ctx.rnd() * 360, s: 0.5 + ctx.rnd() * 0.9 });
    }
    ctx.instances(k, items, { gloss: 0.6 });
  }

  // ---- Winterhome: a settlement gone cold
  {
    const x = 37;
    const z = -35;
    const k = ctx.kit('#2c3040');
    k.cyl(1.1, 1.6, 2.4, { n: 9, c: '#343848' });
    k.at({ x: 1.6, y: 0.4, rz: -74 }, (q) => q.cyl(0.6, 0.8, 4, { n: 9, c: '#2c3040' }).hoop(0.85, 0.14, { y: 2, c: '#54402e' }));
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAUL;
      const d = 3.2 + (i % 3) * 0.7;
      k.at({ x: Math.sin(a) * d, z: Math.cos(a) * d, ry: i * 67, rz: (ctx.rnd() - 0.5) * 34 }, (q) => {
        q.box(1, 0.5 + ctx.rnd() * 0.4, 0.8, { c: '#3a3034' });
        if (i % 3) q.roof(1.15, 0.5, 1, { y: 0.55, c: '#8c98b0' });
        else q.beam([-0.4, 0.6, 0], [0.2, 1.4, 0.2], 0.1, { c: '#1c1a20' });
      });
    }
    ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.2 });
  }

  // ---- Tesla City: coil masts throwing sparks
  {
    const x = -38;
    const z = -35;
    const y = ctx.h(x, z) - 0.2;
    const k = ctx.kit(IRON);
    const tops: [number, number, number][] = [];
    for (const [dx, dz, h] of [[0, 0, 5.5], [-3, 1.6, 3.6], [2.8, 2, 3.2]] as const) {
      k.cyl(0.18, 0.55, h, { x: x + dx, z: z + dz, y, n: 8 });
      for (let i = 1; i < 5; i++) k.hoop(0.01, 0.01).cyl(0.55 - i * 0.05, 0.55 - i * 0.05, 0.14, { x: x + dx, z: z + dz, y: y + (h * i) / 5, c: '#b0764a', n: 12 });
      k.ball(0.45, { x: x + dx, z: z + dz, y: y + h - 0.1, c: '#9fe0ff', glow: 1.8, n: 10 });
      tops.push([x + dx, y + h + 0.3, z + dz]);
    }
    k.box(2.6, 1.2, 1.6, { x: x + 0.3, z: z + 3.4, y, c: '#3a3450' }).windows(2, 0.5, 4, 1, { x: x + 0.3, z: z + 4.22, y: y + 0.4, c: '#9fe0ff' }).roof(2.9, 0.7, 1.9, { x: x + 0.3, z: z + 3.4, y: y + 1.2, c: SNOW });
    ctx.mesh(k, {}, { glow: 2.4, gloss: 0.4 });
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const) {
      const bolt = ctx.kit('#cdefff');
      const a = tops[i]!;
      const b = tops[j]!;
      bolt.tube(Array.from({ length: 10 }, (_, n) => {
        const t = n / 9;
        const jit = n && n < 9 ? 0.6 : 0;
        return [a[0] + (b[0] - a[0]) * t + (ctx.rnd() - 0.5) * jit, a[1] + (b[1] - a[1]) * t + (ctx.rnd() - 0.5) * jit * 2, a[2] + (b[2] - a[2]) * t + (ctx.rnd() - 0.5) * jit] as const;
      }), 0.05, { glow: 1, n: 4 });
      const m = ctx.mesh(bolt, {}, { glow: 4 });
      ctx.tick((t) => (m.visible = Math.sin(t * (7 + i * 3) + j * 2) > 0.1));
    }
    ctx.glow({ x, z, y: y + 5.6, color: '#8fd8ff', size: 4.5, power: 0.55, pulse: 0.4 });
  }

  // ---- striders on their rounds
  {
    const routes = [
      { cx: -13, cz: 12, rx: 6, rz: 3.5, v: 0.09, s: 0.95 },
      { cx: 13, cz: 7, rx: 5, rz: 6, v: -0.08, s: 0.85 },
      { cx: -20, cz: -6, rx: 3, rz: 4, v: 0.11, s: 0.75 },
    ];
    for (const r of routes.slice(0, ctx.near ? 3 : 1)) {
      const g = strider(ctx, r.s);
      ctx.tick((t) => {
        const a = t * r.v + r.cx;
        const x = r.cx + Math.cos(a) * r.rx;
        const z = r.cz + Math.sin(a) * r.rz;
        g.position.set(x, ctx.h(x, z), z);
        g.rotation.y = Math.atan2(-Math.sin(a) * r.rx * r.v, Math.cos(a) * r.rz * r.v);
      });
    }
  }

  // ---- search parties with sleds and lanterns
  if (ctx.near) {
    const k = ctx.kit(WOOD);
    k.box(0.55, 0.22, 1.1, { y: 0.12, z: -0.9 }).box(0.5, 0.25, 0.6, { y: 0.34, z: -1, c: '#8a7a68' });
    for (let i = 0; i < 3; i++) k.box(0.18, 0.55, 0.18, { x: i % 2 ? 0.25 : -0.25, z: i * 0.55, c: '#241c24' }).ball(0.12, { x: i % 2 ? 0.25 : -0.25, y: 0.52, z: i * 0.55, c: '#b06a50', n: 6 });
    k.ball(0.15, { y: 0.7, z: 1.15, c: LAMP, glow: 3, n: 6 });
    const geo = k.build();
    const routes: [number, number, number][][] = [
      [[2, 0, 28], [3, 0, 40], [20, 0, 38], [38, 0, 20], [40, 0, -10], [38, 0, -30]],
      [[-38, 0, -30], [-42, 0, -12], [-40, 0, 18], [-22, 0, 38], [2, 0, 40]],
    ];
    routes.forEach((route, i) => {
      for (let n = 0; n < 2; n++) {
        const m = ctx.mesh(geo, { s: 1.2 }, { glow: 3 });
        ctx.travel(m, route.map(([x, , z]) => [x + n * 0.4, 0, z + n * 1.6] as [number, number, number]), { speed: 1.1 + i * 0.2, ground: true });
      }
    });
  }

  ctx.plant('snowpine', { n: 900, size: [0.6, 1.5], maxSlope: 0.8, area: (x, z) => (Math.hypot(x, z) > 36 && ctx.h(x, z) > 3 ? (Math.sin(x * 0.23) * Math.cos(z * 0.19) > 0.15 ? 1 : 0.04) : 0), tint: ['#9aa8c4', '#c0cce0'] });
  ctx.plant('boulder', { n: 420, size: [0.2, 0.7], maxSlope: 1.4, area: (x, z) => (Math.hypot(x, z) > 27 ? 1 : 0), tint: ['#6a7490', '#48506a'] });

  ctx.weather({ kind: 'snow', amount: 1.5, reach: 52, height: 26, speed: 3 });
  ctx.clouds({ y: 24, n: 6, reach: 70, alpha: 0.3, hole: 0.65, color: '#8f9cc4' });
};
export default build;

