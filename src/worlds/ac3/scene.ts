import { mulberry } from '../../engine/noise';
import { bridge, boat, sailship } from '../../engine/models';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { bear, cabin, cannon, church, colonialHouses, deer, eagle, giantPine, longhouse, palisade, soldier, stateHouse, tent, SNOW, WIN } from './build';

// =================================================================== Kanatahséton
function village(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit();
  const cx = -8;
  const cz = -6;
  const houses: [number, number, number, number, number][] = [
    // x, z, Länge, Breite, Drehung
    [-9.6, -10.6, 11, 4.6, 8],
    [-16.2, -4.6, 8, 3.6, 70],
    [0, -5.4, 7.4, 3.3, -66],
    [-14.2, 2.2, 6, 2.9, 30],
    [-1.8, 2.4, 5.6, 2.9, -28],
  ];
  houses.forEach(([x, z, L, W, ry], i) => k.at({ x, y: c.h(x, z) - 0.05, z, ry }, () => longhouse(k, L, W, near, i + 1)));

  // Palisade, vorn nach Süden offen
  const ring: [number, number][] = [];
  for (let i = 0; i <= 26; i++) {
    const a = ((38 + (284 * i) / 26) * Math.PI) / 180;
    ring.push([cx + Math.sin(a) * 11.4, cz + Math.cos(a) * 9]);
  }
  if (near) palisade(k, ring, { h: 1.15, step: 0.34, ground: (x, z) => c.h(x, z), seed: 4 });

  if (near) {
    const y = (x: number, z: number) => c.h(x, z);
    // Gestelle mit Maiskolben und Fellen
    for (const [x, z, ry] of [[-11.5, -3.2, 30], [-4.6, -3.4, -35], [-8.2, 1.8, 0]] as const)
      k.at({ x, y: y(x, z), z, ry }, () => {
        for (const e of [-0.8, 0.8]) k.cyl(0.05, 0.06, 1.1, { c: '#5a3d27', x: e, n: 5 });
        k.beam([-0.9, 1.05, 0], [0.9, 1.05, 0], 0.07, { c: '#6b4a30' });
        for (let i = 0; i < 7; i++) k.box(0.1, 0.36, 0.1, { c: i % 3 ? '#d99a2e' : '#a8361f', x: -0.66 + i * 0.22, y: 0.62, ao: 0 });
      });
    // Kanus, Holzstapel, Bewohner
    for (const [x, z, ry] of [[-15, 1.8, 70], [2.4, -1.8, 110], [3.6, -13, 45]] as const)
      k.at({ x, y: y(x, z) + 0.1, z, ry }, () => k.tube([[0, 0.14, -0.9], [0, 0, -0.45], [0, 0, 0.45], [0, 0.14, 0.9]], (t) => 0.04 + Math.sin(t * Math.PI) * 0.16, { c: '#c9a26a', n: 6 }));
    const r = mulberry(12);
    const coats = ['#8a2f20', '#3c5a6e', '#8c6b45', '#d8ccb0', '#5b6d46'];
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.28;
      const d = 0.9 + r() * 3.4;
      const x = cx + Math.sin(a) * d * 1.3;
      const z = -3.4 + Math.cos(a) * d * 0.75;
      k.at({ x, y: y(x, z), z, ry: (a * 180) / Math.PI + 180, s: 0.95 }, () => {
        k.box(0.2, 0.34, 0.13, { c: coats[i % coats.length]!, top: 0.7 });
        k.ball(0.072, { c: '#b9845f', y: 0.33, n: 6 });
        k.box(0.1, 0.06, 0.12, { c: '#1d1613', y: 0.44, ao: 0 });
      });
    }
    // großes Feuer mit Steinkreis
    k.at({ x: -8, y: y(-8, -3.6), z: -3.6 }, () => {
      k.ring(9, 0.7, (q, i) => q.rock(0.17, { c: '#57524e', seed: i }));
      for (let i = 0; i < 5; i++) k.beam([Math.sin(i * 1.26) * 0.55, 0.05, Math.cos(i * 1.26) * 0.55], [0, 0.75, 0], 0.13, { c: '#3a2618' });
    });
  }
  c.mesh(k, {}, { glow: 1.9, flicker: 0.12 });

  c.fire({ x: -8, z: -3.6, size: 1.6 });
  c.glow({ x: -8, y: c.h(-8, -4) + 2, z: -4.5, color: '#ff8a30', size: 13, power: 0.45, pulse: 0.12 });
  if (near) {
    c.fire({ x: -12.3, z: -1.9, size: 0.45 });
    c.fire({ x: -3.7, z: -1.9, size: 0.45 });
    for (const [x, z] of [[-12, -11.2], [-6, -10.4], [-15, -5.6], [-0.4, -6.2]] as const)
      c.plume({ x, z, y: c.h(x, z) + 4, color: '#b9b6ba', n: 12, height: 6, size: [0.35, 1.3], drift: [-1.6, -0.5], life: 8, alpha: 0.4 });
  }
}

