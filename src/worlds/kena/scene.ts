import { Kit } from '../../engine/kit';
import { giantTree } from '../../engine/models';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { seedlings } from './spirits';

type P3 = [number, number, number];
const WARM = '#ffc46a';
const BLUE = '#7ae8ff';
const STONE = '#8d938a';
const WOOD = '#5a3f2c';

/** A round house: stone ring, plaster drum, a tall curling moss roof with a little finial. */
function roundHouse(k: Kit, x: number, z: number, ry: number, s: number, roof: string, roofTip: string): void {
  k.at({ x, z, ry, s }, () => {
    k.cyl(0.82, 0.9, 0.3, { c: STONE, n: 9, smooth: false });
    k.cyl(0.72, 0.76, 0.75, { c: '#d9c8a4', y: 0.3, n: 11 });
    k.lathe([[1.18, 0.9], [0.9, 1.14], [0.55, 1.55], [0.28, 2.05], [0.14, 2.45], [0.01, 2.62]], { c: roof, n: 11, smooth: true, ao: 0.25 });
    k.lathe([[1.22, 0.86], [1.14, 0.98], [0.98, 1.06]], { c: roofTip, n: 11, open: true, ao: 0 });
    k.tube([[0, 2.55, 0], [0.12, 2.86, 0], [0.34, 2.94, 0]], 0.05, { c: WOOD, n: 4 });
    k.box(0.34, 0.55, 0.1, { y: 0.3, z: 0.75, c: '#3a2618' }).hoop(0.17, 0.05, { y: 0.68, z: 0.8, arc: 180, c: WOOD });
    for (const sx of [-1, 1]) k.ball(0.11, { x: sx * 0.46, y: 0.6, z: 0.6, c: WARM, glow: 1.3, ao: 0, n: 8 });
    k.ball(0.09, { x: 0.34, y: 2.72, c: WARM, glow: 1.6, ao: 0, n: 7 });
  });
}

function village(ctx: WorldCtx): void {
  const y = 3.4;
  const k = ctx.kit(STONE);
  const spots: [number, number, number, number, number][] = [
    [-5.2, 1.6, 40, 1.15, 0], [-3.4, 6.2, 20, 0.95, 1], [0.8, 7.6, -5, 1.05, 2], [4.6, 5.4, -35, 1.2, 0], [5.6, 0.6, -60, 0.9, 1], [-6.0, -2.8, 65, 0.85, 2], [3.4, -2.4, -30, 0.8, 0],
  ];
  const roofs = [['#46703a', '#8aa04a'], ['#2f6a5a', '#6aa890'], ['#7a5a34', '#b0884a']] as const;
  for (const [x, z, ry, s, c] of spots) roundHouse(k, x, z, ry, s, roofs[c]![0], roofs[c]![1]);
  // well and lantern posts
  k.cyl(0.55, 0.6, 0.4, { x: -0.6, z: 3.4, c: STONE, n: 8, smooth: false }).cyl(0.42, 0.42, 0.06, { x: -0.6, z: 3.4, y: 0.4, c: '#7ae8ff', glow: 0.7, n: 10 });
  for (const [x, z] of [[-2.4, 1.6], [1.8, 2.2], [1.2, 5.2], [-2.4, 4.6], [3, 1], [-0.4, -1.4]] as const) {
    k.cyl(0.05, 0.07, 1.1, { x, z, c: WOOD, n: 5 }).beam([x, 1.05, z], [x + 0.34, 1.18, z], 0.06, { c: WOOD }).ball(0.13, { x: x + 0.34, y: 0.85, z, c: WARM, glow: 1.8, ao: 0, n: 8 });
  }
  ctx.mesh(k, { y: y - 0.08 }, { glow: 2.6 });
  ctx.glow({ x: 0, y: 4.6, z: 3, color: WARM, size: 7, power: 0.13 });
  if (ctx.near) {
    ctx.fire({ x: 1.2, z: 3.4, size: 0.3 });
    for (const [x, z] of [[-5.2, 1.6], [4.6, 5.4]] as const) ctx.plume({ x: x - 0.1, y: y + 3, z, color: '#dfe4da', n: 10, size: [0.2, 0.9], height: 3, alpha: 0.3 });
    // the plank bridge over the brook, with rope rails
    const b = ctx.kit(WOOD);
    for (let i = 0; i < 13; i++) {
      const u = (i - 6) / 6;
      b.box(1.5, 0.12, 0.36, { z: u * 2.3, y: (1 - u * u) * 0.55, c: i % 2 ? '#7a5838' : '#6a4a30', rx: u * 24 });
    }
    for (const sx of [-0.72, 0.72]) {
      for (const u of [-1, 0, 1]) b.cyl(0.07, 0.07, 0.8, { x: sx, z: u * 2.2, y: (1 - u * u) * 0.55, n: 5 });
      b.tube([[sx, 0.75, -2.2], [sx, 0.95, -1.1], [sx, 1.32, 0], [sx, 0.95, 1.1], [sx, 0.75, 2.2]], 0.035, { c: '#c8b080', n: 4 });
    }
    ctx.mesh(b, { x: -3.6, z: 11.2, y: ctx.h(-3.6, 8.6) + 0.05, ry: -20 });
  }
}

