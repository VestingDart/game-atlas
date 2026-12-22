import { defineBake, smooth, clamp } from '../lib/index.ts';

/** Neuengland um 1775: tiefer Winter im Norden, roter Herbst im Süden, der Atlantik im Osten. */
export default defineBake({
  main: {
    seed: 1775,
    sculpt(t) {
      t.set((x, z) => 1.15 + 0.5 * t.blob(x, z, 17));
      t.hills({ h: 1.3, scale: 9 });
      // the northern mountains close the picture
      t.range([[-46, -38], [-34, -43], [-20, -38], [-8, -43], [6, -37], [18, -42], [28, -39]], { h: 11, w: 12, sharp: 1.5 });
      t.range([[-46, -36], [-43, -22], [-45, -8], [-40, 2]], { h: 7.5, w: 9 });
      t.peak(-30, -33, { h: 7, r: 10, sharp: 1.5 });
      t.peak(14, -34, { h: 6, r: 9, sharp: 1.5 });
      t.range([[-36, 10], [-30, 6], [-27, -2]], { h: 3.6, w: 6 });
      t.hills({ h: 2.6, scale: 7, ridged: true, area: (x, z) => smooth(-14, -24, x) * smooth(14, -2, z) });
      // the great cliff of the frontier
      t.plateau([[-27, -22], [-18, -20], [-9, -19], [-2, -19.6], [1.5, -20.8], [5, -19.4], [11, -22], [13, -30], [0, -34], [-16, -33], [-28, -29]], { h: 10.6, edge: 0.55, rough: 1.1 });

      t.hills({ h: 2.2, scale: 6, area: (x, z) => smooth(-23, -28, z) * smooth(-33, -28, z) });

      t.island([[-62, -62], [45, -62], [44, -40], [42, -33], [42, -26], [38, -22], [32.5, -20], [32, -16.5], [38, -14], [37, -11], [30, -9.2], [24, -8], [31, -6.6], [38, -7.4], [42, -3], [41, 3], [36, 6], [33.5, 9], [37, 14], [35, 22], [28, 27], [25, 35], [14, 37], [4, 34], [-6, 37], [-13, 41], [-22, 37], [-30, 39], [-38, 37], [-62, 44]], { rough: 2.6, shore: 2.2, base: 0.4, scale: 7 });
      t.cut([[-47, -47], [47, -46], [47, 46], [-47, 45]], { rough: 1.4, scale: 7 });

      // building grounds
      t.flatten(-8, -6, 9.4, { h: 1.7, edge: 3 });
      t.flatten(31, -1, 6.2, { h: 1.0, edge: 2 });
      t.flatten(29, -13.5, 2.2, { h: 3.0, edge: 2.8 });
      t.flatten(-27, 24, 6.4, { h: 0.9, edge: 2.2 });
      t.flatten(19, -10, 4.4, { h: 1.4, edge: 2 });
      t.flatten(14, 21, 4.6, { h: 2.4, edge: 3 });
      t.flatten(-37, 29, 4.2, { h: 1.6, edge: 2 });
      t.plateau([[29, -30], [34, -31.5], [39.5, -29], [39.5, -24], [34.5, -22.5], [29.5, -24]], { h: 6, edge: 0.7, rough: 0.9 });
      t.flatten(34.5, -27, 3.4, { h: 6.1, edge: 1 });

      t.erode({ amount: 210, strength: 0.42, area: (x, z) => 1 - 0.85 * smooth(11, 7, Math.hypot(x + 8, z + 6)) });
      t.flatten(-8, -6, 8.6, { h: 1.7, edge: 1.5 });

      // water: from the high stream over the cliff, then down to the sea past New York
      t.river([[-10, -41], [-5, -35], [-4, -29], [0.5, -25], [1.5, -20.8]], { w: 2, start: 0.45, wiggle: 0.3 });
      t.lake([[-2.6, -18.6], [2, -19.2], [6, -18], [5, -14.4], [1, -13.6], [-2, -15.6]], { rough: 0.5, level: 0.95 });
      t.river([[3.6, -15], [6.8, -12.4], [9, -8], [10.4, -2], [9, 4], [3, 9], [-2, 14], [-9, 17], [-15, 21], [-18.5, 28], [-17.5, 34], [-18, 42]], { w: 2.2, start: 0.5 });
      t.river([[-44, 2], [-34, 0], [-26, 8], [-17, 13], [-9, 17]], { w: 1.0, start: 0.4 });
      t.lake([[22, 24], [27, 22], [29, 25], [26, 28], [22, 27]], { rough: 0.9 });
      t.slump(3.2, 2);

      // --- paint
      const winter = (x: number, z: number) => clamp(Math.max(smooth(8, -1, z + t.blob(x, z, 11) * 6 + t.blob(x, z, 3.5, 3, 5) * 2), smooth(8, 4, Math.hypot(x + 37, z - 29) + t.blob(x, z, 4) * 3)));
      t.layer('grass', undefined, { colors: ['#5c3418', '#94511f', '#bd7a2e', '#d3a14c'] });
      t.layer('grass', (p) => smooth(-0.15, 0.3, t.blob(p.x, p.z, 8, 4, 2)) * 0.9, { colors: ['#4c2414', '#86301a', '#ab4520', '#c8662c'] });
      t.layer('grass', (p) => smooth(0.05, 0.45, t.blob(p.x, p.z, 7, 4, 8)) * 0.7, { colors: ['#3c3a1c', '#63591f', '#877529', '#a9933a'] });
      t.layer('forest', (p) => smooth(-0.12, 0.2, t.blob(p.x, p.z, 7.5, 4, 4)) * smooth(1.1, 0.7, p.slope) * smooth(0.3, 1.1, p.shore) * (1 - winter(p.x, p.z)), { colors: ['#3d160f', '#6e2416', '#9a3a1c', '#bf5a24'], plant: 'red' });
      t.layer('forest', (p) => smooth(0.02, 0.3, t.blob(p.x, p.z, 6, 4, 12)) * smooth(1.1, 0.7, p.slope) * smooth(0.3, 1.1, p.shore) * (1 - winter(p.x, p.z)), { colors: ['#4a3010', '#7e5016', '#ab751f', '#cf9e38'], plant: 'gold' });
      t.layer('snow', (p) => winter(p.x, p.z) * smooth(1.9, 1.2, p.slope));
      t.layer('forest', (p) => winter(p.x, p.z) * smooth(12.5, 10.5, p.h) * smooth(1.0, 0.65, p.slope) * smooth(0.35, 1.2, p.shore) * smooth(-0.18, 0.18, t.blob(p.x, p.z, 7, 3, 6)), { colors: ['#27404a', '#4a6670', '#8aa0ab', '#cbd8de'], plant: 'snow' });
      t.layer('forest', (p) => winter(p.x, p.z) * smooth(12, 10, p.h) * smooth(1.0, 0.65, p.slope) * smooth(0.35, 1.2, p.shore) * smooth(0.1, 0.4, t.blob(p.x, p.z, 5, 3, 15)), { colors: ['#152a2a', '#23423c', '#3d5c54', '#7e969a'], plant: 'dark' });
      t.layer('rock', (p) => smooth(1.05, 1.6, p.slope), { colors: ['#27303c', '#414a58', '#636b78', '#959ba4'] });
      t.layer('snow', (p) => smooth(6, 8.2, p.h + t.blob(p.x, p.z, 5) * 1.5 + p.curve * 0.8) * smooth(2.0, 1.25, p.slope) * smooth(12, 0, p.z));
      t.layer('sand', (p) => smooth(0.55, 0.15, p.shore) * smooth(0.7, 0.2, p.slope) * smooth(0.8, 0.2, p.h), { colors: ['#4f4a44', '#6f675c', '#928877', '#b4a992'] });
      // trodden ground
      t.layer('dirt', (p) => smooth(8.2, 6.4, Math.hypot(p.x + 8, p.z + 6) + t.blob(p.x, p.z, 3) * 2) * 0.75, { colors: ['#554638', '#776451', '#a8998a', '#d5d6da'] });
      t.layer('paving', (p) => smooth(6.6, 5.4, Math.hypot(p.x - 31, p.z + 1)) * smooth(0.1, 0.5, p.shore), { colors: ['#4c342c', '#6e4a3a', '#8d6650', '#a8846a'] });
      t.layer('paving', (p) => smooth(6.6, 5, Math.hypot(p.x + 27, p.z - 24)) * smooth(0.1, 0.5, p.shore), { colors: ['#3c3430', '#584b42', '#76665a', '#968574'] });
      t.layer('ash', (p) => smooth(4.4, 2.4, Math.hypot(p.x + 31, p.z - 22) + t.blob(p.x, p.z, 3) * 2), { colors: ['#171413', '#2a2523', '#3e3734', '#5a514c'] });

      const road = { w: 0.42, color: '#8a6f55', alpha: 0.8 };
      t.road([[-7, 3], [-5, 9], [2, 14], [13, 17]], road);
      t.road([[0, -6], [6, -8], [11, -8.6], [19, -9], [25, -5], [29, -1]], road);
      t.road([[14, 23], [20, 15], [24, 8], [29, 3]], road);
      t.road([[14, 19], [-4, 22], [-14, 27], [-22, 25]], road);
      t.road([[-30, 24], [-37, 28]], road);
      t.road([[21, -11], [24, -19], [30, -25], [34, -27]], road);

      const free = (x: number, z: number, cx: number, cz: number, r: number) => smooth(r, r + 1.4, Math.hypot(x - cx, z - cz));
      t.clear((x, z) => clamp(free(x, z, -8, -6, 9.6) * free(x, z, -8, 4, 4) * free(x, z, 0.5, -6, 3.6) * free(x, z, 31, -1, 7) * free(x, z, 29, -13.5, 3.4) * free(x, z, -27, 24, 7.4) * free(x, z, 19, -10, 5) * free(x, z, 11, -7, 2) * free(x, z, 14, 21, 5.6) * free(x, z, -37, 29, 5) * free(x, z, 34.5, -27, 4.4) * free(x, z, 1.5, -16, 5.4)));
    },
  },
});