// =================================================================== Wasserfall
function falls(c: WorldCtx): void {
  const lip = (x: number) => {
    for (let z = -25; z < -14; z += 0.15) if (c.h(x, z) < 9.4) return z;
    return -20;
  };
  /** The river has cut a notch into the rim: where its bed breaks away. */
  const notch = (x: number) => {
    for (let z = -23.6; z < -18; z += 0.1) if (c.h(x, z) - c.h(x, z + 0.6) > 0.45) return z;
    return -22;
  };
  const flow = (x: number, w: number, speed: number) => {
    const z = notch(x);
    const y = c.h(x, z) + 0.2;
    const path: [number, number, number][] = [[x, c.h(x, z - 1.2) + 0.14, z - 1.2]];
    for (let i = 0; i <= 6; i++) path.push([x, y - (y - 0.95) * (i / 6) ** 2, z + i * 0.55]);
    c.fall(path, { w, speed, color: '#e2f2fc', alpha: 1, glow: 0.35 });
  };
  // from afar one white veil, close up many strands that fall at their own pace
  const z = notch(1.5) + 1;
  if (c.near) {
    for (const [x, w, speed] of [[-0.35, 0.8, 1.1], [0.25, 1.15, 1.45], [0.85, 0.9, 1.25], [1.4, 1.35, 1.6], [2.05, 1.0, 1.35], [2.6, 1.2, 1.5], [3.2, 0.75, 1.15], [-1.8, 0.6, 1], [4.8, 0.9, 1.15]] as const) flow(x, w, speed);
  } else flow(1.5, 4.4, 1.4);
  c.plume({ x: 1.5, z: z + 2.4, y: 1.1, color: '#e8f2f8', n: 30, height: 3.2, spread: 2.2, size: [0.9, 2.6], drift: [0, 0.6], life: 3.4, alpha: 0.5 });
  const k = c.kit();
  const r = mulberry(8);
  if (c.near) {
    // Felsrippen und Eiszapfen an der Wand
    for (let i = 0; i < 70; i++) {
      const x = -26 + r() * 36;
      if (Math.abs(x - 1.5) < 3.8) continue;
      const lz = lip(x);
      const y = r() * 8.4;
      k.rock(0.45 + r() * 0.75, { c: ['#46505e', '#59616d', '#3c4552'][i % 3]!, x, y, z: lz + 1.2 - (y / 10) * 0.9, seed: i, squash: 1.5 });
      if (i % 2) k.rock(0.5, { c: SNOW, x, y: y + 1.1, z: lz + 0.9 - (y / 10) * 0.9, seed: i + 3, squash: 0.35 });
    }
    for (let i = 0; i < 90; i++) {
      const x = -12 + r() * 22;
      if (Math.abs(x - 1.5) < 2.8) continue;
      const lz = lip(x);
      k.cone(0.07 + r() * 0.09, 0.5 + r() * 1.5, { c: '#bfe0f0', x, y: 9.9 - r() * 0.6, z: lz + 0.55, rz: 180, n: 5, glow: 0.12 });
    }
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.28;
      const x = 1.9 + Math.sin(a) * 4.3;
      const pz = -16.4 + Math.cos(a) * 2.3;
      k.rock(0.3 + r() * 0.4, { c: '#59616d', x, y: c.h(x, pz) - 0.2, z: pz, seed: i });
    }
    c.mesh(k, {});
  }
}

