import { Color, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import type { SceneBuilder } from '../../engine/world';
import { Kit, mulberry } from '../../engine/kit';
import {
  archBridge, banner, brickHouse, church, dobei, eave, gaslamp, glider, hall, ishigaki, kurofune, lanternGate,
  lighthouse, machiya, mansion, pagoda5, setDetail, skiff, teahouse, torii, yagura,
} from './buildings';

const build: SceneBuilder = (ctx) => {
  const rnd = mulberry(1860);
  const near = ctx.near;
  setDetail(near);
  const wet = (x: number, z: number) => ctx.mask('water', x, z) > 0.1;
  const halos: Mesh[] = [];
  const halo = (x: number, y: number, z: number, size: number, color = '#ffa048', power = 0.6) => {
    if (near) halos.push(ctx.glow({ x, y: ctx.h(x, z) + y, z, size: size * 1.15, color, power: power * 1.5, pulse: 0.12 }));
  };
  /** true where (x, z) keeps clear of all listed circles */
  const away = (x: number, z: number, list: [number, number, number][]) => list.every(([a, b, r]) => Math.hypot(x - a, z - b) > r);

  // ---- blocks of townhouses in straight rows with lanes between them
  const houses = [
    machiya('#414b68', '#e6ddc8', false), machiya('#343d58', '#c9b695', true), machiya('#4d5774', '#b08a62', false),
    machiya('#3a4462', '#efe7d6', true), machiya('#6a5446', '#d8c8a8', false),
  ];
  const lots: { x: number; z: number; ry: number; s: number; c: string }[][] = houses.map(() => []);
  const tones = ['#ffffff', '#c6c6d2', '#f0d8c4', '#d4e4d8', '#ffffff', '#a8a8b8'];
  const yards: [number, number][] = [];
  const clearings: [number, number, number][] = ([[-27, -4], [-18, 8], [-29, 9.5], [-15.5, -6.5], [10, -2.5], [-6, -10], [16, 12], [-8, -22], [3, -24], [-20, -32.5], [-24, 25], [-19, 34]] as const).map(([x, z]) => [x, z, 1.2]);
  const quarter = (x0: number, z0: number, x1: number, z1: number, area: (x: number, z: number) => number, seed = 0) => {
    let row = 0;
    for (let z = z0; z <= z1; z += row % 2 ? 1.12 : 0.74, row++) {
      // every third pair of rows leaves a wide street
      if (row % 6 === 0 && row) z += near ? 0.55 : 1.9;
      let i = seed + row;
      for (let x = x0 + rnd() * 0.3; x <= x1; x += near ? 0.68 : 3.4, i++) {
        // cross streets, and here and there a yard with trees
        if (near && ((x + 200 + seed) % 5.2 < 0.75 || rnd() < 0.05)) continue;
        if (ctx.mask('yard', x, z) > 0.5 || rnd() < 0.035) {
          yards.push([x, z]);
          continue;
        }
        if (!ctx.dry(x, z) || !ctx.dry(x + 0.35, z) || !ctx.dry(x - 0.35, z) || area(x, z) < 0.5 || ctx.slope(x, z) > 0.7) continue;
        if (!away(x, z, clearings)) continue;
        const v = rnd() < 0.05 ? 4 : Math.floor(rnd() * 4);
        lots[v]!.push({ x, z: z + (rnd() - 0.5) * 0.12, ry: (row % 2 ? 0 : 180) + (rnd() - 0.5) * 6 + (rnd() < 0.08 ? 90 : 0), s: (near ? 0.82 : 0.95) + rnd() * (near ? 0.34 : 0.1), c: tones[Math.floor(rnd() * tones.length)]! });
      }
    }
  };

  // ================================================================ Yokohama
  const Y = ctx.h(-4, 31);
  ctx.mesh(church(), { x: -11, z: 32.5, s: 1.75, ry: 4, ground: true });
  ctx.mesh(mansion(), { x: -6.8, z: 34, s: 1.05, ground: true });
  ctx.mesh(mansion('#e8d6b8', '#4a5266'), { x: -0.8, z: 34.1, s: 1.0, ground: true });
  ctx.mesh(mansion(), { x: 9, z: 34.2, s: 0.85, ry: -6, ground: true });
  {
    // the brick quarter in straight rows
    const kits = [brickHouse(), brickHouse('#8e3f30', 3, 0.95), brickHouse('#b8644a', 2, 1.3), brickHouse('#d9c8a8', 2, 1.0)];
    const spots: { x: number; z: number; ry: number; s: number }[][] = kits.map(() => []);
    const gardens: [number, number][] = [];
    for (let row = 0; row < 6; row++) {
      const z = 21.6 + row * 2.05 + (row % 2) * 0.12;
      for (let x = -15; x < 14; x += 1.55) {
        const px = x + (rnd() - 0.5) * 0.45;
        if (rnd() < 0.16) {
          gardens.push([px, z]);
          continue;
        }
        if (wet(px, z) || wet(px + 0.7, z) || wet(px - 0.7, z) || !ctx.dry(px, z) || Math.abs(px + 4) < 1 || (row >= 5 && px < 11) || !away(px, z, [[-11, 32.4, 3], [11, 28, 0.8], [-4, 27.6, 1.8]])) continue;
        spots[Math.floor(rnd() * kits.length)]!.push({ x: px, z: z + (rnd() - 0.5) * 0.3, ry: (row % 2 ? 180 : 0) + (rnd() < 0.18 ? 90 : (rnd() - 0.5) * 7), s: 0.84 + rnd() * 0.36 });
      }
    }
    kits.forEach((k, i) => ctx.instances(k, spots[i]!.filter((_, j) => near || j % 3 === 0).map((s) => ({ ...s, y: -0.04 }))));
    if (near && gardens.length) ctx.instances(cherry(), gardens.map(([x, z]) => ({ x, z, s: 0.8, ry: x * 50 })), { leaf: 1, thin: 0.9 });
  }
  {
    // a fountain square on the main street and the customs hall at the head of the pier
    const k = new Kit();
    k.cyl(1.25, 1.3, 0.08, { c: '#cfc4ae', n: 16 }).cyl(0.55, 0.6, 0.2, { c: '#b8ae9a', n: 12 }).cyl(0.45, 0.45, 0.03, { c: '#5a93b8', y: 0.2, n: 12 }).cyl(0.07, 0.1, 0.55, { c: '#cfc4ae', y: 0.18 });
    ctx.mesh(k, { x: -4, z: 27.6, ground: true });
  }
  quarter(-30, 21, -15.5, 40, (x, z) => (wet(x, z) || (x > -27 && x < -21 && z > 30.5 && z < 33.5) ? 0 : 1));
  quarter(-24.5, 40.8, -12.5, 43.5, () => 1, 3);
  if (near) {
    const lamps: { x: number; z: number }[] = [];
    for (let z = 20.6; z < 35.6; z += 1.5) for (const x of [-4.55, -3.45]) lamps.push({ x, z });
    for (let x = -9; x < 12; x += 1.5) if (!wet(x, 35.4) && Math.abs(x - 4.6) > 1) lamps.push({ x, z: 35.55 });
    ctx.instances(gaslamp(), lamps.filter((l) => ctx.dry(l.x, l.z)), { glow: 3 });
  }
  // quay walls around the harbour basin, two piers and the lighthouse
  {
    const k = new Kit();
    ishigaki(k, [-9, 36.05], [13, 36.05], -0.4, Y + 0.02);
    for (const [x, len] of [[-5.5, 6.5], [8, 8]] as const) {
      k.box(1.0, 0.16, len, { x, y: 0.5, z: 36 + len / 2, c: '#a4825a' });
      for (let z = 36.6; z < 36 + len; z += 1.1) for (const s of [-0.45, 0.45]) k.box(0.14, 1.0, 0.14, { x: x + s, y: -0.4, z, c: '#4c3826' });
    }
    ctx.mesh(k, {});
    ctx.mesh(lighthouse(), { x: 8, y: 0.62, z: 43.6, s: 1.0 });
  }
  halo(-5, 1.2, 31, 8, '#ffb866', 0.35);
  halo(-22, 1, 30, 9, '#ff9a48', 0.25);
  halo(-24, 1, 2, 10, '#ff9a48', 0.25);
  halo(11, 1, 7.5, 7, '#ff9a48', 0.35);
  halo(-1, 1, -27, 10, '#ff9a48', 0.25);
  // Motomachi: shops along the canal
  quarter(5.5, 20.6, 13.5, 27, (x, z) => (wet(x, z) || Math.hypot(x - 11, z - 28) < 1.8 ? 0 : 1), 2);
  {
    const k = new Kit();
    for (let i = 0; i < 5; i++) {
      const x = 9 + i * 1.15;
      const z = 33.6 - i * 1.5;
      if (ctx.dry(x + 0.4, z) && !wet(x + 0.4, z)) teahouse(k, x + 0.4, ctx.h(x + 0.4, z) - 0.03, z, -38, 0.95);
    }
    ctx.mesh(k, {}, { glow: 2 });
    ctx.mesh(archBridge(2.3, 0.9, 0.35), { x: 11, y: Y - 0.02, z: 28, ry: -28 });
    ctx.mesh(archBridge(2.3, 0.9, 0.35), { x: 5, y: Y - 0.02, z: 33.5, ry: 8 });
  }
  // Yamate: villas and pines on the bluff
  for (const [x, z, ry, s] of [[21.2, 30.2, -20, 1.0], [24.2, 32.6, -40, 0.8], [19.8, 33, 10, 0.72], [22.6, 28, 0, 0.66], [26.6, 29.5, -50, 0.6], [17.4, 29.6, 25, 0.55]] as const) ctx.mesh(mansion(s > 0.9 ? '#f1e9d8' : '#dfe4dc', s > 0.9 ? '#8a4438' : '#3f6260'), { x, z, ry, s, ground: true });
  halo(22, 1.4, 31.5, 5, '#ffcf8a', 0.3);

  // ================================================================ Edo: the shogun's castle
  const E = ctx.h(-4, 1);
  {
    const k = new Kit();
    const ring = (rx: number, rz: number, n: number, gap: number, fn: (a: [number, number], b: [number, number], i: number) => void) => {
      const p = (i: number): [number, number] => [-4 + Math.cos((i / n) * Math.PI * 2) * rx, 1 + Math.sin((i / n) * Math.PI * 2) * rz];
      for (let i = 0; i < n; i++) {
        const mid = ((i + 0.5) / n) * 360;
        if (Math.abs(mid - 90) < gap) continue;
        fn(p(i), p(i + 1), i);
      }
    };
    // revetments and walls on both rings, the gates open to the south
    ring(3.85, 3.15, 20, 12, (a, b) => {
      ishigaki(k, b, a, E - 0.5, E + 0.45);
      dobei(k, a, b, E + 0.45, 0.28);
    });
    ring(7.45, 5.9, 32, 8, (a, b) => {
      ishigaki(k, b, a, E - 0.5, E + 0.2);
      dobei(k, a, b, E + 0.2, 0.24);
    });
    for (const a of [20, 160, 222, 318]) {
      const r = (a * Math.PI) / 180;
      yagura(k, -4 + Math.cos(r) * 7.3, E + 0.1, 1 + Math.sin(r) * 5.75, 1.3, 2);
      yagura(k, -4 + Math.cos(r) * 3.7, E + 0.35, 1 + Math.sin(r) * 3.0, 1.3, 3);
    }
    k.at({ x: -4, z: 0.1, y: E }, () => hall(k, 2.8, 1.5, { tall: 2.0 }));
    k.at({ x: -5.9, z: 1.7, y: E, ry: 90 }, () => hall(k, 1.7, 0.9, { tall: 1.1 }));
    k.at({ x: -2.2, z: 1.9, y: E, ry: 90 }, () => hall(k, 1.6, 0.9, { tall: 1.1 }));
    // the keep: a stone base and five storeys, the one thing that towers over Edo
    k.box(3.2, 1.3, 2.8, { x: -4, z: -1.7, y: E, c: '#7d776c', top: 0.82 });
    yagura(k, -4, E + 1.3, -1.7, 2.7, 5);
    for (const [z, s] of [[4.35, 0.9], [7.0, 0.8]] as const) {
      k.at({ x: -4, z, y: E + 0.05, s }, () => {
        for (const sx of [-1, 1]) k.box(0.35, 0.55, 0.6, { x: sx * 0.62, c: PL });
        k.box(1.6, 0.3, 0.66, { y: 0.55, c: PL });
        eave(k, 2.1, 0.45, 1.15, { c: '#39414f', y: 0.83 });
        k.box(0.9, 0.55, 0.12, { c: '#3d2418' });
      });
    }
    ctx.mesh(k, {}, { glow: 2 });
    ctx.mesh(archBridge(2.4, 0.9, 0.3, { rail: '#5a3a26', posts: true }), { x: -4, y: E + 0.02, z: 5.5, ry: 90 });
    ctx.mesh(archBridge(2.6, 1.0, 0.32, { rail: '#5a3a26', posts: true }), { x: -4, y: E + 0.02, z: 8.2, ry: 90 });
    halo(-4, 1.8, 2.5, 8, '#ffb866', 0.3);
  }
  const castle = (x: number, z: number) => ((x + 4) / 10) ** 2 + ((z - 1) / 8.3) ** 2 < 1;
  const edoArea = (x: number, z: number) => (castle(x, z) || wet(x, z) || Math.abs(x + 4) < 1 || !away(x, z, [[18, -5, 3.3], [33, -5, 3.3], [11, 7.5, 2.7]]) ? 0 : 1);
  const edo = (x: number, z: number) => (edoArea(x, z) && !(Math.abs(z - 10) < 0.6) && !(Math.abs(x + 22) < 0.5) ? 1 : 0);
  quarter(-35, -10.5, -12, 14, edo);
  quarter(-12, -11.8, 14.5, -6, edo, 4);
  quarter(4.5, -6, 20.5, 14.2, edo, 1);
  quarter(-12, 9.2, 4.5, 14.6, edo, 5);

  // Nihonbashi and the storehouses on the canal
  ctx.mesh(archBridge(3.8, 1.6, 0.75, { posts: true }), { x: 11, y: E + 0.02, z: 7.55, ry: 100 });
  {
    const k = new Kit();
    for (let i = 0; i < 8; i++) {
      const x = 8 + i * 1.5 + (i > 1 ? 1.2 : 0);
      const z = 7.4 + (x - 10) * 0.12 + 1.5;
      if (x > 21 || !ctx.dry(x, z) || Math.abs(x - 11) < 1.3) continue;
      k.at({ x, y: ctx.h(x, z) - 0.04, z, ry: -7 }, () => {
        k.box(1.0, 0.55, 0.65, { c: '#ece6d8' }).box(1.01, 0.2, 0.66, { c: '#34323a', ao: 0 });
        eave(k, 1.25, 0.3, 0.9, { c: '#39414f', y: 0.55, ridge: 0.75 });
      });
    }
    ctx.mesh(k, {});
  }

  // Senso-ji at Asakusa
  {
    const k = new Kit();
    k.box(5.2, 0.06, 5.2, { c: '#cfc2a2', ao: 0 });
    k.at({ z: -1.2, y: 0.05 }, () => hall(k, 2.5, 1.6, { wall: '#b23a28', wood: '#e9e2d2', tall: 1.8 }));
    k.at({ z: 2.0 }, () => lanternGate(k));
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) teahouse(k, s * 1.25, 0.04, 1.2 - i * 0.85, s * -90, 0.7);
    ctx.mesh(k, { x: 18.4, z: -5.4, s: 1.25, ground: true }, { glow: 2 });
    ctx.mesh(pagoda5(), { x: 14.6, z: -7, s: 2, ground: true });
    halo(18.4, 0.9, -3.3, 4, '#ff6030', 0.45);
  }
  // Azuma bridge over the Sumida, and the eastern bank
  ctx.mesh(archBridge(5.2, 1.1, 0.7, { posts: true }), { x: 23.4, y: E + 0.05, z: -4.5, ry: 0 });
  ctx.mesh(archBridge(5.0, 1.0, 0.65), { x: 24.7, y: E + 0.05, z: 12.4, ry: 12 });
  quarter(29, 5.5, 37, 13, (x, z) => (wet(x, z) || Math.abs(z - 4) < 1 ? 0 : 1), 2);

  // Yoshiwara behind its wall
  {
    const y = ctx.h(33, -5);
    const k = new Kit();
    const [x0, x1, z0, z1] = [29.6, 36.6, -9.4, -1.0];
    for (const [a, b] of [[[x0, z1], [32.2, z1]], [[33.8, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]] as [[number, number], [number, number]][]) {
      dobei(k, a, b, y - 0.05, 0.5);
    }
    for (const x of [32.2, 33.8]) k.box(0.18, 1.2, 0.18, { x, y, z: z1, c: '#3d2418' });
    k.at({ x: 33, y: y + 1.15, z: z1 }, () => eave(k, 2.2, 0.35, 0.7, { c: '#39414f' }));
    for (let i = 0; i < 6; i++) {
      const z = -2.3 - i * 1.18;
      teahouse(k, 31.6, y - 0.02, z, 90, 1.0);
      teahouse(k, 34.5, y - 0.02, z, -90, 1.0);
      if (i % 2) teahouse(k, 35.9, y - 0.02, z, -90, 0.8);
    }
    if (near) for (let i = 0; i < 9; i++) {
      const z = -1.4 - i * 0.82;
      k.beam([32.3, y + 0.95, z], [33.8, y + 0.95, z], 0.012, { c: '#241c1a' });
      for (let j = 0; j < 4; j++) k.ball(0.07, { x: 32.5 + j * 0.36, y: y + 0.8, z, c: j % 2 ? '#ff5a32' : '#ffb45a', glow: 1, n: 6, squash: 1.3 });
    }
    ctx.mesh(k, {}, { glow: 2.2 });
    halo(33, 1.2, -5, 6, '#ff5a40', 0.45);
  }

  // ================================================================ Kyoto
  const K = ctx.h(-1, -28);
  const kyotoBusy: [number, number, number][] = [[-14, -26, 4.3], [-1, -32, 4.2], [16, -23, 3.4], [-22, -19.8, 2.6], [21, -30, 2.5]];
  quarter(-23.5, -35.2, 21, -18.2, (x, z) => (wet(x, z) || !away(x, z, kyotoBusy) || Math.abs(x + 7.5) < 0.6 ? 0 : 1));
  {
    // Nijo: moat, walls and the stepped roofs of the Ninomaru palace
    const k = new Kit();
    const [x0, x1, z0, z1] = [-16.7, -11.3, -28, -24];
    for (const [a, b] of [[[x0, z1], [-14.7, z1]], [[-13.3, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]] as [[number, number], [number, number]][]) {
      ishigaki(k, a, b, K - 0.4, K + 0.25);
      dobei(k, a, b, K + 0.25, 0.3);
    }
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) yagura(k, x, K + 0.1, z, 0.75, 2);
    k.at({ x: -14, y: K + 0.05, z: -24.1 }, () => {
      for (const sx of [-1, 1]) k.box(0.16, 0.8, 0.3, { x: sx * 0.6, c: '#3d2418' });
      k.box(1.1, 0.6, 0.1, { c: '#5a3626' }).box(0.3, 0.14, 0.03, { y: 0.66, z: 0.14, c: '#d3a646', glow: 0.4 });
      eave(k, 2.0, 0.6, 1.1, { c: '#3a3138', y: 0.75, curl: 0.2 });
    });
    k.at({ x: -13.2, y: K, z: -25.8 }, () => hall(k, 1.8, 1.0, { roof: '#3a3138', tall: 1.3 }));
    k.at({ x: -14.9, y: K, z: -26.7 }, () => hall(k, 1.6, 0.9, { roof: '#3a3138', tall: 1.2 }));
    ctx.mesh(k, {}, { glow: 2 });
    halo(-14, 1, -25, 4, '#ffb866', 0.3);
  }
  {
    // Gosho: long white walls, halls roofed in cypress bark, a garden pond
    const y = ctx.h(-1, -32);
    const k = new Kit();
    k.box(6.8, 0.06, 5.2, { x: -1, y: y - 0.02, z: -32, c: '#ddd2b4', ao: 0 });
    const c: [number, number][] = [[-4.4, -29.4], [2.4, -29.4], [2.4, -34.6], [-4.4, -34.6]];
    c.forEach((a, i) => dobei(k, a, c[(i + 1) % 4]!, y, 0.4));
    k.at({ x: -1.6, y, z: -33 }, () => hall(k, 2.7, 1.4, { roof: '#5c4434', wood: '#b23a28', tall: 1.55 }));
    for (const [x, z, ry, w] of [[-3.4, -31, 90, 1.4], [0.7, -33.2, 0, 1.3], [-1.6, -30.9, 0, 1.2]] as const) k.at({ x, y, z, ry }, () => hall(k, w, 0.7, { roof: '#5c4434' }));
    k.cyl(0.85, 0.85, 0.05, { x: 1.2, y: y + 0.03, z: -30.6, c: '#3f7098', n: 14, ao: 0 });
    k.at({ x: -1.6, y, z: -29.4 }, () => {
      for (const sx of [-1, 1]) k.box(0.12, 0.6, 0.25, { x: sx * 0.45, c: '#b23a28' });
      eave(k, 1.5, 0.45, 0.8, { c: '#5c4434', y: 0.55 });
    });
    ctx.mesh(k, {}, { glow: 2 });
    if (near) ctx.instances(cherry(), [[1.9, -31.6], [0.2, -30.2], [1.6, -29.9], [-3.6, -33.8], [-2.8, -30], [1.7, -33.9]].map(([x, z]) => ({ x: x!, z: z!, s: 1.0, ry: x! * 90 })), { leaf: 1 });
  }
  {
    // Gion: two lanes of teahouses and the Yasaka pagoda
    const k = new Kit();
    for (let i = 0; i < 6; i++) for (const [z, ry] of [[-21.4, 180], [-23.4, 0], [-25.0, 0]] as const) {
      const x = 12.6 + i * 1.15;
      if (i === 3 && z < -22) continue;
      teahouse(k, x, ctx.h(x, z) - 0.04, z, ry, 0.95);
    }
    ctx.mesh(k, {}, { glow: 2.2 });
    ctx.mesh(pagoda5('#6a4434'), { x: 16.1, z: -24.8, s: 1.9, ground: true });
    ctx.mesh(torii(1.2), { x: 11.4, z: -22.4, ry: 90, ground: true });
    ctx.mesh(torii(1.0), { x: 21, z: -28.6, ry: -20, ground: true });
    const s = new Kit();
    hall(s, 1.6, 1.0, { wall: '#b23a28', wood: '#e9e2d2', tall: 1.3 });
    ctx.mesh(s, { x: 21, z: -30.2, ry: -20, ground: true });
    halo(15.5, 1, -22.6, 5.5, '#ff6a3a', 0.5);
  }
  {
    // Mibu: a temple yard where the wolves of Mibu drill
    const y = ctx.h(-22, -19.6);
    const k = new Kit();
    k.box(3.8, 0.05, 2.8, { x: -22, y: y - 0.01, z: -19.6, c: '#cdbd98', ao: 0 });
    k.at({ x: -22.4, y, z: -20.4 }, () => hall(k, 1.8, 1.0, { tall: 1.25 }));
    dobei(k, [-23.9, -18.2], [-22.6, -18.2], y, 0.35);
    dobei(k, [-21.4, -18.2], [-20.1, -18.2], y, 0.35);
    dobei(k, [-23.9, -21], [-23.9, -18.2], y, 0.35);
    for (const [x, z] of [[-23.2, -18.6], [-21.6, -18.0], [-20.6, -18.6], [-20.4, -20]] as const) banner(k, x, y, z);
    ctx.mesh(k, {}, { glow: 2 });
  }

  houses.forEach((k, i) => ctx.instances(k, lots[i]!.map((l) => ({ ...l, y: -0.03 }))));
  if (near) ctx.instances(cherry(), yards.filter((_, i) => i % 2).map(([x, z]) => ({ x, z, s: 0.6 + rnd() * 0.35, ry: x * 70 })), { leaf: 1, thin: 0.9 });
  {
    // temples rise above the roofs, and the fire watchtowers of the old cities
    const k = new Kit();
    for (const [x, z, ry] of [[-27, -4, 0], [-18, 8, 90], [-29, 9.5, 0], [-15.5, -6.5, 0], [10, -2.5, 0], [-6, -10, 0], [16, 12, 90], [-8, -22, 0], [3, -24, 90], [-20, -32.5, 0], [-24, 25, 90], [-19, 34, 0]] as const) {
      k.at({ x, y: ctx.h(x, z) - 0.03, z, ry }, () => hall(k, 1.5, 0.95, { wall: '#b23a28', wood: '#e9e2d2', roof: '#4f7a72', tall: 1.5 }));
    }
    for (const [x, z] of [[-22.5, -2.5], [-31, 4], [8, 12], [17, 1], [-10, -30], [4, -22], [-26, 37]] as const) {
      const y = ctx.h(x, z);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.beam([x + a * 0.24, y, z + b * 0.24], [x + a * 0.13, y + 1.6, z + b * 0.13], 0.055, { c: '#2e2420' });
      k.box(0.42, 0.06, 0.42, { x, y: y + 1.5, z, c: '#5a3626' });
      k.at({ x, y: y + 1.9, z }, () => eave(k, 0.66, 0.24, 0.66, { c: '#39414f' }));
      k.box(0.12, 0.14, 0.12, { x, y: y + 1.62, z, c: '#ffb45a', glow: 1 });
    }
    ctx.mesh(k, {}, { glow: 2 });
  }

  // ================================================================ Fuji, a block of its own behind everything
  const fuji = ctx.block('fuji', { x: -1, y: 0, z: -64, s: 0.95 });
  if (near) {
    fuji.plant('spruce', { mask: 'wood', n: 1100, size: [0.55, 1.1], maxSlope: 2, maxH: 8 });
    fuji.plant('sakura', { mask: 'sakura', n: 260, size: [0.7, 1.2] });
    // Hokusai's low clouds lie around the waist of the mountain
    for (const [x, y, z, s] of [[-13, 9, 6, 1.2], [-6, 8, 11, 0.9], [12, 10.5, 5, 1.1], [17, 9.5, -2, 0.9], [-16, 10, -5, 0.9]] as const)
      fuji.plume({ x, y, z, color: '#f1e6ee', n: 14, size: [2.4 * s, 3.4 * s], height: 0.5, spread: 3.2 * s, life: 22, alpha: 0.34, drift: [1.4, 0] });
  }

  // ================================================================ the black ships and the boats
  const ship = kurofune().build();
  const addShip = (x: number, z: number, ry: number, s: number, phase: number) => {
    const g = new Group();
    g.add(ctx.mesh(ship, { s }, { glow: 2.2, gloss: 0.2 }));
    g.position.set(x, 0.05, z);
    g.rotation.order = 'YXZ';
    g.rotation.y = (ry * Math.PI) / 180;
    ctx.put(g, true);
    ctx.tick((t) => {
      g.position.y = 0.05 + Math.sin(t * 0.8 + phase) * 0.05;
      g.rotation.z = Math.sin(t * 0.6 + phase) * 0.02;
    });
    // smoke from the funnel
    const a = (ry * Math.PI) / 180;
    ctx.plume({ x: x - Math.sin(a) * 0.42 * s, y: 2.15 * s, z: z - Math.cos(a) * 0.42 * s, color: '#3a3540', n: near ? 16 : 7, size: [0.28 * s, 1.15 * s], height: 3.2 * s, spread: 0.12, life: 8, alpha: 0.6, drift: [1.5, -0.3] });
    halo(x, 1.2 * s, z, 3 * s, '#ffb45a', 0.25);
    return g;
  };
  addShip(1.0, 40.6, 70, 2.1, 0);
  addShip(-21, 48, 110, 1.6, 2);
  addShip(23, 48.8, -68, 1.5, 4);

  const sail = (color: string, path: [number, number, number][], speed: number, offset: number, s: number) => {
    const g = new Group();
    g.add(ctx.mesh(skiff(color), { s }, { glow: 2 }));
    ctx.put(g, true);
    ctx.travel(g, path, { speed, offset, bob: 0.03 });
  };
  const harbour: [number, number, number][] = [[-14, 0.02, 47], [-2, 0.02, 46.5], [5, 0.02, 39], [13, 0.02, 47], [28, 0.02, 49], [8, 0.02, 53], [-10, 0.02, 52]];
  for (let i = 0; i < (near ? 5 : 2); i++) sail(i % 2 ? '#ece2c8' : '#d8cdb0', harbour, 0.8, i / 5 + 0.03, 0.95);
  const sumida: [number, number, number][] = [[24.8, E - 0.3, -12], [22.9, E - 0.3, -2], [23.8, E - 0.3, 6], [26.6, E - 0.3, 14], [26, E - 0.3, 6], [23.6, E - 0.3, -1], [25.4, E - 0.3, -11]];
  for (let i = 0; i < (near ? 4 : 1); i++) sail(i % 2 ? '#e8dcc0' : '#c8503a', sumida, 0.5, i / 4, 0.8);
  // the gaps between the sheets carry boats as well
  if (near) {
    sail('#ece2c8', [[-30, 0.02, 17.6], [0, 0.02, 17.9], [31, 0.02, 17.5], [44, 0.02, 24], [0, 0.02, 18.1], [-44, 0.02, 20]], 1.1, 0.3, 0.9);
    sail('#d8cdb0', [[-34, 0.02, -15.4], [0, 0.02, -15.2], [34, 0.02, -15.5], [44, 0.02, -20], [2, 0.02, -15.6], [-44, 0.02, -18]], 0.9, 0.7, 0.9);
  }

  // ================================================================ the glider
  {
    const wings: [number, [number, number, number][], number][] = [
      [1.35, [[22, 9, 30], [13, 8.4, 38], [0, 7.6, 34], [-9, 7.4, 26], [-2, 8, 19], [12, 8.8, 20]], 0],
      [1.0, [[-18, 9.5, 6], [-6, 8.8, -8], [10, 8.4, -4], [16, 9, 8], [0, 9.6, 14]], 0.4],
    ];
    const geo = glider().build();
    for (const [s, path, offset] of wings.slice(0, near ? 2 : 1)) {
      const g = new Group();
      g.add(ctx.mesh(geo, { s }, { glow: 1 }));
      ctx.put(g, true);
      ctx.travel(g, path, { speed: 2.4, offset, bank: 0.7, bob: 0.12 });
    }
  }

  // ================================================================ cherries, pines and woods
  if (near) {
    const open = (x: number, z: number) => (wet(x, z) || (Math.abs(x + 4) < 1.2 && z > 3) ? 0 : 1);
    ctx.plant('spruce', { mask: 'wood', n: 1500, size: [0.42, 0.8], maxSlope: 2.2, area: (x, z) => (away(x, z, [[22, 31, 2.8], [21, -30, 2]]) ? open(x, z) : 0) });
    ctx.plant('sakura', { mask: 'sakura', n: 520, size: [0.44, 0.76], area: open, tint: ['#ffffff', '#ffe4ee'] });
    // cherry avenues along moats and rivers
    const rows: { x: number; z: number; s: number; ry: number }[] = [];
    const add = (x: number, z: number) => {
      if (ctx.dry(x, z)) rows.push({ x, z, s: 0.55 + rnd() * 0.3, ry: rnd() * 360 });
    };
    for (let i = 0; i < 80; i++) {
      const a = (i / 80) * Math.PI * 2;
      if (Math.abs(a - Math.PI / 2) > 0.2) add(-4 + Math.cos(a) * 9.6 + (rnd() - 0.5) * 0.4, 1 + Math.sin(a) * 7.9 + (rnd() - 0.5) * 0.4);
    }
    for (let i = 0; i < 50; i++) {
      const a = (i / 50) * Math.PI * 2;
      if (i % 3) add(-4 + Math.cos(a) * 6 + (rnd() - 0.5) * 0.5, 1 + Math.sin(a) * 4.85 + (rnd() - 0.5) * 0.4);
    }
    for (let z = -12.5; z < 15; z += 0.85) {
      const c = z < -1 ? 24 - (z + 8) * 0.2 : z < 6 ? 22.6 + (z + 1) * 0.14 : 23.6 + (z - 6) * 0.45;
      add(c - 2.3 + (rnd() - 0.5) * 0.4, z);
      add(c + 2.4 + (rnd() - 0.5) * 0.4, z);
    }
    for (let z = -35; z < -17.5; z += 0.9) {
      add(10.4 + (rnd() - 0.5) * 0.4, z);
      add(7.4 + (rnd() - 0.5) * 0.4, z);
    }
    ctx.instances(cherry(), rows, { leaf: 1, thin: 0.9 });
    ctx.instances(cherry(), Array.from({ length: 70 }, (_, i) => ({ x: 22 + Math.cos(i * 2.4) * (2.5 + (i % 9) * 0.55), z: 31.4 + Math.sin(i * 2.4) * (2.5 + (i % 7) * 0.6), s: 0.6 + rnd() * 0.3, ry: i * 40 })).filter((p) => ctx.dry(p.x, p.z) && !wet(p.x, p.z)), { leaf: 1, thin: 0.9 });
    // trees between the roofs of Edo and the port
    ctx.plant('broad', { n: 750, size: [0.4, 0.75], seed: 7, tint: ['#ffffff', '#cfe0a0'], area: (x, z) => (z < -12 || castle(x, z) || wet(x, z) || !away(x, z, [[18, -5, 4], [33, -5, 4.2], [-4, 27.6, 2], [-11, 32, 2], [22, 31, 9]]) || (z > 33 && x > -12) ? 0 : 0.8) });
    ctx.plant('pine', { n: 520, size: [0.45, 0.85], area: (x, z) => (away(x, z, [[22, 31, 5.5]]) ? 0 : away(x, z, [[22, 31, 2.8]]) ? 1 : 0.02) });
    ctx.plant('pine', { n: 420, size: [0.4, 0.75], seed: 3, area: (x, z) => (castle(x, z) && !((Math.abs(x + 4) < 3.4 && Math.abs(z - 1) < 2.8) || Math.abs(x + 4) < 1) ? 0.5 : 0) });
  }

  // ================================================================ fireworks over the Sumida
  if (near) {
    const SPARKS = near ? 110 : 30;
    const colors = ['#ff5a48', '#ffd86a', '#72d8ff', '#ff8ad0', '#9dff9a', '#fff2d8'];
    const shells = [[25, 14, 1], [19, 18, 9], [30, 17, 6], [23, 20, -8], [13, 15.5, 12], [33, 13, -2]].slice(0, near ? 6 : 3);
    const dot = new Kit();
    dot.ball(0.1, { c: '#ffffff', glow: 1, n: 4, ao: 0, y: -0.1 });
    const geo = dot.build();
    const dirs: Vector3[] = [];
    for (let i = 0; i < SPARKS; i++) {
      const y = 1 - (2 * (i + 0.5)) / SPARKS;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      dirs.push(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const M = new Matrix4();
    const Q = new Quaternion();
    const P = new Vector3();
    const S = new Vector3();
    const C = new Color();
    const bursts = shells.map(([x, y, z], n) => {
      const mesh = ctx.instances(geo, dirs.map(() => ({ x: x!, z: z!, y: y!, c: colors[n % colors.length]! })), { glow: 3.2 }, true) as InstancedMesh;
      dirs.forEach((_, i) => mesh.setColorAt(i, C.set(colors[(n + (i % 7 === 0 ? 2 : 0)) % colors.length]!)));
      mesh.frustumCulled = false;
      const light = ctx.glow({ x: x!, y: y!, z: z!, size: 7, color: colors[n % colors.length]!, power: 0.3 });
      return { mesh, light, x: x!, y: y!, z: z!, off: n * 0.29 + 0.45 };
    });
    ctx.tick((t) => {
      const night = ctx.air.uSunColor!.value.g < 0.9;
      for (const h of halos) h.visible = night;
      for (const b of bursts) {
        const u = (t / 3.4 + b.off) % 1;
        b.mesh.visible = night && u < 0.85;
        b.light.visible = night && u < 0.45;
        if (!b.mesh.visible) continue;
        const rad = 4.6 * (1 - Math.pow(1 - Math.min(1, u / 0.7), 3));
        const size = u < 0.55 ? 1.15 : 1.15 * Math.max(0, 1 - (u - 0.55) / 0.3);
        dirs.forEach((d, i) => {
          const k = i % 3 === 0 ? 0.6 : 1;
          P.set(b.x + d.x * rad * k, b.y + d.y * rad * k - u * u * 1.8, b.z + d.z * rad * k);
          b.mesh.setMatrixAt(i, M.compose(P, Q, S.setScalar(size * k)));
        });
        b.mesh.instanceMatrix.needsUpdate = true;
      }
    });
  }

  // ================================================================ air
  ctx.weather({ kind: 'petals', x: 0, z: 0, reach: 40, height: 12, amount: 0.7, size: 0.18 });
  ctx.birds({ x: -6, y: 7, z: 52, n: 14, r: 8, color: '#f4f2ee', size: 0.45 });
  ctx.birds({ x: 16, y: 9, z: -20, n: 10, r: 6, color: '#2a2a34' });
};

const PL = '#e9e2d2';

/** A cherry tree for the avenues. */
function cherry(): Kit {
  const k = new Kit();
  k.cyl(0.03, 0.045, 0.42, { c: '#3a2a28', n: 4, ao: 0 });
  k.crown(0.36, { c: '#b06a86', tip: '#f4ccd8', y: 0.3, squash: 0.66, seed: 9 });
  return k;
}

export default build;