/** The hero: an old tree behind the village, hung with strings of lanterns. */
function lanternTree(ctx: WorldCtx): void {
  const x = 0;
  const z = -9.5;
  const y = ctx.h(x, z) - 0.2;
  const { wood, crown } = giantTree({ h: 17, r: 9.5, bark: '#6a5240', leaf: '#1c4a3a', leafTip: '#7ab86a', limbs: 10, roots: 9, seed: 11, leaves: ctx.near ? 0.85 : 0.25 });
  ctx.mesh(wood, { x, y, z }, { paint: 1 });
  ctx.mesh(crown, { x, y, z }, { leaf: 1, thin: 0.6 });
  const l = ctx.kit('#c8b890');
  const n = 34;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const r = 2.5 + 5.6 * Math.sqrt((i + 0.5) / n);
    const top = 11.6 - (r - 2.5) * 0.35 + (i % 3) * 0.5;
    const drop = 3.4 + ((i * 7) % 5) * 0.7;
    const px = Math.sin(a) * r;
    const pz = Math.cos(a) * r;
    const c = i % 3 ? BLUE : WARM;
    l.tube([[px, top, pz], [px, top - drop, pz]], 0.022, { n: 3, c: '#3a3228' });
    l.ball(0.32, { x: px, z: pz, y: top - drop - 0.55, c, glow: 1.8, squash: 1.15, ao: 0, n: 8 });
    l.cyl(0.1, 0.14, 0.09, { x: px, z: pz, y: top - drop + 0.03, c: '#3a3228', n: 6 });
  }
  ctx.mesh(l, { x, y, z }, { glow: 2.2, paint: 0 });
  ctx.glow({ x, y: y + 9, z: z + 1, color: BLUE, size: 11, power: 0.14, pulse: 0.15 });
  // a rope with paper pennants round the trunk, and a small shrine stone at its foot
  const s = ctx.kit(STONE);
  s.hoop(1.25, 0.11, { y: 2.2, z: -1.25, rx: 90, c: '#e0d0a0' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    s.box(0.16, 0.45, 0.04, { x: Math.sin(a) * 1.3, z: Math.cos(a) * 1.3, y: 1.72, ry: (a * 180) / Math.PI, c: i % 2 ? '#f0ead8' : '#8ad8c0', ao: 0 });
  }
  for (const sx of [-1.6, 1.6]) s.cyl(0.18, 0.28, 0.6, { x: sx, z: 2.2, n: 6, smooth: false }).box(0.42, 0.34, 0.42, { x: sx, z: 2.2, y: 0.6, c: BLUE, glow: 1 }).spire(0.42, 0.3, 4, { x: sx, z: 2.2, y: 0.94, ry: 45 });
  ctx.mesh(s, { x, y: y + 0.1, z }, { glow: 2.4 });
}

