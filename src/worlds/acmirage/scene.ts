import type { Mesh, ShaderMaterial } from 'three';
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { alamut } from './alamut';
import { LAMP } from './build';
import { GATES, lit, polar, roundCity, type Add } from './city';
import { CITY, KARKH, PLAIN } from './shape';
import { camel, outskirts, river } from './town';

/** 0 in the dusty evening, 1 in the blue night. Read from the light so that it follows the mood change. */
const nightOf = (c: WorldCtx) => {
  const s = c.air.uSunColor.value;
  return Math.min(1, Math.max(0, (2.6 - (s.r + s.g)) / 1.2));
};

interface Glow {
  mesh: Mesh;
  day: number;
  dark: number;
}

/** A slow caravan on the road in from the west. */
function caravan(c: WorldCtx): void {
  const way: [number, number, number][] = [[-15.5, 0, 12.6], [-22, 0, 12], [-30, 0, 3], [-36, 0, 3], [-41, 0, 8], [-34, 0, 12], [-26, 0, 15], [-19, 0, 14]];
  for (let i = 0; i < 7; i++) {
    const k = c.kit('#b8875a');
    camel(k, 0, 0, 0, 0, i > 0);
    if (i === 0) k.cone(0.09, 0.3, { c: '#e0d4bc', y: 0.46, n: 6 }).ball(0.055, { c: '#c49a74', y: 0.74, n: 6 });
    const m = c.mesh(k, { s: 1.15 });
    c.travel(m, way, { speed: 0.35, ground: true, offset: 1 - i * 0.017 });
  }
}

/** Palms along the water, scattered through the fields, a few between the houses. */
function greenery(c: WorldCtx): void {
  if (!c.near) return;
  c.plant('palm', { mask: 'grove', n: 1200, size: [0.9, 1.75], tint: ['#e8e8c0', '#ffffff', '#d0e0a8'] });
  c.plant('palm', { mask: 'field', n: 450, size: [0.75, 1.4], seed: 2 });
  c.plant('bush', { mask: 'grove', n: 700, size: [0.25, 0.55], tint: ['#c8d890', '#a8c080'] });
  c.plant('reed', { n: 500, size: [0.35, 0.7], minH: 0.9, maxH: 1.5, maxSlope: 3 });
  const inCity = (x: number, z: number) => {
    const d = Math.hypot(x - CITY.x, z - CITY.z);
    return d > CITY.core - 2.6 && d < CITY.core - 0.5 ? 1 : 0;
  };
  c.plant('cypress', { area: inCity, n: 90, size: [0.6, 1.15] });
  c.plant('palm', { area: inCity, n: 45, size: [0.8, 1.3], seed: 3 });
  // between the two walls and at the edge of Karkh
  c.plant('palm', { n: 90, size: [0.6, 1], seed: 4, area: (x, z) => (Math.abs(Math.hypot(x - CITY.x, z - CITY.z) - 16.1) < 0.35 ? 1 : 0) });
  c.plant('palm', { n: 110, size: [0.7, 1.2], seed: 5, area: (x, z) => (Math.abs(x - KARKH.x) < 19 && Math.abs(z - KARKH.z) < 10 && (Math.abs(x - KARKH.x) > 17.4 || Math.abs(z - KARKH.z) > 8.4) ? 1 : 0) });
  c.plant('boulder', { n: 160, size: [0.15, 0.5], tint: ['#e8c8a0'], area: (x, z) => (x < -34 || z > 41 || (x > 40 && z > -4) ? 1 : 0) });
  c.plant('bush', { n: 260, size: [0.18, 0.4], seed: 9, tint: ['#d8b870'], area: (x, z) => (x < -28 || z > 40 ? 0.7 : 0) });
}