// =================================================================== Riesenbäume und Adler
function forest(c: WorldCtx): void {
  const spots: [number, number, number, number][] = [
    [-19, -12.5, 1.55, 0], [-20.5, -0.5, 1.2, 1], [-13.5, -16.5, 1.25, 2], [9.6, -15.6, 1.4, 1], [5.6, -1.4, 0.9, 2], [-17, 3.6, 0.95, 0],
    [-25, -14, 1.5, 2], [-24, -5, 1.2, 0], [15.2, -16.5, 1.2, 0], [26, 4.2, 0.85, 1], [8.2, -16.8, 1.0, 2], [-31, -10, 1.25, 1], [-29, -1, 0.9, 2], [-12, -26, 1.0, 1], [3, -27, 1.15, 0],
  ];
  const variants = [1, 2, 3].map((s) => giantPine(s, c.near));
  variants.forEach((v, i) => c.instances(v, spots.filter((s) => s[3] === i).map(([x, z, s]) => ({ x, z, s, ry: x * 40, y: -0.1 }))));

  // der Horstbaum: ein uralter Stamm mit Adlernest
  const k = c.kit('#5d4535');
  const x = -22;
  const z = -7;
  k.at({ x, y: c.h(x, z) - 0.2, z }, () => {
    k.tube([[0, 0, 0], [0.3, 4, 0.1], [-0.2, 9, 0], [0.2, 13.5, 0]], (t) => 1.05 - t * 0.55, { n: 9 });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      k.tube([[0, 1.6, 0], [Math.sin(a) * 1.3, 0.4, Math.cos(a) * 1.3], [Math.sin(a) * 2.5, -0.1, Math.cos(a) * 2.5]], (t) => 0.55 * (1 - t * 0.8), { n: 6 });
    }
    for (const [a, y, l] of [[0.6, 7, 3.6], [-1.4, 9.5, 3.4], [2.4, 10.6, 3], [-2.8, 12, 2.6], [1.4, 12.6, 2.4]] as const) {
      const ex = Math.sin(a) * l;
      const ez = Math.cos(a) * l;
      k.tube([[0, y, 0], [ex * 0.5, y + 0.4, ez * 0.5], [ex, y + 1.5, ez]], (t) => 0.3 * (1 - t * 0.75), { n: 6 });
      k.beam([ex * 0.5, y + 0.4, ez * 0.5], [ex * 0.6 + ez * 0.25, y + 1.6, ez * 0.6 - ex * 0.25], 0.14);
      k.rock(0.42, { c: SNOW, x: ex * 0.62, y: y + 0.55, z: ez * 0.62, squash: 0.35, seed: 3 });
    }
    k.lathe([[0.4, 0], [1.3, 0.35], [1.45, 0.75], [1.15, 0.8], [0.3, 0.45]], { c: '#7b5a32', x: 0.2, y: 13.2, n: 12 });
    if (c.near) for (let i = 0; i < 34; i++) {
      const a = i * 0.77;
      k.beam([0.2 + Math.sin(a) * 1.15, 13.65 + (i % 4) * 0.1, Math.cos(a) * 1.15], [0.2 + Math.sin(a + 0.9) * 1.55, 13.9 + (i % 3) * 0.08, Math.cos(a + 0.9) * 1.55], 0.07, { c: i % 2 ? '#8d6a3c' : '#5c4225' });
    }
    k.add(eagle(), { x: 0.2, y: 14.6, z: 0.3, s: 0.85, ry: 30 });
  });
  c.mesh(k, {});

  if (c.near) {
    const e = eagle().build();
    for (const [ex, ey, ez, r, sp] of [[-10, 17, -17, 8, 2.1], [10, 13, -4, 6, 1.6]] as const) {
      const m = c.mesh(e, { s: 1.35 });
      c.travel(m, Array.from({ length: 8 }, (_, i) => [ex + Math.sin((i / 8) * 6.283) * r, ey + Math.sin(i * 1.6) * 0.6, ez + Math.cos((i / 8) * 6.283) * r * 0.7] as [number, number, number]), { speed: sp, bank: 0.5 });
    }
  }
}

// =================================================================== Häuser in Reihen
function streets(c: WorldCtx, o: { x: number; z: number; rx: number; rz: number; snow: boolean; seed: number; ry: number; keep: (x: number, z: number) => boolean; size?: number }): void {
  const r = mulberry(o.seed);
  const types = colonialHouses(o.snow, c.near);
  const per: { x: number; z: number; ry: number; s: number; y: number }[][] = types.map(() => []);
  const s = (o.size ?? 1.05) * (c.near ? 1 : 2.3);
  const ca = Math.cos((o.ry * Math.PI) / 180);
  const sa = Math.sin((o.ry * Math.PI) / 180);
  for (let row = -o.rz; row <= o.rz; row += 1.25 * s) {
    for (let u = -o.rx; u <= o.rx; ) {
      const t = Math.floor(r() * types.length);
      const w = types[t]!.w * s;
      const x = o.x + (u + w / 2) * ca + row * sa;
      const z = o.z - (u + w / 2) * sa + row * ca;
      u += w + (r() < 0.14 ? 0.6 : 0.07);
      if ((u / o.rx) ** 2 * 0.62 + (row / o.rz) ** 2 * 0.62 > 1 || !o.keep(x, z) || !c.dry(x, z) || c.slope(x, z) > 0.8) continue;
      per[t]!.push({ x, z, ry: o.ry + (Math.round(row) % 2 ? 180 : 0) + (r() - 0.5) * 6, s: s * (0.9 + r() * 0.22), y: -0.05 });
    }
  }
  per.forEach((list, i) => list.length && c.instances(types[i]!.kit, list, { glow: 1.5 }));
}

function pier(k: ReturnType<WorldCtx['kit']>, x: number, z: number, len: number, ry: number): void {
  k.at({ x, z, ry }, () => {
    k.box(0.9, 0.12, len, { c: '#6b5038', y: 0.35, z: len / 2, ao: 0 });
    for (let i = 0; i <= len; i += 0.8) for (const s of [1, -1]) k.cyl(0.08, 0.08, 1.1, { c: '#43301f', x: s * 0.42, y: -0.6, z: i, n: 5 });
    for (let i = 0; i < 4; i++) k.cyl(0.16, 0.16, 0.34, { c: '#7a5a38', x: (i % 2 ? 0.22 : -0.2), y: 0.47, z: 0.5 + i * 0.55, n: 8 });
  });
}