/** A ring of pale stone on the summit, a path of lamps leading up to it. */
function moonGate(ctx: WorldCtx): void {
  const x = 2;
  const z = -31;
  const y = ctx.h(x, z);
  const k = ctx.kit('#aab4b4');
  k.cyl(3.0, 3.3, 0.35, { n: 8, smooth: false }).cyl(2.4, 2.6, 0.3, { y: 0.35, n: 8, smooth: false });
  k.hoop(2.5, 0.42, { y: 0.45, arc: 360, c: '#c4ccc4', n: 30 });
  k.hoop(1.98, 0.08, { y: 0.97, c: BLUE, glow: 1.6, n: 30 });
  k.ball(0.45, { y: 5.6, c: '#e8fff8', glow: 1.8, ao: 0 });
  for (const sx of [-1, 1]) {
    k.box(0.8, 2.4, 0.8, { x: sx * 3.0, c: '#8a9698', top: 0.7 }).eaves(1.5, 0.55, 1.5, { x: sx * 3.0, y: 2.4, c: '#35605a' }).ball(0.16, { x: sx * 3.0, y: 1.8, z: 0.42, c: BLUE, glow: 1.6, ao: 0, n: 8 });
  }
  ctx.mesh(k, { x, y: y - 0.1, z }, { glow: 2.4, gloss: 0.15 });
  ctx.beam({ x, z, y: 3, color: '#9af0ff', height: 13, r: 0.7, power: 0.3 });
  ctx.glow({ x, y: y + 3, z, color: BLUE, size: 5, power: 0.22, pulse: 0.2 });
  const lamp = ctx.kit('#77807c');
  lamp.cyl(0.09, 0.15, 0.55, { n: 6 }).box(0.26, 0.24, 0.26, { y: 0.55, c: WARM, glow: 1.4 }).spire(0.28, 0.2, 4, { y: 0.79, ry: 45 });
  ctx.instances(lamp, ([[2, -11.5], [5, -14], [8, -18], [5, -21], [2, -23.5], [4.8, -26], [7, -28], [4.6, -29.6]] as const).map(([px, pz]) => ({ x: px, z: pz, y: -0.05, s: 1.1 })), { glow: 2.6 });
}

/** What is left of the mill: a leaning stone drum, three of four sails, the bell of the fields beside it. */
function mill(ctx: WorldCtx): void {
  const k = ctx.kit('#b8ac92');
  k.cyl(1.9, 2.2, 0.5, { n: 10, smooth: false, c: STONE }).lathe([[1.75, 0.5], [1.5, 2.6], [1.25, 4.6]], { n: 12, smooth: true });
  k.lathe([[1.75, 4.5], [1.4, 4.85], [0.8, 5.7], [0.35, 6.6], [0.02, 7.1]], { c: '#2f6a5a', n: 12, smooth: true }).hoop(1.4, 0.12, { rx: 90, y: 4.62, z: -1.4, c: WOOD, n: 16 });
  k.box(0.8, 1.3, 0.12, { y: 0.45, z: 1.72, c: '#3a2618' });
  for (const [y, z] of [[2.5, 1.5], [3.7, 1.36]] as const) k.ball(0.2, { y, z, c: WARM, glow: 1.2, ao: 0, n: 8 });
  k.cyl(0.16, 0.16, 1.1, { rx: 90, y: 4.35, z: 1.1, c: WOOD, n: 8 });
  // rubble where one side has come down
  for (let i = 0; i < 12; i++) k.rock(0.22 + (i % 4) * 0.08, { x: 1.9 + Math.sin(i * 2.4) * 0.9, z: -0.6 + Math.cos(i * 2.4) * 1.1, c: '#a89c84', seed: i });
  ctx.mesh(k, { x: 27, z: 1.5, ground: true, y: -0.1, rz: 4, ry: 8 }, { glow: 2.2 });
  const sails = ctx.kit(WOOD);
  for (const a of [0, 1, 2]) sails.at({ rz: a * 90 }, (q) => {
    q.beam([0, 0, 0], [0, 3.3, 0], 0.12, { c: WOOD });
    for (let i = 0; i < 6; i++) q.beam([0, 0.75 + i * 0.48, 0], [0.75, 0.75 + i * 0.48, 0], 0.05, { c: WOOD });
    q.face([[0.04, 0.8, 0.03], [0.72, 0.8, 0.03], [0.72, a === 1 ? 1.9 : 3.1, 0.03], [0.04, a === 1 ? 2.2 : 3.1, 0.03]], { c: '#e8dcc0', ao: 0 }).face([[0.04, a === 1 ? 2.2 : 3.1, 0.02], [0.72, a === 1 ? 1.9 : 3.1, 0.02], [0.72, 0.8, 0.02], [0.04, 0.8, 0.02]], { c: '#cfc2a4', ao: 0 });
  });
  sails.at({ rz: 270 }, (q) => q.beam([0, 0, 0], [0, 1.2, 0], 0.12, { c: WOOD }));
  const hub = ctx.mesh(sails, { x: 27 - 0.05, z: 1.5 + 1.75, y: ctx.h(27, 1.5) + 4.2, ry: 8 }, {});
  ctx.tick((t) => (hub.rotation.z = t * 0.22));
  // low field walls, partly fallen
  const w = ctx.kit(STONE);
  w.wall([[20, -2], [23, -4.5], [28, -5]], 0.4, 0.25, { merlon: 0 }).wall([[31, -2], [33, 3], [31, 9]], 0.4, 0.25, { merlon: 0 }).wall([[27, 10], [22, 9]], 0.35, 0.25, { merlon: 0 });
  ctx.mesh(w, { y: 3.55 });
}

