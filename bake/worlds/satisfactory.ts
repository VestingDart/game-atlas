import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * Kupferholm: eine eigene Fabrikinsel für den Satisfactory-Platz im Atlas, keine Nachbildung der Spielkarte.
 * Hufeisenförmig um eine Bucht im Osten, Werksebene im Südwesten, Basaltstufen im Nordwesten,
 * violetter Wald im Norden, Salzterrassen im Nordosten, ein Glutkessel im Südosten.
 */
export default defineBake({
  main: {
    seed: 927,
    sculpt(t) {
      t.set((x, z) => 2.1 + 0.3 * t.blob(x, z, 18));
      t.hills({ h: 0.45, scale: 9 });
      // basalt steps in the north-west
      t.plateau([[-42, -34], [-24, -36], [-17, -26], [-23, -17], [-36, -15], [-44, -22]], { h: 4.6, edge: 0.6, rough: 2.6 });
      t.plateau([[-39, -31], [-28, -32], [-25, -25], [-31, -20], [-39, -23]], { h: 6.8, edge: 0.5, rough: 2 });
      t.plateau([[-37, -29], [-31, -29], [-30, -25], [-36, -24]], { h: 9, edge: 0.5, rough: 1.4 });
      // hills of the violet wood
      t.hills({ h: 3.2, scale: 7, area: (x, z) => smooth(-14, -22, z) * smooth(-20, -10, x) * smooth(22, 12, x) });
      t.range([[-44, -6], [-40, 4], [-42, 16]], { h: 4.6, w: 6 });
      t.range([[-14, -12], [-2, -15], [10, -12], [20, -14]], { h: 3.6, w: 5 });
      // Glutkessel
      t.volcano(31, 32, { h: 7.5, r: 10, crater: 2.4 });

      t.island(
        [[-44, -37], [-28, -44], [-12, -39], [6, -43], [20, -36], [34, -45], [46, -32], [43, -16], [47, -8], [36, -4], [22, -6], [11, 0], [8, 9], [13, 17], [24, 17], [34, 13], [46, 19], [44, 32], [47, 42], [33, 45], [20, 38], [6, 45], [-10, 40], [-24, 46], [-40, 39], [-44, 26], [-48, 12], [-42, -2], [-47, -18]],
        { rough: 2.6, shore: 0.9, base: 0.5, scale: 7, depth: 4.5 },
      );
      // skerries in the bay and off the northern coast
      t.pillars({ area: (x, z) => smooth(9, 3.5, Math.hypot(x - 33, z - 5)), spacing: 4.4, r: [0.7, 1.4], h: [5, 8.5], chance: 0.5, seed: 8 });

      // works plain
      t.level([[-36, 9], [-20, 3], [-2, 6], [4, 17], [2, 32], [-12, 36], [-30, 33], [-37, 22]], 2.3, 1.6);
      t.flatten(31, -28, 7, { h: 2.0, edge: 2 });
      t.flatten(-33, -5, 4, { edge: 1.5 });

      t.erode({ amount: 130, strength: 0.3, area: (x, z) => 1 - 0.95 * smooth(24, 18, Math.hypot(x + 17, z - 20)) });
      t.lake([[-10, -8], [-2, -9], [2, -4], [-5, -1], [-11, -3]], { rough: 1.4 });
      t.river([[-1, -4], [4, -1], [10, 4], [16, 6]], { w: 1.1, start: 0.7 });
      t.river([[-30, -22], [-24, -12], [-17, -8], [-10, -5]], { w: 0.7, start: 0.4 });
      t.slump(3, 2);

      // --- paint
      const b = (x: number, z: number, s = 9) => t.blob(x, z, s) * 3.5;
      const basalt = (x: number, z: number) => smooth(-15, -21, x + b(x, z)) * smooth(-10, -16, z + b(x, z, 7));
      const wood = (x: number, z: number) => smooth(-11, -18, z + b(x, z, 11)) * smooth(-21, -13, x + b(x, z)) * smooth(22, 16, x + b(x, z));
      const salt = (x: number, z: number) => smooth(17, 24, x + b(x, z, 8)) * smooth(-9, -16, z + b(x, z, 6));
      const ember = (x: number, z: number) => smooth(15, 10, Math.hypot(x - 31, z - 32) + b(x, z, 5));
      const lagoon = (x: number, z: number) => smooth(11, 7, Math.hypot(x - 10, z - 34) + b(x, z, 6));

      t.layer('grass', undefined, { colors: ['#33503f', '#4e6e4c', '#74895a', '#a3a86c'] });
      t.layer('dirt', (p) => smooth(-6, -16, p.x + b(p.x, p.z)) * smooth(10, 2, p.z + b(p.x, p.z, 7)) * smooth(-20, -12, p.z), { colors: ['#5e3626', '#8a4f31', '#ac6c42', '#c9905f'] });
      t.layer('grass', (p) => wood(p.x, p.z), { colors: ['#3b3352', '#54466b', '#6f5c82', '#8f7a98'] });
      t.layer('forest', (p) => wood(p.x, p.z) * smooth(1.3, 0.8, p.slope) * smooth(0.4, 1.2, p.shore) * smooth(-0.3, 0.15, t.blob(p.x, p.z, 7, 3, 3)), { colors: ['#22193a', '#3a2a5c', '#5a4080', '#8462a4'], plant: 'violet' });
      t.layer('rock', (p) => basalt(p.x, p.z), { colors: ['#232830', '#363d48', '#4f5763', '#6e7681'] });
      t.layer('sand', (p) => salt(p.x, p.z), { colors: ['#b9928a', '#d5b7ab', '#e8d5c8', '#f4ebdf'] });
      t.layer('ash', (p) => ember(p.x, p.z), { colors: ['#1f1b1c', '#332c2b', '#4b403c', '#66574f'] });
      t.layer('lava', (p) => smooth(2.8, 1.8, Math.hypot(p.x - 31, p.z - 32)), { glow: 0.9 });
      t.layer('forest', (p) => lagoon(p.x, p.z) * smooth(1.0, 0.6, p.slope) * smooth(0.4, 1.2, p.shore), { colors: ['#0f2a2a', '#17433e', '#27605a', '#3f8576'], plant: 'teal' });
      t.layer('forest', (p) => smooth(26, 34, p.z) * smooth(-28, -34, p.x) * smooth(0.6, 1.4, p.shore) * smooth(0.0, 0.3, t.blob(p.x, p.z, 5, 3, 11)), { colors: ['#1c3326', '#2e5036', '#47703f', '#6b8c4c'], plant: 'grove' });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope), { colors: ['#2b2a2e', '#484549', '#6c6766', '#928a83'] });
      t.layer('sand', (p) => smooth(0.5, 0.12, p.shore) * smooth(0.6, 0.2, p.slope) * smooth(0.7, 0.2, p.h), { colors: ['#6f7268', '#8b8d80', '#a9a999', '#c5c3b0'] });

      const yard = (x: number, z: number) => smooth(20, 16, Math.hypot((x + 17) * 0.9, (z - 19.5) * 1.2) + b(x, z, 6) * 0.7);
      t.layer('dirt', (p) => yard(p.x, p.z) * 0.85, { colors: ['#46423b', '#625c50', '#7e7665', '#98907b'] });
      const lane = { w: 0.5, color: '#8f8570', alpha: 0.85, wiggle: 0.15 };
      t.road([[-17, 22], [-28, 8], [-33, -5]], lane);
      t.road([[-17, 24], [-2, 27], [8, 26], [16, 30], [23, 31]], lane);
      t.road([[-20, 9], [-18, -6], [-6, -12], [8, -20], [22, -24], [31, -28]], lane);
      t.clear((x, z) => clamp(1 - yard(x, z) * 1.3) * smooth(5.5, 7.5, Math.hypot(x - 31, z + 28)) * smooth(3, 4.5, Math.hypot(x + 33, z + 5)));
    },
  },
});