function ship(c: WorldCtx, x: number, z: number, ry: number, o: { s: number; masts?: 1 | 2 | 3; flag?: string; hull?: string; trim?: string; sail?: string }, sway = 0): void {
  const m = c.mesh(sailship({ ...o, guns: true }), { x, z, y: -0.12 * (o.s / 5), ry }, { thin: 0.45, glow: 1.6 });
  if (sway && c.near) c.tick((t) => {
    m.rotation.z = Math.sin(t * 0.9 + x) * 0.035 * sway;
    m.position.y = -0.12 * (o.s / 5) + Math.sin(t * 1.3 + z) * 0.06;
  });
}

// =================================================================== Boston
function boston(c: WorldCtx): void {
  streets(c, {
    x: 31, z: -1, rx: 7, rz: 6.2, snow: true, seed: 5, ry: 6,
    keep: (x, z) => Math.hypot((x - 31.5) / 1.3, z - 0.6) > 1.9 && Math.hypot(x - 27, z + 3.2) > 1.3 && Math.hypot(x - 35.4, z - 0.6) > 1.2 && Math.hypot(x - 33, z + 4.6) > 1.1,
  });
  const k = c.kit();
  k.at({ x: 31.6, y: c.h(31.6, 0.6), z: 0.6, s: 1.15 }, () => stateHouse(k));
  k.at({ x: 27, y: c.h(27, -3.2), z: -3.2 }, () => church(k, 8.2, true));
  k.at({ x: 35.4, y: c.h(35.4, 0.6), z: 0.6, ry: -10 }, () => church(k, 6.6, true));
  k.at({ x: 33, y: c.h(33, -4.6), z: -4.6 }, () => church(k, 5.4, true));
  if (c.near) {
    pier(k, 39.6, -0.6, 4.6, 96);
    pier(k, 39, 3, 4, 78);
    pier(k, 31, -6.6, 2.8, 180);
    pier(k, 27, -7.2, 2.4, 180);
  }
  c.mesh(k, {}, { glow: 1.6 });
  ship(c, 45.4, 1.6, 8, { s: 5.2, flag: '#a3281c' }, 1);
  if (c.near) {
    ship(c, 44.8, -7.4, -70, { s: 3.8, masts: 2 }, 1);
    ship(c, 42, 9.5, 24, { s: 4.4, flag: '#a3281c' }, 1);
    const row = boat({ c: '#5b3f28' }).build();
    for (const [x, z, ry] of [[35, -9, 80], [28.5, -10, 100], [43.5, -1.8, 10], [41, 5.6, 60]] as const) c.mesh(row, { x, z, y: 0, ry, s: 1.3 });
    for (const [x, z] of [[28, 0], [34, -2.4], [30, 3], [25.5, -1]] as const) c.plume({ x, z, y: c.h(x, z) + 1.8, color: '#a9a5a8', n: 8, height: 3.4, size: [0.25, 0.9], drift: [-1.4, -0.4], life: 7, alpha: 0.4 });
  }
}