/** The forge: smithy with a domed furnace. */
function kiln(ctx: WorldCtx): void {
  const k = ctx.kit('#8a5a44');
  k.ball(1.5, { half: true, squash: 1.1, c: '#a86a4a' }).cyl(0.34, 0.48, 1.6, { y: 1.3, c: '#6a4638', n: 8 });
  k.ball(0.55, { z: 1.2, y: -0.05, half: true, c: '#ff8a2a', glow: 1.6 }).hoop(0.6, 0.16, { z: 1.45, y: -0.05, arc: 180, c: '#5a3a2c' });
  k.box(2.2, 1.3, 1.8, { x: -2.6, c: '#b8a284' }).roof(2.7, 1.2, 2.3, { x: -2.6, y: 1.3, c: '#35605a' }).windows(1.6, 0.6, 3, 1, { x: -2.6, z: 0.92, y: 0.35, c: WARM });
  for (let i = 0; i < 6; i++) k.ball(0.18, { x: 1.9 + (i % 3) * 0.42, z: 0.9 - Math.floor(i / 3) * 0.5, c: ['#7ae8ff', '#8affb0', '#ffb0c8'][i % 3]!, glow: 0.8, n: 9 });
  ctx.mesh(k, { x: 27.6, z: -15, ground: true, y: -0.05, ry: -8 }, { glow: 2.6, gloss: 0.25 });
  ctx.glow({ x: 27.6, y: ctx.h(27.6, -15) + 0.8, z: -13.4, color: '#ff8a2a', size: 3, power: 0.45, pulse: 0.2 });
  ctx.plume({ x: 27.6, y: ctx.h(27.6, -15) + 3.1, z: -15, color: '#c8c4bc', n: 18, size: [0.35, 1.7], height: 6, alpha: 0.4 });
}

/** Seven standing stones round a light. */
function stoneRing(ctx: WorldCtx): void {
  const k = ctx.kit('#7c8880');
  k.ring(7, 2.1, (q, i) => q.box(0.55, 1.4 + (i % 3) * 0.35, 0.34, { top: 0.65, rz: (i % 2 ? 4 : -5) }).ball(0.09, { y: 0.9, z: 0.18, c: BLUE, glow: 1.6, ao: 0, n: 7 }));
  k.cyl(0.7, 0.8, 0.25, { n: 7, smooth: false }).ball(0.2, { y: 0.8, c: '#e8fff8', glow: 2, ao: 0, n: 10 });
  ctx.mesh(k, { x: 20, z: 27, ground: true, y: -0.05 }, { glow: 2.4 });
  ctx.glow({ x: 20, y: ctx.h(20, 27) + 1, z: 27, color: BLUE, size: 3, power: 0.3, pulse: 0.3 });
}

