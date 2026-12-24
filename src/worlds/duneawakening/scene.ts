import type { SceneBuilder } from '../../engine/world';
import { arrakeen, homestead, riftVillage, shrine, wallFort, wreck } from './outposts';
import { BONE, COPPER, METAL, STONE, TEAL, bunker, harvester, thopter, worm } from './things';

const build: SceneBuilder = (ctx) => {
  worm(ctx, 4.9, 1.8, -65);

  // ---- ornithopters on their rounds
  if (ctx.near) {
    for (const [r, y, v, sc, cx, cz] of [[13, 9, 0.11, 0.8, -20, -10], [10, 13, -0.14, 0.7, 24, -19], [8, 7, 0.17, 0.65, -10, 24]] as const) {
      const f = thopter(ctx, sc);
      ctx.tick((t) => {
        const a = t * v + cx;
        f.position.set(cx + Math.cos(a) * r, y + Math.sin(t * 1.1 + cx) * 0.3, cz + Math.sin(a) * r);
        f.rotation.set(0, -a + (v > 0 ? 0 : Math.PI), v > 0 ? -0.2 : 0.2);
      });
    }
  }

  harvester(ctx, -11, 15, 55);

  // ---- spice: glittering grains over the beds
  if (ctx.near) {
    const grain = ctx.kit('#ff9a2a').cone(0.09, 0.12, { n: 4, glow: 1, ao: 0 });
    const items: { x: number; z: number; y: number; s: number; ry: number }[] = [];
    for (let i = 0; i < 40000 && items.length < 900; i++) {
      const x = (ctx.rnd() - 0.5) * 80;
      const z = (ctx.rnd() - 0.5) * 80;
      if (ctx.mask('spice', x, z) > 0.45) items.push({ x, z, y: 0, s: 0.4 + ctx.rnd() * 0.9, ry: ctx.rnd() * 90 });
    }
    if (items.length) ctx.instances(grain, items, { glow: 1.8, flicker: 0.7 });
    for (const [x, z] of [[-9, 11], [22, -5], [16, 15]] as const) ctx.plume({ x, z, y: ctx.h(x, z) + 0.2, color: '#e86a1c', hot: '#ffa83c', n: 12, size: [1.4, 3.6], height: 1.4, spread: 2.6, life: 9, alpha: 0.26, drift: [1, 0.4] });
  }

  // ---- outposts on the rock islands
  const lit: [number, number][] = [];
  const outpost = (x: number, z: number, ry: number, build: (k: ReturnType<typeof ctx.kit>) => void) => {
    const k = ctx.kit(STONE);
    build(k);
    ctx.mesh(k, { x, z, ry, y: ctx.h(x, z) - 0.15 }, { glow: 2.4 });
    lit.push([x, z]);
  };

  homestead(ctx, 0, 31);
  shrine(ctx, 27.5, 14.5, 35);

  // Mysa Tarill: mining station
  outpost(-29, 30, 30, (k) => {
    bunker(k, 2.2, 1.2, 1.7);
    for (const s of [-1, 1]) k.beam([s * 0.9 + 1.8, 0, -0.6], [1.8, 3.4, -0.6], 0.2, { c: METAL }).beam([s * 0.9 + 1.8, 0, 0.6], [1.8, 3.4, -0.6], 0.14, { c: METAL });
    k.cyl(0.12, 0.12, 2.6, { x: 1.8, y: 0.3, z: -0.55, c: COPPER, n: 6 });
    for (let i = 0; i < 4; i++) k.box(0.55, 0.45, 0.55, { x: -1.9 + (i % 2) * 0.65, z: 0.5 + Math.floor(i / 2) * 0.65, c: i % 2 ? TEAL : COPPER });
  });

  // Jabal Eifrit: camp on the crag with cave mouths
  outpost(-23.5, 1.5, 18, (k) => {
    bunker(k, 1.6, 1.5, 1.4, { c: '#9a6a48' });
    k.tower(0.5, 3, { x: 1.4, z: -0.4, c: '#8a5a3e', n: 8, merlons: 6 });
    for (const [x, z] of [[-1.6, 0.9], [0.4, 1.7]] as const) k.cone(0.6, 0.8, { x, z, n: 6, c: '#a63d28' });
  });
  if (ctx.near) {
    ctx.fire({ x: -22.3, z: 3, size: 0.45 });
    ctx.fire({ x: 1.4, z: 33.8, size: 0.4 });
  }

  wreck(ctx, -1, -8.5);

  // O'odham: green pocket with water-catching masts
  outpost(18.5, -26, -10, (k) => {
    bunker(k, 2, 1.3, 1.6, { c: '#c4a272' });
    k.ball(1.1, { x: 2.2, z: 0.4, half: true, c: '#7fc0b0', glow: 0.25, n: 14 });
    for (const [x, z] of [[-2.4, 0.5], [-1.7, -1.7], [1.2, -2.2]] as const) {
      k.cyl(0.07, 0.1, 2.8, { x, z, c: METAL, n: 6 }).lathe([[0.1, 0], [0.75, 0.7]], { x, z, y: 2.5, c: BONE, n: 10, open: true });
    }
  });

  wallFort(ctx, 0, -37.2);

  // Hagga-Graben: two hanging platforms and the bridge between them
  riftVillage(ctx, [-37.5, Math.max(3.5, ctx.h(-37.5, -28.5)), -28.5], [-32.6, 4.6, -37.6]);

  // ---- the two settlements in the south
  arrakeen(ctx, 22, 34);
  // Harko Village: round, dark, smoking
  {
    const k = ctx.kit('#5c5250');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const x = Math.sin(a) * 4.1;
      const z = Math.cos(a) * 4.1;
      k.lathe([[0.95, 0], [1, 1], [0.6, 1.6], [0.05, 1.75]], { x, z, n: 10, c: i % 2 ? '#5c5250' : '#4a4244' });
      k.windows(0.9, 0.3, 3, 1, { x: x * 1.245, z: z * 1.245, ry: (a * 180) / Math.PI, y: 0.45, c: '#ff5a38' });
    }
    k.cyl(1.7, 2.1, 2.6, { c: '#3e383a', n: 12 }).hoop(0.01, 0.01).cyl(1.9, 1.9, 0.3, { y: 2.6, c: '#8a2f22', n: 12 });
    for (const [x, z, h] of [[0.7, 0.3, 3], [-0.8, -0.4, 2.2]] as const) k.cyl(0.28, 0.4, h, { x, z, y: 2.8, c: '#2e2a2c', n: 8 });
    ctx.mesh(k, { x: -18, z: 33, y: ctx.h(-18, 33) - 0.1, s: 0.72 }, { glow: 2.6, gloss: 0.3 });
    ctx.plume({ x: -17.5, z: 33.2, y: ctx.h(-18, 33) + 4, color: '#4a3c38', n: 14, size: [0.45, 1.9], height: 4.5, life: 8, alpha: 0.6, drift: [1.6, 0.4] });
  }

  // ---- half buried wrecks in the sand
  {
    const k = ctx.kit('#7c5a48');
    for (const [x, z, ry, s] of [[-14, -18, 40, 1.2], [33, -20, -60, 1], [-33, 14, 110, 0.9]] as const) {
      const y = ctx.h(x, z) - 0.7;
      k.at({ x, z, y, ry, s }, (q) => {
        q.lathe([[0.2, 0], [1.1, 1.2], [1.1, 4], [0.8, 4.6]], { rz: -72, n: 9, c: '#8a6450' });
        for (let i = 0; i < 4; i++) q.hoop(1.05, 0.09, { x: 4.6 + i * 0.6, y: 0.2, ry: 90, c: '#54382e', arc: 220 });
        q.extrude([[0, 0], [2, 0], [0.4, 2.2]], 0.12, { x: 0.6, y: 1.3, c: COPPER, rz: 6 });
      });
    }
    ctx.mesh(k, {});
  }

  // ---- two moons
  ctx.planet({ x: -46, y: 22, z: -96, r: 6.5, colors: ['#8a6a5a', '#b8977a', '#e3cba8', '#f2e2c4'], spin: 0.01 });
  ctx.planet({ x: -28, y: 33, z: -100, r: 2.6, colors: ['#6e5a5e', '#98807a', '#c4aca0', '#e0d0c4'], spin: 0.02 });

  // ---- loose rock, dry growth
  ctx.plant('boulder', { n: 1400, size: [0.18, 0.75], maxSlope: 1.4, minH: 2.2, tint: ['#e0a070', '#a8684a', '#c98a5a'] });
  ctx.plant('bush', { mask: 'scrub', n: 500, size: [0.3, 0.65], tint: ['#c8c070', '#9aa858'] });
  ctx.plant('palm', { mask: 'scrub', n: 70, size: [0.9, 1.6] });

  ctx.weather({ kind: 'sand', amount: 0.55, reach: 52, height: 7, y: 6 });
  ctx.clouds({ y: 26, n: 4, reach: 80, alpha: 0.22, hole: 0.7, color: '#f6d8b0' });
};
export default build;