// =================================================================== New York
function newYork(c: WorldCtx): void {
  const burnt = (x: number, z: number) => Math.hypot(x + 30.6, z - 22) < 3.9;
  streets(c, { x: -27, z: 24, rx: 6.6, rz: 6, snow: false, seed: 9, ry: -14, keep: (x, z) => !burnt(x, z) && Math.hypot(x + 24, z - 20.4) > 1.5 });
  const k = c.kit();
  k.at({ x: -24, y: c.h(-24, 20.4), z: 20.4, ry: -14 }, () => church(k, 7, false));
  // das abgebrannte Viertel: Mauerreste, Kamine, verkohlte Sparren, Gerüste
  const r = mulberry(41);
  const n = c.near ? 34 : 8;
  for (let i = 0; i < n; i++) {
    const x = -30.6 + (i % 6) * 1.25 - 3.1 + r() * 0.5;
    const z = 22 + Math.floor(i / 6) * 1.25 - 3 + r() * 0.5;
    if (!burnt(x, z) || !c.dry(x, z)) continue;
    k.at({ x, y: c.h(x, z), z, ry: -14 + (r() - 0.5) * 10 }, () => {
      const h = 0.35 + r() * 0.85;
      k.box(0.11, h * 1.3, 0.75, { c: '#8a7a72', x: -0.42 });
      k.box(0.8, h * (0.45 + r() * 0.6), 0.11, { c: '#6e5e58', z: -0.34 });
      k.box(0.18, h + 0.4, 0.18, { c: r() < 0.6 ? '#a8432c' : '#4a3e3a', x: 0.36, z: -0.2 });
      for (let j = 0; j < 3; j++) k.beam([-0.4 + r() * 0.2, h * r(), -0.3 + j * 0.3], [0.35, 0.05 + r() * 0.3, -0.3 + j * 0.3 + r() * 0.2], 0.06, { c: '#15100f' });
      if (i % 3 === 0) k.box(0.45, 0.09, 0.45, { c: '#ff6a1e', y: 0.04, glow: 1.4, ao: 0 });
    });
  }
  if (c.near) for (const [x, z] of [[-33, 20], [-28.6, 25]] as const)
    k.at({ x, y: c.h(x, z), z, ry: -14 }, () => {
      for (const px of [-0.7, 0, 0.7]) for (const pz of [-0.35, 0.35]) k.cyl(0.035, 0.035, 2.1, { c: '#9a7448', x: px, z: pz, n: 4 });
      for (const y of [0.7, 1.35, 2.0]) k.box(1.6, 0.05, 0.85, { c: '#b08a58', y, ao: 0 });
      k.beam([-0.7, 0.7, 0.36], [0, 2, 0.36], 0.05, { c: '#9a7448' });
    });
  if (c.near) {
    pier(k, -21.6, 27.5, 2.6, 90);
    pier(k, -23, 35.6, 4, 12);
  }
  c.mesh(k, {}, { glow: 1.8, flicker: 0.5 });
  c.plume({ x: -31.4, z: 21, y: c.h(-31, 21) + 0.6, color: '#5a4a4c', hot: '#ff7a28', n: 26, height: 10, size: [0.5, 2.6], drift: [-3.4, -1.6], life: 11, alpha: 0.6 });
  if (c.near) {
    c.plume({ x: -29, z: 23.6, y: c.h(-29, 23.6) + 0.3, color: '#6c5e60', n: 14, height: 6, size: [0.3, 1.5], drift: [-2, -0.8], life: 9, alpha: 0.5 });
    c.fire({ x: -31.5, z: 21, size: 0.8 });
    c.fire({ x: -29.4, z: 24.2, size: 0.55 });
    c.fire({ x: -32.6, z: 23.6, size: 0.45 });
    ship(c, -17.8, 37.4, -14, { s: 3.6, masts: 2, flag: '#a3281c' }, 1);
  }
  ship(c, -25, 43.4, 76, { s: 5 }, 1);
}

// =================================================================== Davenport
function davenport(c: WorldCtx): void {
  const k = c.kit();
  const x = 33.8;
  const z = -27.4;
  const y = c.h(x, z);
  k.at({ x, y, z, ry: 8, s: 1.18 }, () => {
    const brick = '#a84530';
    const trim = '#ece3cf';
    k.box(3.4, 0.2, 2, { c: '#7d766c' });
    k.box(3.2, 1.55, 1.7, { c: brick, y: 0.2 });
    k.box(3.3, 0.09, 1.8, { c: trim, y: 1.72, ao: 0 });
    k.roof(3.45, 0.95, 2, { c: '#3a3f4a', y: 1.8, hip: 0.34 });
    k.roof(2.2, 0.3, 0.9, { c: SNOW, y: 2.48, hip: 0.3 });
    // Mittelgiebel mit Säulen
    k.box(1.25, 1.75, 0.3, { c: trim, y: 0.2, z: 0.88 });
    k.at({ y: 1.95, z: 1.2 }, () => k.extrude([[-0.8, 0], [0.8, 0], [0, 0.55]], 0.5, { c: trim }));
    k.box(1.6, 0.1, 0.62, { c: trim, y: 1.88, z: 1.16, ao: 0 });
    for (const e of [-0.68, -0.24, 0.24, 0.68]) k.cyl(0.065, 0.08, 1.7, { c: '#f4ecda', x: e, y: 0.2, z: 1.36, n: 8, ao: 0.1 });
    k.box(0.28, 0.55, 0.05, { c: WIN, y: 0.2, z: 1.05, glow: 1.3, ao: 0 });
    for (const sx of [-1.35, -0.95, 0.95, 1.35]) for (const yy of [0.42, 1.14]) {
      k.box(0.26, 0.42, 0.03, { c: trim, x: sx, y: yy, z: 0.86, ao: 0 });
      k.box(0.18, 0.34, 0.05, { c: WIN, x: sx, y: yy + 0.04, z: 0.86, glow: 1, ao: 0 });
    }
    for (const e of [1, -1]) {
      for (const yy of [0.42, 1.14]) for (const zz of [-0.45, 0.3]) k.box(0.04, 0.34, 0.2, { c: WIN, x: e * 1.61, y: yy, z: zz, glow: 0.8, ao: 0 });
      k.box(0.24, 1.25, 0.34, { c: '#8d3524', x: e * 1.22, y: 1.9 });
      k.box(0.3, 0.07, 0.4, { c: '#2e2624', x: e * 1.22, y: 3.13, ao: 0 });
    }
  });
  if (c.near) {
    // Nachbarn, Steg, Zaun und Treppe zur Bucht
    for (const [hx, hz, ry] of [[30.6, -24.8, 30], [37.4, -25.8, -40], [30.6, -29.4, 10]] as const) k.at({ x: hx, y: c.h(hx, hz), z: hz, ry }, () => cabin(k, 1.1, 0.85, true));
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const px = 35.6 + t * 0.9;
      const pz = -23.8 + t * 3.1;
      k.box(0.7, 0.12, 0.3, { c: '#7a5a3a', x: px, y: Math.max(0.35, c.h(px, pz) + 0.02), z: pz, ry: -16, ao: 0 });
    }
    pier(k, 36.5, -21.2, 3, 24);
    palisade(k, [[30.6, -26.4], [32.4, -23.6], [35.4, -23.4], [37.8, -24.2]], { h: 0.35, step: 0.3, ground: (a, b) => c.h(a, b) + 0.1 });
  }
  c.mesh(k, {}, { glow: 1.6 });
  // die Aquila, Zweimaster vor Anker
  ship(c, 40.4, -17.4, 62, { s: 6.2, masts: 2, hull: '#2c2420', trim: '#c49a4c', sail: '#eee6d2', flag: '#1f4f8a' }, 0.8);
  if (c.near) c.plume({ x: 32.3, z: -27.4, y: y + 3.9, color: '#c6c2c4', n: 10, height: 4, size: [0.25, 1], drift: [-1.4, -0.4], life: 7, alpha: 0.45 });
}

