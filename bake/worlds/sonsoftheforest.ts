import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * The island: freely modelled, after the coasts of Vancouver Island and the Aleutians. A steep
 * snow massif in the middle, dense wet conifer forest, a big lake in the east, one unnaturally
 * neat golf course in the north-east, rock coasts and grey beaches.
 */
export default defineBake({
  main: {
    seed: 1326,
    async sculpt(t) {
      t.set((x, z) => 1.0 + 0.9 * t.blob(x, z, 13, 5));
      t.hills({ h: 2.2, scale: 9, ridged: true, area: (x, z) => smooth(16, 6, Math.hypot(x - 20, z - 6) - 8) * -1 + 1 });

      // the massif: one tall horn, shoulders and sharp ridges running out
      t.peak(-3, -4, { h: 14.5, r: 17, sharp: 1.65, rough: 0.5, spurs: 2.1 });
      t.peak(-3.5, -5, { h: 5.5, r: 6, sharp: 1.3, rough: 0.4 });
      t.range([[-4, -5], [-12, 4], [-13, 13], [-18, 18]], { h: 7, w: 7, sharp: 1.5 });
      t.range([[-4, -5], [-13, -10], [-22, -12], [-33, -16]], { h: 6.2, w: 6.5, sharp: 1.4 });
      t.range([[-3, -5], [3, -15], [4, -26], [-3, -35]], { h: 6, w: 7, sharp: 1.4 });
      t.range([[-2, -3], [8, -6], [15, -13]], { h: 4.2, w: 6, sharp: 1.5 });
      t.peak(-30, -4, { h: 4.5, r: 8, sharp: 1.4 });
      t.peak(31, 24, { h: 4, r: 8, sharp: 1.3 });
      t.peak(12, -34, { h: 3, r: 6 });

      t.island(
        [[-10, -43], [3, -39], [12, -45], [24, -40], [34, -38], [39, -28], [36, -18], [45, -10], [43, 0], [47, 10], [40, 19], [42, 30], [30, 33], [24, 42],
          [12, 38], [3, 44], [-10, 39], [-19, 43], [-31, 36], [-33, 26], [-43, 18], [-39, 8], [-46, -2], [-40, -11], [-43, -23], [-32, -27], [-28, -37], [-18, -36]],
        { rough: 3.4, scale: 6, shore: 4.5, base: 0.45, depth: 6 },
      );
      t.erode({ amount: 230, strength: 0.45 });

      // lake, rivers and building ground
      t.level([[11, 2], [19, -3], [27, -1], [31, 7], [27, 14], [19, 13], [13, 10]], 1.0, 4);
      t.lake([[13, 3], [17, -0.5], [20, 1], [24, -2.5], [28, 1], [27, 5], [31, 8], [26, 12.5], [22, 9.5], [19, 11.5], [14.5, 9.5]], { level: 0.9, rough: 1.4 });
      t.river([[20, 11], [22, 18], [21, 26], [16, 33], [16, 41]], { w: 1.2, start: 0.7 });
      t.river([[-8, -10], [-15, -16], [-22, -18], [-31, -21], [-43, -18]], { w: 1.5, start: 0.3 });
      t.river([[-9, 6], [-20, 9], [-27, 14], [-35, 14], [-44, 15]], { w: 1.3, start: 0.3 });
      t.river([[7, -14], [11, -23], [8, -32], [12, -43]], { w: 1.0, start: 0.3 });

      t.flatten(26, -26, 6.5, { h: 1.5, edge: 3 });
      t.flatten(14.5, 15, 3.8, { h: 1.25, edge: 2 });
      t.flatten(-10, 21, 3.6, { edge: 2.5 });
      t.flatten(7, 28, 4, { edge: 2.5 });
      t.flatten(-12, 12, 1.8, { edge: 1.5 });
      for (const [x, z] of [[-28, -22], [-24, 24], [-20, -30], [26, 4], [40, -6], [-34, -6]] as const) t.flatten(x, z, 1.8, { edge: 1.6 });

      // ---- paint
      const golf = (x: number, z: number) => smooth(-0.4, 0.4, 6.4 - Math.hypot((x - 26) * 0.9, z + 26) + 2.2 * t.blob(x, z, 3.5, 3, 51));
      const frill = (x: number, z: number) => 1.1 * t.blob(x, z, 4, 4, 3) + 0.6 * t.blob(x, z, 1.4, 3, 9);

      // wet ground: moss, dead grass, dark earth
      t.layer('grass', undefined, { colors: ['#2c3a22', '#45552c', '#68703a', '#8c8850'] });
      t.layer('dirt', (p) => smooth(0.15, 0.45, t.blob(p.x, p.z, 3.5, 4, 12)), { colors: ['#342c22', '#4c3f2e', '#675740', '#7e6e52'], alpha: 0.6 });
      t.layer('forest', (p) => smooth(-0.42, 0.02, t.blob(p.x, p.z, 5.5, 4, 7)) * smooth(2.1, 1.4, p.slope) * smooth(6, 4.4, p.h + frill(p.x, p.z)) * smooth(0.25, 0.9, p.shore) * (1 - golf(p.x, p.z)), { colors: ['#0c1d16', '#16301f', '#23422a', '#3a5a36'], plant: 'wald' });
      t.layer('forest', (p) => smooth(0.2, 0.38, t.blob(p.x, p.z, 3.4, 3, 21)) * smooth(1.6, 1, p.slope) * smooth(3.4, 2.4, p.h) * (1 - golf(p.x, p.z)), { colors: ['#4a4418', '#6e6422', '#968634', '#b4a04a'], plant: 'laub' });
      // cold grey rock, snow above
      t.layer('rock', (p) => Math.max(smooth(1.15, 1.75, p.slope), smooth(4.8, 6.4, p.h + frill(p.x, p.z))), { colors: ['#20252b', '#353b43', '#545a61', '#7d8185'] });
      t.layer('snow', (p) => smooth(5.8, 8, p.h + 2.2 * t.blob(p.x, p.z, 2.6, 3, 33) + 2.2 * clamp(-p.curve) + 0.4 * frill(p.x, p.z)) * smooth(3.4, 1.7, p.slope - smooth(8, 12, p.h) * 0.9), { edge: 0.2 });
      // shores: dark rock and grey shingle
      t.layer('rock', (p) => smooth(1.0, 0.3, p.shore) * smooth(0.7, 1.3, p.slope), { colors: ['#1a1d20', '#2b2f31', '#454846', '#65675f'] });
      t.layer('sand', (p) => smooth(1.0, 0.3, p.shore) * smooth(1.0, 0.45, p.slope) * smooth(1.7, 0.9, p.h) * (1 - golf(p.x, p.z)), { colors: ['#5e5a50', '#7e786a', '#9c9584', '#b6ae9a'] });

      // the golf course: mown stripes, pale sand traps, a cart path
      t.layer('flat', (p) => golf(p.x, p.z) * (p.wet > 0.4 ? 0 : 1), { colors: ['#6e9c36', '#6e9c36'], edge: 0 });
      t.tint(({ x, z, h }, c) => {
        const g = golf(x, z);
        if (g < 0.05 || h < 0.3) return c;
        const stripe = Math.floor((x * 0.8 + z * 0.6) / 0.8) & 1 ? 1.1 : 0.92;
        return [c[0] * (1 + (stripe - 1) * g), c[1] * (1 + (stripe - 1) * g), c[2] * (1 + (stripe - 1) * g)];
      });
      for (const [gx, gz, r] of [[23, -28, 0.9], [28.5, -23.5, 1.1], [27, -30, 0.7], [21.8, -23.5, 0.6]] as const)
        t.layer('sand', (p) => smooth(r, r * 0.7, Math.hypot(p.x - gx, (p.z - gz) * 1.5) + 0.3 * t.blob(p.x, p.z, 0.8, 2, 4)), { colors: ['#cfc29a', '#ded2aa', '#e8ddb8'] });
      for (const [gx, gz, r] of [[25, -28.5, 1.3], [29.5, -27, 1.0], [23.5, -23.5, 1.2]] as const)
        t.layer('flat', (p) => smooth(r, r * 0.85, Math.hypot(p.x - gx, p.z - gz)), { colors: ['#8cba48', '#8cba48'], edge: 0 });
      t.road([[22, -21], [24, -25], [27, -25.5], [30, -29], [32, -25], [29, -21], [22, -21]], { w: 0.35, color: '#b8ae98', alpha: 0.95, wiggle: 0.2 });

      // scorched furrow where the helicopter came down
      t.layer('ash', (p) => smooth(1.2, 0.5, Math.hypot((p.x + 11.5) / 3.4, (p.z - 21) / 1.7) + 0.35 * t.blob(p.x, p.z, 1.1, 3, 61)), { colors: ['#171412', '#2a231c', '#43372a'], edge: 0.2 });
      t.layer('dirt', (p) => smooth(1.0, 0.6, Math.hypot((p.x + 15.5) / 3, (p.z - 20) / 0.8) + 0.25 * t.blob(p.x, p.z, 0.9, 3, 63)), { colors: ['#2e2318', '#4a3826', '#685038'], alpha: 0.85 });

      // trails
      t.road([[14, 15], [6, 19], [-2, 21], [-10, 21], [-18, 25], [-24, 24]], { w: 0.35, color: '#6e5c44' });
      t.road([[14, 15], [11, 7], [10, -4], [16, -14], [22, -21]], { w: 0.35, color: '#6e5c44' });
      t.road([[-10, 21], [-11, 16], [-12, 12]], { w: 0.3, color: '#8a8478' });
      t.road([[6, 19], [7, 26], [9, 34]], { w: 0.3, color: '#5e4c38' });

      // lakes and rivers keep a water tone underneath, the overview map has no water shader
      t.layer('flat', (p) => smooth(0.3, 0.6, p.wet), { colors: ['#27505a', '#27505a'], edge: 0 });

      t.clear((x, z) => {
        let k = 1;
        for (const [a, b, r] of [[14.5, 15, 6.4], [14.5, 19.5, 4.6], [-10, 21, 6], [-9, 25, 4], [7, 28, 4], [-12, 12, 2], [-28, -22, 2.4], [-24, 24, 2.4], [-20, -30, 2.2], [26, 4, 2], [40, -6, 2.6], [-34, -6, 2.2], [6, 16, 1.6]] as const) k *= smooth(r * 0.7, r * 1.1, Math.hypot(x - a, z - b));
        return k;
      });
    },
  },
});