/** Taro's tree: bare, sick, held by thorns that glow from inside. */
function thorns(ctx: WorldCtx): void {
  {
    const { wood, crown } = giantTree({ h: 13, r: 6.5, bark: '#3a2a2e', leaf: '#3c1a20', leafTip: '#8e3a34', limbs: 9, roots: 8, seed: 23, leaves: ctx.near ? 0.24 : 0.1 });
    ctx.mesh(wood, { x: -20.5, z: -20, ground: true, y: -0.3, rz: -4 }, { paint: 1 });
    ctx.mesh(crown, { x: -20.5, z: -20, ground: true, y: -0.3, rz: -4 }, { leaf: 1, thin: 0.7 });
  }
  const big = ctx.kit('#4a1c24');
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = i < 3 ? 1.2 : 3 + (i % 3) * 1.2;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    const h = i < 3 ? 4.6 - i * 0.5 : 2 + (i % 4) * 0.5;
    const p: P3[] = [[x, -0.6, z], [x * 1.35, h * 0.55, z * 1.35], [x * 1.05, h, z * 1.05], [x * 0.6, h * 0.9, z * 0.6]];
    big.tube(p, (t) => 0.36 * (1 - t * 0.9) * (h / 3.4), { c: '#2a1418', tip: '#b8343a', n: 6 });
    for (let j = 1; j < 4; j++) {
      const q = p[j - 1]!;
      const e = p[j]!;
      const m: P3 = [(q[0] + e[0]) / 2, (q[1] + e[1]) / 2, (q[2] + e[2]) / 2];
      big.tube([m, [m[0] + Math.sin(a + j * 2) * 0.55, m[1] + 0.3, m[2] + Math.cos(a + j * 2) * 0.55]], (t) => 0.1 * (1 - t), { c: '#e8806a', n: 4 });
    }
  }
  big.ball(0.9, { y: 0.2, squash: 1.2, c: '#e8b8a0', glow: 0.35 }).hoop(0.91, 0.06, { y: 1.3, z: -0.91, rx: 90, c: '#ff4a3a', glow: 1.8 });
  ctx.mesh(big, { x: -23, z: -22, ground: true }, { glow: 2.4, gloss: 0.2 });
  ctx.glow({ x: -23, y: ctx.h(-23, -22) + 1.6, z: -22, color: '#ff3a30', size: 5.5, power: 0.25, pulse: 0.3 });
  if (ctx.near) {
    const small = ctx.kit('#3a1a20');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6;
      small.tube([[0, 0, 0], [Math.sin(a) * 0.35, 0.55, Math.cos(a) * 0.35], [Math.sin(a) * 0.2, 0.85 + (i % 2) * 0.2, Math.cos(a) * 0.2]], (t) => 0.07 * (1 - t), { c: '#2c161a', tip: '#c8443c', n: 4 });
    }
    ctx.plant(small, { mask: 'thorn', n: 260, size: [0.6, 1.8], maxSlope: 2 });
    ctx.plume({ x: -23, y: ctx.h(-23, -22), z: -22, color: '#7a2c30', n: 18, size: [1, 3], height: 3, spread: 4, alpha: 0.28, life: 9 });
  }
}