// =================================================================== Krieg
function line(c: WorldCtx, kit: ReturnType<typeof soldier>, x: number, z: number, n: number, rows: number, ry: number, s = 1.25): void {
  if (!c.near) return;
  const r = mulberry(Math.round(x * 13 + z));
  const a = (ry * Math.PI) / 180;
  const items = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 0.42 + (r() - 0.5) * 0.08;
      const v = -j * 0.6;
      items.push({ x: x + Math.cos(a) * u + Math.sin(a) * v, z: z - Math.sin(a) * u + Math.cos(a) * v, ry: ry + (r() - 0.5) * 10, s });
    }
  c.instances(kit, items);
}

function war(c: WorldCtx): void {
  const red = soldier('#b8291c');
  const blue = soldier('#2b4468', '#6a5a48');
  // Lexington: Rotröcke in Linie gegen die Miliz
  line(c, red, 22.6, -9.2, 11, 2, -90);
  line(c, blue, 16.4, -9.8, 9, 1, 90);
  const k = c.kit();
  for (const [x, z, ry] of [[22.4, -12.6, -80], [22.8, -6, -100]] as const) k.at({ x, y: c.h(x, z), z, ry, s: 1.3 }, () => cannon(k));
  for (const [x, z, ry] of [[17.4, -13.4, 0], [20.8, -14.4, 12], [15.4, -6, -30]] as const) k.at({ x, y: c.h(x, z), z, ry }, () => cabin(k, 1.25, 0.9, true));
  // Fahne
  k.at({ x: 23.4, y: c.h(23.4, -9.2), z: -9.2 }, () => {
    k.cyl(0.04, 0.05, 2.2, { c: '#3a281c', n: 5 });
    k.box(0.9, 0.6, 0.04, { c: '#b8291c', x: 0.47, y: 1.55, ao: 0 });
    k.box(0.36, 0.27, 0.06, { c: '#27406e', x: 0.2, y: 1.88, ao: 0 });
  });

  // Concord: die Holzbrücke über den Fluss
  const by = c.h(12.4, -8.4);
  k.at({ x: 9.4, y: Math.max(0, by - 1.1), z: -8.4, ry: -8 }, () => k.add(bridge(5.4, { h: 1.0, w: 1.2, arches: 3, c: '#7a5636', rail: '#5b3f28' })));
  k.at({ x: 13.4, y: c.h(13.4, -11.4), z: -11.4, ry: -14 }, () => cabin(k, 1.3, 0.95, true));
  c.mesh(k, {}, { glow: 1.6 });
  if (c.near) {
    line(c, blue, 6.2, -8, 4, 2, 90, 1.15);
    line(c, red, 13, -8.6, 4, 2, -90, 1.15);
  }

  // Bunker Hill: Schanze auf dem Hügel, Rotröcke stürmen herauf
  const b = c.kit();
  const bx = 29;
  const bz = -13.6;
  for (let i = 0; i <= 14; i++) {
    const a = -1.9 + (i / 14) * 3.8;
    const x = bx + Math.sin(a) * 1.9;
    const z = bz + Math.cos(a) * 1.5;
    b.box(0.6, 0.45, 0.45, { c: i % 2 ? '#6a5236' : '#7a6042', x, y: c.h(x, z) - 0.1, z, ry: (a * 180) / Math.PI });
    b.box(0.5, 0.1, 0.35, { c: SNOW, x, y: c.h(x, z) + 0.34, z, ry: (a * 180) / Math.PI, ao: 0 });
  }
  b.at({ x: bx, y: c.h(bx, bz), z: bz }, () => {
    b.cyl(0.04, 0.05, 2.4, { c: '#3a281c', n: 5 });
    b.box(0.9, 0.55, 0.04, { c: '#2b4468', x: 0.47, y: 1.8, ao: 0 });
  });
  c.mesh(b, {});
  line(c, red, 29, -10.7, 9, 2, 180, 1.1);
  if (c.near) line(c, blue, 29, -13.2, 6, 1, 0, 1.1);

  const smoke = (x: number, z: number, big = 1) => c.plume({ x, z, y: c.h(x, z) + 0.55, color: '#d5cfc8', hot: '#ffcf8a', n: Math.round(12 * big), height: 1.6 * big, spread: 0.9 * big, size: [0.3, 1.2 * big], drift: [-0.9, 0.2], life: 4.5, alpha: 0.6 });
  smoke(21.6, -9.4, 1.4);
  smoke(17.3, -10, 1);
  if (c.near) {
    smoke(29, -11.6, 1.5);
    smoke(12, -8.6, 0.8);
    c.fire({ x: 20.8, z: -14.4, size: 0.5 });
  }
}

