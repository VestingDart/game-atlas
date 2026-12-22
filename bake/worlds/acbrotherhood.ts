import { defineBake, smooth, clamp } from '../lib/index.ts';

/** Rom um 1500: Stadt in ihren Mauern, sieben Hügel, der Tiber, ringsum Campagna. */
export default defineBake({
  main: {
    seed: 1503,
    sculpt(t) {
      t.set((x, z) => 1.15 + 0.35 * t.blob(x, z, 16));
      t.hills({ h: 0.8, scale: 10 });
      // the hills of Rome, soft and green
      const hill = (x: number, z: number, r: number, h: number) => t.add((px, pz) => h * smooth(r, r * 0.35, Math.hypot(px - x, pz - z) + t.blob(px, pz, 4, 3, 7) * r * 0.22));
      hill(-1, -29, 9, 2.6);   // Pincio
      hill(14, -19, 9, 2.2);   // Quirinal
      hill(30, -3, 11, 2.8);   // Esquilin
      hill(23, 27, 9, 2.4);    // Caelius
      hill(-3, 32, 8, 2.8);    // Aventin
      hill(-28, 10, 10, 4.2);  // Gianicolo
      hill(-42, -17, 9, 3.4);  // Vatikanhügel
      hill(30, -38, 10, 3);
      hill(42, 40, 10, 2.6);
      hill(-40, 36, 12, 3.6);
      // Monteriggioni sits on a hill of its own
      t.peak(-35, -35, { h: 6.2, r: 10, sharp: 1.15, rough: 0.3 });
      // far blue mountains along the northern and eastern edge
      t.range([[-18, -46], [0, -47], [16, -45], [30, -47], [46, -44]], { h: 5.5, w: 7 });
      t.range([[47, -34], [46, -18], [48, -2]], { h: 4, w: 6 });

      // building grounds
      t.flatten(-35, -35, 5.4, { h: 6.6, edge: 2.5 });
      t.flatten(14, 9, 13, { h: 1.3, edge: 3 });
      t.flatten(1, 8, 7, { h: 1.3, edge: 3 });
      t.flatten(3, -2, 4, { h: 1.4, edge: 2 });
      t.flatten(-4, -4, 6, { h: 1.3, edge: 3 });
      t.flatten(-23, -10, 6, { h: 1.3, edge: 2 });
      t.flatten(-35, -10, 7.5, { h: 2.0, edge: 2.5 });
      t.flatten(10, 29, 5.6, { h: 1.6, edge: 2.5 });
      t.flatten(0, 23, 6, { h: 1.0, edge: 3 });
      t.flatten(6, 21, 5, { h: 1.0, edge: 3 });

      t.cut([[-47, -46], [-30, -48], [-6, -47], [20, -48], [46, -46], [48, -22], [46, 0], [48, 26], [44, 45], [20, 46], [2, 48], [-24, 45], [-46, 47], [-48, 22], [-45, 4], [-48, -20]], { rough: 1.8, scale: 6 });
      t.erode({ amount: 120, strength: 0.32, area: (x, z) => smooth(12, 18, Math.hypot(x - 8, z - 8)) });

      t.river([[-12, -49], [-17, -36], [-12, -28], [-18, -18], [-16.5, -9], [-13, -2], [-17, 5], [-10, 10], [-9, 18], [-14, 26], [-11, 36], [-16, 49]], { w: 3.4, start: 0.75, bank: 1.6, wiggle: 0.35, level: 0.45 });

      // --- paint: dry gold-green campagna
      t.layer('grass', undefined, { colors: ['#4d5226', '#747033', '#9b8a45', '#bfa763'] });
      t.layer('grass', (p) => smooth(-0.1, 0.35, t.blob(p.x, p.z, 7, 4, 3)), { colors: ['#2e3f1e', '#475a28', '#657332', '#88903f'] });
      t.layer('dirt', (p) => smooth(0.18, 0.5, t.blob(p.x, p.z, 6, 4, 11)) * 0.8, { colors: ['#7a5a36', '#9c7b4a', '#b89862', '#d0b37e'] });
      // fields outside the walls
      const outside = (x: number, z: number) => smooth(33, 39, Math.max(Math.abs(x + 1) * 0.95, Math.abs(z - 1) * 1.02) + t.blob(x, z, 6) * 2);
      t.layer('fields', (p) => outside(p.x, p.z) * smooth(0.7, 0.3, p.slope) * smooth(-0.15, 0.2, t.blob(p.x, p.z, 9, 3, 21)) * smooth(9, 12, Math.hypot(p.x + 35, p.z + 35)), { colors: ['#5d6a2a', '#9a8a3a', '#c4a24c', '#8a5f36'] });
      t.layer('forest', (p) => smooth(0.16, 0.4, t.blob(p.x, p.z, 6, 3, 5)) * smooth(1, 0.6, p.slope) * smooth(0.6, 1.4, p.shore), { colors: ['#1e2e16', '#2f4420', '#48592a', '#667234'], plant: 'wood' });
      // the built city: warm, trodden ground
      const centro = (x: number, z: number) => Math.max(
        smooth(1.05, 0.85, Math.hypot((x + 2) / 15, (z + 13) / 15) + t.blob(x, z, 4) * 0.12),
        smooth(1.05, 0.85, Math.hypot((x + 24) / 9, (z - 20) / 11) + t.blob(x, z, 4) * 0.12),
        smooth(1.05, 0.85, Math.hypot((x + 24) / 9, (z + 1) / 6) + t.blob(x, z, 4) * 0.12),
        smooth(1.05, 0.85, Math.hypot((x - 16) / 13, (z + 14) / 9) + t.blob(x, z, 4) * 0.12),
      );
      t.layer('dirt', (p) => centro(p.x, p.z) * smooth(0.2, 0.7, p.shore), { colors: ['#6a4c38', '#86654a', '#a2815e', '#bc9c76'], plant: 'city' });
      // travertine around the monuments
      t.layer('paving', (p) => Math.max(
        smooth(1.06, 0.98, Math.hypot((p.x - 14) / 13.4, (p.z - 9) / 11.4)),
        smooth(5.6, 4.8, Math.max(Math.abs(p.x - 0.5) * 1.1, Math.abs(p.z - 8) * 0.9)),
        smooth(4.6, 3.8, Math.hypot(p.x + 4, p.z + 3)),
      ) * smooth(0.2, 0.7, p.shore), { colors: ['#7c6a50', '#988567', '#b5a182', '#ccbb9c'] });
      t.layer('paving', (p) => smooth(7.6, 6.6, Math.max(Math.abs(p.x + 34.5), Math.abs(p.z + 10) * 1.3)), { colors: ['#86735a', '#a48f72', '#c0ab8c', '#d8c6a6'] });
      t.layer('rock', (p) => smooth(1.1, 1.7, p.slope), { colors: ['#5a4434', '#7a5d45', '#9c7c5c', '#bd9d78'] });
      t.layer('sand', (p) => smooth(0.55, 0.15, p.shore) * smooth(0.7, 0.2, p.slope), { colors: ['#6a5638', '#8a7450', '#a8936a', '#c2ae84'] });
      t.layer('snow', (p) => smooth(5.2, 6.8, p.h) * smooth(-40, -44, p.z) * 0.8);

      const road = { w: 0.55, color: '#c9b08a', alpha: 0.85 };
      t.road([[-4, 1], [-2, 6], [1, 10], [3, 15], [6, 22], [9, 26], [16, 34], [24, 41], [27, 47]], road);
      t.road([[-4, -5], [-3, -16], [1, -27], [-3, -37], [-6, -47]], road);
      t.road([[-9, -9], [-13, -9], [-23, -9], [-30, -10]], road);
      t.road([[0, -6], [10, -10], [24, -12], [38, -8], [47, -7]], road);
      t.road([[2, 6], [-4, 9], [-13, 10], [-22, 14], [-32, 22], [-46, 30]], road);
      t.road([[-35, -30], [-30, -24], [-27, -16], [-28, -11]], road);
      t.road([[25, 14], [32, 17], [46, 20]], road);

      // the Circus Maximus: a long sand oval
      t.layer('dirt', (p) => {
        const a = -0.42;
        const u = (p.x - 1) * Math.cos(a) + (p.z - 23) * Math.sin(a);
        const v = -(p.x - 1) * Math.sin(a) + (p.z - 23) * Math.cos(a);
        const d = Math.hypot(Math.max(0, Math.abs(u) - 6.2), v);
        return smooth(3.4, 2.9, d) * smooth(0.7, 1.1, Math.abs(d)) + 0.25 * smooth(1.1, 0.7, d);
      }, { colors: ['#8a6438', '#ab8350', '#c6a06a', '#ddbb84'] });

      const free = (x: number, z: number, cx: number, cz: number, r: number) => smooth(r, r + 1.5, Math.hypot(x - cx, z - cz));
      t.clear((x, z) => clamp(free(x, z, 14, 9, 13.5) * free(x, z, 1, 8, 7) * free(x, z, -4, -4, 6) * free(x, z, -35, -10, 9) * free(x, z, -23, -10, 6) * free(x, z, 1, 23, 9) * free(x, z, 10, 30, 6) * free(x, z, -35, -35, 6.5) * free(x, z, 3, -1, 4)));
    },
  },
});