const build: SceneBuilder = (ctx) => {
  village(ctx);
  lanternTree(ctx);
  moonGate(ctx);
  mill(ctx);
  kiln(ctx);
  stoneRing(ctx);
  thorns(ctx);

  // the veil fall and the river's end over the edge of the block
  const fallTop = ctx.h(-33, -9);
  ctx.fall([[-33.4, fallTop + 0.3, -9.4], [-31.8, fallTop + 0.1, -9], [-30.6, fallTop - 2.5, -8.6], [-29.6, ctx.h(-28, -8) + 0.2, -8.2]], { w: 2.0 });
  ctx.fall([[24.8, 3.0, 41.5], [25.4, 2.6, 43.6], [26.4, -1, 46], [26.8, -7, 46.6]], { w: 1.6 });
  if (ctx.near) {
    ctx.plume({ x: -29.4, y: ctx.h(-28, -8), z: -8, color: '#eef6f4', n: 16, size: [0.5, 1.8], height: 2, spread: 0.8, alpha: 0.35, life: 4 });
  }

  // ---- the little ones
  {
    const sits: [number, number, number, number][] = [];
    const hop: [number, number, number, number][] = [];
    const group = (list: typeof sits, cx: number, cz: number, r: number, n: number, s: number) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996;
        const d = r * Math.sqrt((i + 0.5) / n);
        list.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, -0.03, s * (0.75 + ctx.rnd() * 0.5)]);
      }
    };
    if (ctx.near) {
      group(hop, -0.5, 4.8, 3, 9, 0.62);
      group(sits, 0, 2, 6.5, 14, 0.55);
      group(sits, 0, -6.4, 2.8, 9, 0.6);
      group(hop, -18, 22, 4, 6, 0.7);
      group(sits, -20, 25, 6, 12, 0.6);
      group(sits, 25, 5, 6, 10, 0.55);
      group(hop, 20, 27, 3.4, 5, 0.55);
      group(sits, -27, -4, 2.5, 6, 0.55);
      group(sits, 26, -12, 2.5, 5, 0.5);
      group(sits, 3, -30, 2.4, 5, 0.55);
      group(sits, -14, -14, 3, 6, 0.55);
      // on the roofs, the bell tower and the bridge
      for (const [x, z, y, s] of [[-5.2, 1.6, 3.35, 0.5], [4.6, 5.4, 3.5, 0.55], [0.8, 7.6, 3.05, 0.45], [25.2, 5.2, 0, 0.55], [-3.6, 11.2, ctx.h(-3.6, 8.6) + 0.6 - ctx.h(-3.6, 11.2), 0.6]] as const) sits.push([x, z, y, s]);
    } else {
      group(sits, 0, 4, 5, 4, 1.4);
    }
    seedlings(ctx, sits, hop);
  }

  // ---- Forgotten Forest: glowing blossoms as tall as the trees, a mossy arch on the way in
  {
    const k = ctx.kit('#3a6a4a');
    for (const [x, z, h, c] of [[-20, 21, 3.4, BLUE], [-16.5, 25.5, 2.6, '#b0a0ff'], [-23.5, 26, 3.0, '#8affd0'], [-13.5, 20.5, 2.2, BLUE], [-26, 21, 2.4, '#b0a0ff'], [-18, 30, 2.8, BLUE], [-22.5, 17, 2.0, '#8affd0']] as const) {
      const y = ctx.h(x, z) - 0.1;
      const lean = Math.sin(x * 3) * 0.5;
      k.tube([[x, y, z], [x + lean * 0.4, y + h * 0.6, z + 0.2], [x + lean, y + h, z + 0.5]], (t) => 0.13 - 0.06 * t, { n: 6, c: '#2f5a44' });
      // hanging bells instead of flat stars: a curled stalk, a cupped blossom, a light inside
      const bx = x + lean;
      const bz = z + 0.5;
      k.tube([[bx, y + h, bz], [bx + 0.25, y + h + 0.3, bz + 0.3], [bx + 0.4, y + h + 0.05, bz + 0.55]], 0.06, { n: 5, c: '#2f5a44' });
      k.at({ x: bx + 0.4, y: y + h - 0.62, z: bz + 0.55 }, (q) => {
        q.lathe([[0.55, 0], [0.4, 0.12], [0.34, 0.4], [0.18, 0.62], [0.02, 0.7]], { c, n: 9, smooth: true, glow: 0.45, ao: 0 });
        q.ball(0.17, { y: -0.02, c: '#fff4c0', glow: 1.6, n: 8, ao: 0 });
      });
      if (ctx.near) ctx.glow({ x: x + lean + 0.4, y: y + h - 0.4, z: z + 1.05, color: c, size: 2.4, power: 0.24, pulse: 0.2 });
    }
    k.at({ x: -17, z: 19.5, y: ctx.h(-17, 19.5) - 0.2, ry: -30 }, (q) => q.box(0.8, 2.6, 0.8, { x: -1.5, c: STONE, top: 0.85 }).box(0.8, 2.3, 0.8, { x: 1.5, c: STONE, top: 0.85 }).hoop(1.5, 0.4, { y: 0.95, arc: 180, c: '#6f8a72', n: 14 }));
    ctx.mesh(k, {}, { glow: 2.2 });
  }

  // ---- forests
  ctx.plant('broad', { mask: 'wood', n: 3600, size: [0.8, 1.9], tint: ['#ffffff', '#d0f0c8', '#a8d8b8', '#f0f0b0'], maxH: 10, far: true });
  ctx.plant('pine', { mask: 'wood', n: 1800, size: [0.9, 2.0], tint: ['#c0e8d8', '#ffffff'], seed: 2 });
  ctx.plant('pine', { mask: 'deep', n: 900, size: [1.3, 2.6], tint: ['#98d8d0', '#78b8b0', '#b8e8d0'], seed: 8 });
  ctx.plant('spruce', { mask: 'deep', n: 700, size: [0.9, 1.7], tint: ['#b8e8e0', '#90c8c0'] });
  ctx.plant('pine', { mask: 'pine', n: 1400, size: [0.55, 1.2], tint: ['#d8f0f0'] });
  ctx.plant('sakura', { area: (x, z) => (Math.hypot(x + 1, z - 3) > 7 && Math.hypot(x + 1, z - 3) < 12 ? 1 : 0), n: 46, size: [1.3, 2.2], far: true });
  ctx.plant('bamboo', { area: (x, z) => (Math.hypot(x - 11, z + 12) < 5 ? 1 : 0), n: 160, size: [1.4, 2.4] });
  ctx.plant('bush', { mask: 'wood', n: 1500, size: [0.4, 0.9], seed: 3 });
  ctx.plant('boulder', { n: 420, size: [0.2, 0.8], maxSlope: 1.4, tint: ['#c8d8c8', '#a8b8a8'] });
  if (ctx.near) {
    const bloom = ctx.kit('#3a6a4a');
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      bloom.tube([[0, 0, 0], [Math.sin(a) * 0.16, 0.32 + i * 0.1, Math.cos(a) * 0.16]], 0.022, { n: 3 }).ball(0.08, { x: Math.sin(a) * 0.16, z: Math.cos(a) * 0.16, y: 0.28 + i * 0.1, c: ['#7ae8ff', '#b0a0ff', '#e8ffb0'][i]!, glow: 1.4, ao: 0, n: 6, squash: 0.7 });
    }
    ctx.plant(bloom, { area: (x, z) => (Math.hypot(x + 20, z - 24) < 12 ? 1 : Math.hypot(x, z + 9) < 8 ? 0.6 : 0.03), n: 420, size: [0.5, 1.3] });
    const tuft = ctx.kit('#5a7a30');
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      tuft.tris([[-0.04, 0, 0], [0.04, 0, 0], [Math.sin(a) * 0.18, 0.3 + (i % 3) * 0.08, Math.cos(a) * 0.18]], { c: '#46662a', tip: '#c8d060', ao: 0.3 });
    }
    ctx.plant(tuft, { mask: 'meadow', n: 1100, size: [0.6, 1.2], seed: 4 });
  }

  ctx.weather({ kind: 'fireflies', amount: 0.8, reach: 36, height: 11, y: 3, color: '#b8ffd8' });
  ctx.weather({ kind: 'petals', amount: 0.25, reach: 26, height: 14, y: 3 });
  ctx.clouds({ y: 1.5, n: 16, reach: 66, size: 1.1, alpha: 0.6, hole: 0.8 });
  ctx.clouds({ y: 13, n: 5, reach: 46, size: 0.6, alpha: 0.3, hole: 0.65 });
  ctx.birds({ x: 4, y: 16, z: -12, n: 11, r: 15, color: '#f0f4f0' });
};
export default build;