// =================================================================== Fort und Winterlager
function fort(c: WorldCtx): void {
  const k = c.kit();
  const x = 14;
  const z = 21;
  const g = (a: number, b: number) => c.h(a, b);
  const P: [number, number][] = [[x - 3.6, z - 3], [x + 3.6, z - 3], [x + 3.6, z + 3], [x + 1, z + 3]];
  const Q: [number, number][] = [[x - 1, z + 3], [x - 3.6, z + 3], [x - 3.6, z - 3]];
  if (c.near) {
    palisade(k, P, { h: 1.15, step: 0.32, ground: g, seed: 6 });
    palisade(k, Q, { h: 1.15, step: 0.32, ground: g, seed: 7 });
  } else for (const [a, b] of [[0, -3], [0, 3]] as const) k.box(7.2, 1.1, 0.25, { c: '#63442b', x: x + a, y: g(x, z + b), z: z + b });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const bx = x + sx * 3.8;
    const bz = z + sz * 3.2;
    k.at({ x: bx, y: g(bx, bz), z: bz }, () => {
      k.cyl(0.75, 0.9, 1.6, { c: '#6b4a30', n: 8, smooth: false });
      k.cyl(1.05, 1.05, 0.5, { c: '#7a5636', y: 1.6, n: 8, smooth: false });
      k.cone(1.15, 0.85, { c: '#3f3533', y: 2.1, n: 8, smooth: false });
      k.box(0.14, 0.16, 0.06, { c: WIN, y: 1.75, z: 1.02, glow: 1, ao: 0 });
    });
  }
  k.at({ x: x - 0.4, y: g(x, z), z: z - 0.9, s: 1.5 }, () => cabin(k, 2, 1.1, false));
  k.at({ x: x + 2.2, y: g(x, z), z: z + 0.6, ry: -90 }, () => cabin(k, 1.5, 0.9, false));
  k.at({ x: x - 2.2, y: g(x, z), z: z + 0.9 }, () => {
    k.cyl(0.05, 0.07, 4.2, { c: '#3a281c', n: 6 });
    k.box(1.5, 0.95, 0.05, { c: '#c02a1c', x: 0.78, y: 3.15, ao: 0 });
    k.box(0.65, 0.44, 0.08, { c: '#24427a', x: 0.34, y: 3.66, ao: 0 });
  });
  for (const e of [-0.9, 0.9]) k.at({ x: x + e, y: g(x + e, z + 3.6), z: z + 3.6, ry: 0 }, () => cannon(k));
  for (let i = 0; i < 4; i++) tent(k, x - 2 + i * 1.1, g(x, z), z + 1.9, 0.85, 90);
  c.mesh(k, {}, { glow: 1.6 });
  line(c, soldier('#b8291c'), x, z + 4.6, 8, 1, 0, 1.2);
  c.fire({ x: x + 0.3, z: z + 0.7, size: 0.55 });
  if (c.near) c.plume({ x: x + 1.8, z: z - 1.6, y: g(x, z) + 1.4, color: '#8d8487', n: 16, height: 6, size: [0.3, 1.6], drift: [-2.4, -0.8], life: 9, alpha: 0.45 });
}

function valleyForge(c: WorldCtx): void {
  const k = c.kit();
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const x = -40.6 + i * 2.1;
    const z = 27.4 + j * 2.6;
    k.at({ x, y: c.h(x, z), z, ry: (i - 1.5) * 4 }, () => cabin(k, 1.25, 0.9, true));
  }
  for (let i = 0; i < 5; i++) tent(k, -40.4 + i * 1.5, c.h(-40.4 + i * 1.5, 32.6), 32.6, 1, 90);
  c.mesh(k, {}, { glow: 1.6 });
  c.fire({ x: -37, z: 31.2, size: 0.55 });
  if (c.near) {
    c.fire({ x: -39.6, z: 28.8, size: 0.35 });
    line(c, soldier('#2b4468', '#8a7a62'), -36, 33.8, 6, 1, 180, 1.15);
    c.weather({ kind: 'snow', x: -37, z: 29, reach: 6, height: 8, amount: 0.12 });
  }
}

