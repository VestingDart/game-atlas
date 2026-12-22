import { Group, Mesh } from 'three';
import type { SceneBuilder } from '../../engine/world';
import { Kit, mulberry } from '../../engine/kit';
import { azuchi, gatehouse, hall, himeji, minka, pagoda5, setDetail, stoneBase, tiledWall, torii, yagura } from './buildings';

const build: SceneBuilder = (ctx) => {
  const rnd = mulberry(1579);
  const near = ctx.near;
  setDetail(near);
  // houses are many; the overview map only needs a hint of each town
  const town = (o: Parameters<typeof ctx.town>[0]) => ctx.town(near ? o : { ...o, n: Math.round(o.n * 0.12), lights: undefined });
  const lamps: { x: number; z: number; y?: number; s?: number }[] = [];
  const halos: Mesh[] = [];
  const halo = (x: number, y: number, z: number, size: number, color = '#ffa048', power = 0.5) => {
    if (near) halos.push(ctx.glow({ x, y: ctx.h(x, z) + y, z, size: size * 1.15, color, power: power * 1.6, pulse: 0.15 }));
  };

  // ================================================================ Azuchi, the hero
  const AX = 26.4;
  const AZ = -10.9;
  const AY = ctx.h(AX, AZ);
  ctx.mesh(azuchi(), { x: AX, y: AY + 0.55, z: AZ - 0.4, s: 1.55 }, { gloss: 0.15 });
  {
    const k = new Kit();
    stoneBase(k, 8.4, 7.2, 0.62, -0.05, 11);
    // walls, corner towers and the gate on the south side
    const w = 3.95;
    const d = 3.35;
    tiledWall(k, [-0.95, d], [-w, d], 0.6);
    tiledWall(k, [w, d], [0.95, d], 0.6);
    tiledWall(k, [-w, d], [-w, -d], 0.6);
    tiledWall(k, [w, -d], [w, d], 0.6);
    tiledWall(k, [-w, -d], [w, -d], 0.6);
    for (const [x, z] of [[-w, d], [w, d], [-w, -d], [w, -d]] as const) yagura(k, x, 0.6, z, 0.95);
    k.at({ z: d, y: 0.6 }, () => gatehouse(k, 1.5));
    ctx.mesh(k, { x: AX, y: AY, z: AZ });
  }
  // the broad stone stair down towards the town, lined with lanterns
  if (near) {
    const k = new Kit();
    for (let i = 0; i < 26; i++) {
      const z = AZ + 3.7 + i * 0.13;
      const y = Math.max(ctx.h(AX, z), AY + 0.55 - i * 0.075);
      k.box(1.05, 0.16, 0.16, { x: AX, y: y - 0.08, z, c: i % 2 ? '#a89e8c' : '#958a78', ao: 0 });
      if (i % 4 === 1) for (const s of [-0.72, 0.72]) {
        k.box(0.09, 0.34, 0.09, { x: AX + s, y, z, c: '#5b544a' }).box(0.13, 0.13, 0.13, { x: AX + s, y: y + 0.34, z, c: '#ffb45a', glow: 1 });
      }
    }
    ctx.mesh(k, {}, { glow: 2 });
  }
  halo(AX, 3, AZ + 2.4, 5, '#ffb45a', 0.35);
  halo(AX, 8.5, AZ + 0.8, 5, '#ffc968', 0.3);
  town({ x: AX - 1.2, z: AZ + 7.6, r: 3.4, n: 60, style: 'japan', size: 0.56, lights: '#ffb866', area: (x, z) => (Math.abs(x - AX) < 0.9 ? 0 : 1), maxSlope: 1.2 });

  // ================================================================ Kyoto
  const KX = 7.4;
  const KZ = -1.6;
  const palace = (x: number, z: number) => Math.abs(x - KX) < 1.5 && Math.abs(z - (KZ - 2.3)) < 1.2;
  town({
    x: KX, z: KZ, r: 4.5, n: 190, style: 'japan', size: 0.6, tint: ['#ffffff', '#fff0d8', '#ffe2c4'], pattern: 'grid', lights: '#ffb866',
    area: (x, z) => (palace(x, z) || Math.hypot(x - (KX - 2.3), z - (KZ + 2.4)) < 1.2 || ctx.mask('water', x, z) > 0.1 ? 0 : 1),
  });
  {
    // imperial palace: a walled court with long halls
    const k = new Kit();
    k.box(3, 0.1, 2.3, { c: '#cbbd9a', ao: 0 });
    tiledWall(k, [-1.5, 1.15], [1.5, 1.15], 0.34);
    tiledWall(k, [1.5, -1.15], [-1.5, -1.15], 0.34);
    tiledWall(k, [-1.5, -1.15], [-1.5, 1.15], 0.34);
    tiledWall(k, [1.5, 1.15], [1.5, -1.15], 0.34);
    k.at({ y: 0.1, z: -0.4 }, () => hall(k, 1.7, 0.8, { roof: '#4a4a52', wall: '#e3dac6' }));
    for (const s of [-1, 1]) k.at({ y: 0.1, x: s * 0.95, z: 0.35, ry: 90 }, () => hall(k, 0.85, 0.45, { roof: '#4a4a52' }));
    ctx.mesh(k, { x: KX, z: KZ - 2.3, ground: true });
  }
  ctx.mesh(pagoda5(), { x: KX - 2.3, z: KZ + 2.4, s: 1.9, ground: true });
  ctx.mesh(pagoda5('#d9cfba'), { x: KX + 5.0, z: KZ + 0.9, s: 1.35, ground: true });
  {
    // a temple on stilts at the eastern slope
    const k = new Kit();
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) k.box(0.08, 1.1, 0.08, { x: i * 0.25, z: j * 0.3, c: '#6a4330' });
    for (const y of [0.4, 0.75]) k.box(1.6, 0.05, 0.05, { y, z: 0.6, c: '#6a4330', ao: 0 });
    k.box(1.8, 0.1, 1.1, { y: 1.1, z: 0.25, c: '#8a5c3a' });
    k.at({ y: 1.2, z: 0.1 }, () => hall(k, 1.3, 0.7, { roof: '#5a4636' }));
    ctx.mesh(k, { x: KX + 4.6, z: KZ - 2.6, ry: -62, ground: true });
  }
  halo(KX, 1.2, KZ, 7, '#ff9a40', 0.3);

  // ================================================================ Osaka: the temple fortress
  const OX = -4.5;
  const OZ = 17.5;
  {
    const k = new Kit();
    stoneBase(k, 4.6, 3.8, 0.45, 0, 5);
    const w = 2.1;
    const d = 1.7;
    tiledWall(k, [-w, d], [w, d], 0.45);
    tiledWall(k, [w, -d], [-w, -d], 0.45);
    tiledWall(k, [-w, -d], [-w, d], 0.45);
    tiledWall(k, [w, d], [w, -d], 0.45);
    for (const [x, z] of [[-w, d], [w, d], [-w, -d], [w, -d]] as const) yagura(k, x, 0.45, z, 0.75);
    k.at({ z: d, y: 0.45 }, () => gatehouse(k, 1.0));
    k.at({ y: 0.45, z: -0.35 }, () => hall(k, 2.3, 1.5, { roof: '#3d5356', wall: '#d8ccb4', tall: 1.35 }));
    for (const s of [-1, 1]) k.at({ y: 0.45, x: s * 1.45, z: 0.8, ry: 90 }, () => hall(k, 0.9, 0.55, { roof: '#3d5356' }));
    ctx.mesh(k, { x: OX, z: OZ, ground: true });
  }
  town({ x: OX, z: OZ, r: 4.6, n: 120, style: 'japan', size: 0.52, lights: '#ffb866', area: (x, z) => (Math.abs(x - OX) < 2.8 && Math.abs(z - OZ) < 2.4 ? 0 : ctx.mask('water', x, z) > 0.1 ? 0 : 1) });
  halo(OX, 1.4, OZ, 6, '#ff9a40', 0.3);

  // ================================================================ Sakai: warehouses and piers
  const SX = -7.6;
  const SZ = 25.5;
  town({ x: SX + 1, z: SZ, r: 2.6, n: 70, style: 'japan', size: 0.5, lights: '#ffb866', tint: ['#ffffff', '#f4e9d8'] });
  if (near) {
    const k = new Kit();
    // find the shore west of town and build piers into the bay
    for (const dz of [-1.6, 0, 1.6]) {
      let x = SX;
      while (x > SX - 9 && ctx.h(x, SZ + dz) > 0.04) x -= 0.2;
      for (let i = 0; i < 10; i++) {
        const px = x + 0.4 - i * 0.24;
        k.box(0.22, 0.06, 0.46, { x: px, y: 0.16, z: SZ + dz, c: '#8a6b4a', ao: 0 });
        if (i % 3 === 0) for (const s of [-0.2, 0.2]) k.box(0.06, 0.4, 0.06, { x: px, y: -0.12, z: SZ + dz + s, c: '#4c3826' });
      }
      lamps.push({ x: x - 1.9, z: SZ + dz, y: 0.42 });
      // white storehouses at the head of each pier
      k.at({ x: x + 1.2, z: SZ + dz + 0.6, y: ctx.h(x + 1.2, SZ + dz + 0.6) - 0.03 }, () => {
        k.box(0.8, 0.5, 0.55, { c: '#e6dfcd' }).box(0.81, 0.16, 0.56, { c: '#3e3a38', ao: 0 }).eaves(1.0, 0.24, 0.75, { c: '#3b4148', y: 0.5 });
      });
    }
    ctx.mesh(k, {});
  }
  halo(SX, 1, SZ, 5, '#ff9a40', 0.3);

  // ================================================================ Himeji, the white one
  ctx.mesh(himeji(), { x: -41, z: 8, s: 1.2, ground: true });
  halo(-41, 3.4, 9.5, 5.5, '#ffd9a0', 0.3);
  town({ x: -36.6, z: 10.8, r: 2.8, n: 46, style: 'japan', size: 0.52, lights: '#ffb866', area: (x, z) => (Math.hypot(x + 41, z - 8) < 3.6 ? 0 : 1) });

  // ================================================================ Takeda in the sea of clouds
  {
    const TX = -38.5;
    const TZ = -19.5;
    const top = ctx.h(TX, TZ);
    const k = new Kit();
    // stepped stone terraces along the ridge, the way the ruin lies on its mountain
    const steps: [number, number, number, number, number][] = [[0, 0, 2.1, 1.7, 1.0], [-1.6, 0.5, 1.7, 1.4, 0.6], [1.7, -0.3, 1.7, 1.3, 0.65], [-2.9, 1.2, 1.4, 1.1, 0.25], [3.0, -1.0, 1.4, 1.1, 0.3]];
    steps.forEach(([x, z, w, d, h], i) => {
      k.at({ x, z }, () => stoneBase(k, w, d, h + 1.2, -1.2, 30 + i));
      k.box(w * 0.86, 0.05, d * 0.86, { x, y: h, z, c: '#e2e8ec', ao: 0 });
    });
    k.at({ y: 1.0 }, () => yagura(k, 0, 0, 0, 1.15));
    k.at({ x: -1.6, z: 0.5, y: 0.6 }, () => hall(k, 0.8, 0.5, { roof: '#59606a' }));
    ctx.mesh(k, { x: TX, y: top - 0.25, z: TZ, s: 1.1 });
    lamps.push({ x: TX, z: TZ + 1.1, y: 1.4 });
    halo(TX, 1.8, TZ, 4, '#ffb45a', 0.3);
    for (const [dx, dz, s] of [[-4, 1.5, 1], [-1, 4, 1.15], [3.5, 2.5, 1], [4.5, -2.5, 0.9], [-3, -3, 0.9]] as const)
      ctx.plume({ x: TX + dx, z: TZ + dz, y: 2.0, color: '#e8eef6', n: 14, size: [2.3 * s, 3.2 * s], height: 0.5, spread: 2.1, life: 16, alpha: 0.36, drift: [0.5, 0.2] });
  }

  // ================================================================ Iga, Yoshino, Obama
  {
    const k = new Kit();
    const spots: [number, number, number][] = [[0, 0, 10], [1.2, 0.6, -25], [-1.1, 0.8, 40], [0.5, -1.2, 80], [-0.9, -0.7, -5], [1.6, -0.8, 30], [-1.9, 0.0, 70], [0.2, 1.5, 0]];
    for (const [x, z, ry] of spots) minka(k, 27 + x, ctx.h(27 + x, 13.5 + z) - 0.04, 13.5 + z, ry);
    // watchtower
    const bx = 25.4;
    const bz = 12.2;
    const by = ctx.h(bx, bz);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.beam([bx + a * 0.34, by - 0.1, bz + b * 0.34], [bx + a * 0.2, by + 1.9, bz + b * 0.2], 0.07, { c: '#4c3626' });
    k.box(0.7, 0.07, 0.7, { x: bx, y: by + 1.85, z: bz, c: '#6b4b32' });
    k.at({ x: bx, y: by + 2.25, z: bz }, () => k.eaves(1.0, 0.35, 1.0, { c: '#4a4038' }));
    for (const a of [-0.3, 0.3]) k.box(0.05, 0.45, 0.05, { x: bx + a, y: by + 1.9, z: bz + 0.3, c: '#4c3626' });
    ctx.mesh(k, {});
    lamps.push({ x: 27.6, z: 14.2, y: 0.4 }, { x: 26.2, z: 13.1, y: 0.4 }, { x: bx, z: bz, y: 2.05 });
    halo(27, 0.9, 13.6, 3.6, '#ff9a40', 0.35);
    ctx.plume({ x: 27.2, z: 13.2, y: 0.5, ground: true, color: '#b9b4ae', n: 10, size: [0.15, 0.7], height: 2.6, spread: 0.1, alpha: 0.45 });
  }
  {
    const k = new Kit();
    stoneBase(k, 2.3, 1.9, 0.35, -0.1, 7);
    k.at({ y: 0.25, z: -0.2 }, () => hall(k, 1.5, 1.05, { roof: '#5a3b30', wall: '#a8452c', tall: 1.3 }));
    k.at({ x: -1.5, z: 0.4 }, () => k.add(pagoda5('#a8452c').build(), { s: 0.55 }));
    ctx.mesh(k, { x: 11.5, z: 35.3, s: 1.15, ground: true });
    for (let i = 0; i < 4; i++) ctx.mesh(torii(0.75 - i * 0.02), { x: 11.5 - i * 0.12, z: 36.7 + i * 0.5, ground: true });
    halo(11.5, 1.2, 35.6, 4, '#ff9a40', 0.3);
  }
  {
    town({ x: 7, z: -30.6, r: 2.2, n: 40, style: 'japan', size: 0.52, lights: '#ffb866', tint: ['#ffffff', '#e8eef4'] });
    let z = -31;
    while (z > -40 && ctx.h(7, z) > 0.04) z -= 0.2;
    ctx.mesh(torii(1.5), { x: 8.6, y: -0.1, z: z - 0.9, ry: 8 });
    lamps.push({ x: 6.4, z: z + 0.2, y: 0.35 }, { x: 7.8, z: z + 0.3, y: 0.35 });
    if (near) {
      const k = new Kit();
      for (let i = 0; i < 8; i++) k.box(0.18, 0.05, 0.5, { x: 6, y: 0.14, z: z + 0.5 - i * 0.26, c: '#7d6248', ao: 0 });
      ctx.mesh(k, {});
    }
    halo(7, 1, -30.6, 4, '#ff9a40', 0.35);
  }

  // ================================================================ the lake: torii and boats
  ctx.mesh(torii(2.1), { x: 20.6, y: 0.1, z: -17.2, ry: 40 }, { gloss: 0.2 });
  halo(20.6, 1.4, -17.2, 3.5, '#ff7040', 0.3);

  const skiff = (sail: string) => {
    const k = new Kit('#6b4a30');
    k.extrude([[-0.62, 0.2], [-0.42, 0], [0.42, 0], [0.7, 0.24], [0.4, 0.18], [-0.45, 0.18]], 0.3, { ry: -90, c: '#6b4a30' });
    k.box(0.035, 0.8, 0.035, { y: 0.15, c: '#3d2b1c' });
    k.box(0.5, 0.5, 0.025, { y: 0.4, c: sail, ao: 0.1 });
    k.box(0.09, 0.09, 0.09, { y: 0.24, z: -0.45, c: '#ffb45a', glow: 1 });
    return k.build();
  };
  const sailing = (geo: ReturnType<typeof skiff>, path: [number, number, number][], speed: number, offset: number, s = 1) => {
    const g = new Group();
    const m = ctx.mesh(geo, { s }, { glow: 2 });
    g.add(m);
    ctx.put(g, true);
    ctx.travel(g, path, { speed, offset, bob: 0.03 });
  };
  const biwa: [number, number, number][] = [[24.5, 0.36, -29], [26, 0.36, -23], [21.5, 0.36, -18.5], [17.8, 0.36, -12], [15.6, 0.36, -7], [17.5, 0.36, -13], [21, 0.36, -22]];
  for (let i = 0; i < (near ? 4 : 2); i++) sailing(skiff(i % 2 ? '#e8dcc0' : '#c9563a'), biwa, 0.55, i / 4 + 0.05, 1.1);
  const bay: [number, number, number][] = [[-14, 0.02, 24], [-20, 0.02, 26], [-25, 0.02, 31], [-18, 0.02, 34], [-12, 0.02, 30]];
  for (let i = 0; i < (near ? 3 : 1); i++) sailing(skiff('#e8dcc0'), bay, 0.7, i / 3, 1.25);

  // the black Portuguese carrack off Sakai
  {
    const k = new Kit('#2c2220');
    k.extrude([[-1.45, 0.75], [-1.2, 0.05], [0.9, 0], [1.55, 0.55], [1.05, 0.5], [0.8, 0.38], [-0.7, 0.38], [-0.85, 0.75]], 0.72, { ry: -90, c: '#33231d' });
    k.box(0.76, 0.07, 1.5, { y: 0.36, z: 0.05, c: '#8a6a44' });
    for (const [z, h] of [[0.75, 1.5], [0, 1.95], [-0.85, 1.35]] as const) {
      k.box(0.06, h, 0.06, { y: 0.3, z, c: '#4a3222' });
      k.box(0.86, h * 0.34, 0.05, { y: 0.3 + h * 0.3, z: z + 0.06, c: '#e6dcc4' });
      k.box(0.58, h * 0.22, 0.05, { y: 0.3 + h * 0.72, z: z + 0.06, c: '#e6dcc4' });
      k.box(0.05, h * 0.2, 0.012, { y: 0.3 + h * 0.37, z: z + 0.095, c: '#a83222', ao: 0 }).box(0.34, 0.05, 0.012, { y: 0.3 + h * 0.455, z: z + 0.095, c: '#a83222', ao: 0 });
    }
    for (const s of [-0.25, 0.25]) k.box(0.1, 0.1, 0.1, { x: s, y: 0.82, z: -1.25, c: '#ffb45a', glow: 1 });
    sailing(k.build(), [[-12.5, 0.02, 27], [-16, 0.02, 29], [-20, 0.02, 33], [-15, 0.02, 35.5], [-11.5, 0.02, 31]], 0.35, 0.02, 1.4);
  }

  // ================================================================ roads, shrines, paper lanterns
  if (near) {
    const k = new Kit();
    for (const [x, z, ry, s] of [[-24, 7.4, 90, 0.9], [3, 11.5, -30, 0.8], [30, -3, 20, 0.9], [22, 24, -10, 1], [-30, 20, 40, 0.8], [1, -13, 5, 0.85], [-12, -6, 0, 0.9], [34, -16, -30, 0.9], [16, 27, 10, 0.8]] as const) {
      const t = torii(s);
      if (ctx.dry(x, z)) k.add(t.build(), { x, y: ctx.h(x, z) - 0.05, z, ry });
    }
    ctx.mesh(k, {});
    // lanterns along the great roads
    const roads: [number, number][][] = [[[7.4, 3], [4, 10], [-1, 16]], [[-4, 17], [-12, 9], [-24, 7], [-34, 8], [-40, 9]], [[11.5, -2], [18, 3], [21, -3], [23, -8]], [[15, 1], [21, 7], [27, 13]]];
    for (const r of roads)
      for (let i = 0; i < r.length - 1; i++) {
        const [a, b] = [r[i]!, r[i + 1]!];
        const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5);
        for (let j = 0; j < n; j++) {
          const x = a[0] + ((b[0] - a[0]) * j) / n + 0.3;
          const z = a[1] + ((b[1] - a[1]) * j) / n;
          if (ctx.dry(x, z)) lamps.push({ x, z, y: 0.28, s: 0.7 });
        }
      }
    const l = new Kit();
    l.box(0.1, 0.14, 0.1, { c: '#ffae52', glow: 1, ao: 0 }).box(0.15, 0.04, 0.15, { y: 0.14, c: '#2d2624', ao: 0 });
    ctx.instances(l, lamps, { glow: 3, flicker: 0.2 });
    // lanterns set adrift on the lake
    const f = new Kit();
    f.box(0.13, 0.11, 0.13, { c: '#ffc070', glow: 1, ao: 0 });
    const float: { x: number; z: number; y: number }[] = [];
    for (let i = 0; i < 400 && float.length < 90; i++) {
      const x = 17 + rnd() * 9;
      const z = -20 + rnd() * 12;
      if (ctx.mask('water', x, z) > 0.8) float.push({ x, z, y: 0.3 });
    }
    const fm = ctx.instances(f, float, { glow: 3.5 }, true);
    const rain = ctx.weather({ kind: 'rain', amount: 1.1, height: 30 });
    ctx.tick((t) => {
      // the night belongs to rain and lanterns
      const night = ctx.air.uSunColor!.value.g < 1.1;
      if (rain) rain.visible = night;
      for (const h of halos) h.visible = night;
      fm.visible = night;
      fm.position.x = Math.sin(t * 0.13) * 0.35;
      fm.position.z = Math.cos(t * 0.1) * 0.35;
    });
  }

  // ================================================================ the woods of the four seasons
  const open = (x: number, z: number) => (ctx.mask('water', x, z) > 0.2 || Math.hypot(x - (AX - 1.2), z - (AZ + 7.6)) < 3 || Math.hypot(x + 36.6, z - 10.8) < 2.6 ? 0 : 1);
  ctx.plant('broad', { mask: 'summer', n: 1500, size: [0.38, 0.74], tint: ['#ffffff', '#cfe0a0', '#a9c48a'], area: open });
  ctx.plant('broad', { mask: 'westgreen', n: 750, size: [0.32, 0.64], tint: ['#e8efb8', '#cfe0a0'], area: open, seed: 2 });
  ctx.plant('sakura', { mask: 'sakura', n: 1350, size: [0.42, 0.76], tint: ['#ffffff', '#ffe8ee', '#f2d2e0'], area: open });
  ctx.plant('maple', { mask: 'maple', n: 1500, size: [0.4, 0.74], tint: ['#ffffff', '#ffd0c0', '#e8b0a8'], area: open });
  {
    const k = new Kit();
    k.cyl(0.025, 0.035, 0.4, { c: '#33241d', n: 4, ao: 0 });
    k.crown(0.3, { c: '#8a3208', tip: '#e8862a', y: 0.28, squash: 0.75, seed: 12, n: 1 });
    ctx.plant(k, { mask: 'orange', n: 600, size: [0.4, 0.72], area: open });
  }
  ctx.plant('spruce', { mask: 'cedar', n: 750, size: [0.4, 0.75], area: open });
  ctx.plant('snowpine', { mask: 'snow', n: 1500, size: [0.34, 0.72], area: open });
  ctx.plant('bamboo', { n: 260, size: [0.4, 0.62], area: (x, z) => Math.max(0, 1 - Math.hypot(x - 1, z + 1) / 2.6) + Math.max(0, 1 - Math.hypot(x - 29.5, z - 15.5) / 3) });
  // wind-bent pines along the coasts
  ctx.plant('pine', { n: 420, size: [0.38, 0.66], maxH: 0.55, area: (x, z) => (ctx.h(x, z) < 0.5 && (ctx.h(x - 1.4, z) < 0 || ctx.h(x + 1.4, z) < 0 || ctx.h(x, z - 1.4) < 0 || ctx.h(x, z + 1.4) < 0) && z > -20 ? 1 : 0) });

  // ================================================================ air
  ctx.weather({ kind: 'snow', x: 0, z: -37, reach: 46, height: 16, amount: 0.55, size: 0.14 });
  ctx.weather({ kind: 'petals', x: -30, z: 14, reach: 20, height: 9, amount: 0.55, size: 0.19 });
  ctx.weather({ kind: 'petals', x: 11.5, z: 36, reach: 7, height: 7, amount: 0.2, size: 0.19 });
  ctx.weather({ kind: 'leaves', x: 32, z: 8, reach: 18, height: 11, amount: 0.55, color: '#d8481f', size: 0.22 });
  ctx.clouds({ y: 17, n: 5, alpha: 0.24, hole: 0.85, reach: 68 });
  ctx.birds({ x: 21, y: 9, z: -14, n: 14, r: 7, color: '#f2f0ea', size: 0.6 });
  ctx.birds({ x: -20, y: 8, z: 22, n: 10, r: 6, color: '#f2f0ea' });
};

export default build;