/** The thousand lamps of the night: along the walls, over the roofs, around Karkh. */
function lamps(c: WorldCtx): void {
  if (!c.near) return;
  const k = c.kit(LAMP);
  k.box(0.1, 0.13, 0.1, { c: '#ffb450', glow: 1, ao: 0 });
  const r = mulberry(1001);
  const spots: { x: number; z: number; y: number; s: number }[] = [];
  const put = (x: number, z: number, y: number, s = 1) => spots.push({ x, z, y, s });
  for (let i = 0; i < 150; i++) {
    const [x, z] = polar((i / 150) * 360, CITY.outer + 0.3);
    put(x, z, PLAIN + 1.45 - c.h(x, z));
  }
  for (let i = 0; i < 96; i++) {
    const [x, z] = polar((i / 96) * 360, CITY.inner + 0.42);
    put(x, z, PLAIN + 2.6 - c.h(x, z), 1.1);
  }
  for (let i = 0; i < 620; i++) {
    const [x, z] = polar(r() * 360, 7.4 + r() * 6.8);
    put(x, z, 0.3 + r() * 0.35, 0.8 + r() * 0.5);
  }
  for (let i = 0; i < 330; i++) put(KARKH.x + (r() - 0.5) * KARKH.w, KARKH.z + (r() - 0.5) * KARKH.d, 0.3 + r() * 0.5, 0.8 + r() * 0.6);
  const m = c.instances(k, spots, { glow: 4.2, flicker: 0.3 });
  const glows: Mesh[] = [];
  for (const g of GATES) {
    const [x, z] = polar(g, CITY.outer + 1);
    glows.push(c.glow({ x, y: PLAIN + 1.6, z, color: '#ffa040', size: 2.6, power: 0.3 }));
  }
  glows.push(c.glow({ x: CITY.x, y: PLAIN + 3.6, z: CITY.z + 2.6, color: '#ffb050', size: 6, power: 0.16 }));
  glows.push(c.glow({ x: KARKH.x, y: PLAIN + 1.2, z: KARKH.z, color: '#ff9840', size: 7, power: 0.24 }));
  // the green dome shimmers in the moonlight
  glows.push(c.glow({ x: CITY.x, y: PLAIN + 8, z: CITY.z, color: '#50e0b0', size: 4.5, power: 0.16 }));
  c.tick(() => {
    const on = nightOf(c) > 0.5;
    m.visible = on;
    for (const h of glows) h.visible = on;
  });
}

const build: SceneBuilder = (ctx) => {
  const glows: Glow[] = [];
  const addTo = (c: WorldCtx): Add => (k: Kit, day = 1.4, dark = 3) => glows.push({ mesh: c.mesh(k, {}, { glow: day }), day, dark });
  const add = addTo(ctx);
  lit.length = 0;
  const houses: Mesh[] = [];

  roundCity(ctx, add);
  houses.push(...lit);
  outskirts(ctx, add, houses);
  river(ctx, add);
  const rock = ctx.block('alamut', { x: 36, z: -35 });
  alamut(rock, addTo(rock));
  greenery(ctx);
  lamps(ctx);

  if (ctx.near) {
    caravan(ctx);
    const smoke: [number, number][] = [[-12, 29], [6, 33], [11, 26], [-7.5, 8], [5, -10], [37, 20]];
    for (const [x, z] of smoke) ctx.plume({ x, z, y: ctx.h(x, z) + 0.8, color: '#c8b8a4', n: 10, height: 3.4, size: [0.2, 1.1], alpha: 0.35, drift: [1.6, 0.4], life: 9 });
    ctx.birds({ x: -2, y: 14, z: -1, n: 14, r: 8, size: 0.3, color: '#f0e8dc' });
    ctx.birds({ x: 25, y: 7, z: 14, n: 8, r: 6, size: 0.32, color: '#2a2220' });
    const dust = ctx.weather({ kind: 'dust', amount: 0.3, reach: 52, height: 12 });
    ctx.tick(() => {
      if (dust) dust.visible = nightOf(ctx) < 0.5;
    });
  }

  ctx.tick(() => {
    const n = nightOf(ctx);
    for (const g of glows) (g.mesh.material as ShaderMaterial).uniforms['uGlow']!.value = g.day + (g.dark - g.day) * n;
    for (const m of houses) (m.material as ShaderMaterial).uniforms['uGlow']!.value = 0.9 + 2.3 * n;
  });
};

export default build;