// =================================================================== Wild
function wildlife(c: WorldCtx): void {
  const d = deer().build();
  const d2 = deer('#6e4a30').build();
  for (const [x, z, ry, s] of [[-15, 8, 60, 1.5], [-13, 9.4, 100, 1.25], [-16.6, 9.8, 20, 1.0], [15, 5.4, -50, 1.4], [16.8, 4, -90, 1.15], [1, 24, 30, 1.3], [2.8, 25, -20, 1.0], [-9, 6.6, 130, 1.3]] as const)
    c.mesh(s > 1.3 ? d2 : d, { x, z, ry, s, ground: true });
  const b = bear().build();
  for (const [x, z, ry, s] of [[4.4, 4.4, -35, 1.6], [6.2, 3.2, -60, 0.9], [-22, 2, 50, 1.5], [-18, 14, 120, 1.3]] as const) c.mesh(b, { x, z, ry, s, ground: true });
  // eine Herde zieht vor dem Dorf vorbei
  const way: [number, number, number][] = [[-20, 0, 6], [-12, 0, 6.4], [-4, 0, 8], [3, 0, 6], [1, 0, 10], [-8, 0, 11], [-18, 0, 9.5]];
  for (let i = 0; i < 4; i++) {
    const m = c.mesh(d, { s: 1.35 - i * 0.1 });
    c.travel(m, way, { speed: 0.9, ground: true, offset: -i * 1.7, bob: 0.05 });
  }
}

const build: SceneBuilder = (ctx) => {
  village(ctx);
  falls(ctx);
  forest(ctx);
  boston(ctx);
  newYork(ctx);
  davenport(ctx);
  war(ctx);
  fort(ctx);
  valleyForge(ctx);
  if (!ctx.near) return;
  wildlife(ctx);

  const canoe = boat({ c: '#b08455' }).build();
  const river: [number, number, number][] = [[6.8, 0.1, -12.4], [9, 0.1, -6], [10.4, 0.1, -2], [9, 0.1, 4], [3, 0.1, 9], [-2, 0.1, 14], [-9, 0.1, 17]];
  for (const off of [0, 14]) {
    const m = ctx.mesh(canoe, { s: 1.3 });
    const up = [...river].reverse().slice(1, -1);
    ctx.travel(m, [...river, ...up].map(([x, , z], i) => [x + (i >= river.length ? 0.35 : 0), Math.max(0.05, ctx.h(x, z) + 0.06), z] as [number, number, number]), { speed: 0.8, offset: off });
  }

  ctx.plant('snowpine', { mask: 'snow', n: 3000, size: [0.9, 1.9], maxSlope: 1.3 });
  ctx.plant('spruce', { mask: 'dark', n: 900, size: [1.0, 1.9], maxSlope: 1.3, tint: ['#c4d8d6', '#e8f0f0'] });
  ctx.plant('maple', { mask: 'red', n: 1600, size: [0.8, 1.5], tint: ['#ffffff', '#ffd9b0', '#ff9d80'] });
  ctx.plant('golden', { mask: 'gold', n: 600, size: [0.8, 1.4], tint: ['#ffffff', '#ffc890'] });
  ctx.plant('autumnbirch', { mask: 'gold', n: 600, size: [0.9, 1.5], seed: 2 });
  ctx.plant('pine', { mask: 'gold', n: 350, size: [0.9, 1.6], seed: 3 });
  ctx.plant('rock', { area: (x, z) => (z < 2 ? 0.25 : 0.08), n: 260, size: [0.4, 1.1], tint: ['#b8c2d0'], maxSlope: 2 });
  ctx.plant('bush', { area: (x, z) => (z > 8 && ctx.mask('red', x, z) < 0.3 && Math.hypot(x + 27, z - 24) > 8 && Math.hypot(x - 7, z - 18) > 6 ? 0.5 : 0), n: 700, size: [0.4, 0.9], tint: ['#ff9a60', '#ffd070', '#c8c890'] });

  ctx.weather({ kind: 'snow', x: -4, z: -26, reach: 30, height: 24, amount: 0.55 });
  ctx.weather({ kind: 'leaves', x: -2, z: 22, reach: 24, height: 11, amount: 0.45, color: '#d2502a', speed: 0.7 });
  ctx.birds({ x: 40, y: 7, z: 4, n: 14, r: 7, size: 0.35, color: '#f2f0ea' });
  ctx.birds({ x: -8, y: 12, z: 16, n: 18, r: 11, size: 0.3, color: '#2a2224' });
};

export default build;
