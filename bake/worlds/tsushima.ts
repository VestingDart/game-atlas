import { defineBake, smooth } from '../lib/index.ts';
import { Sculpt } from '../lib/sculpt.ts';

/**
 * Real relief of Tsushima, turned a little so that the long island fills the sheet. Autumn in the south, green and
 * wet in the middle, snow in the north. Iki is moved closer and drawn larger than life.
 */
const IKI = { x: 27, z: 26, s: 0.27 };
const GEO = { lat: 34.392, lon: 129.335, km: 63, rotate: 17 };

export default defineBake({
  main: {
    seed: 41,
    geo: GEO,
    async sculpt(t) {
      await t.dem(GEO, { relief: 7.4, curve: 0.82, soft: 0.8, sea: 6, base: 0.35 });
      // how far north a point lies: 0 at the southern cape, 1 at the northern one
      const s = t.at(34.09, 129.2);
      const n = t.at(34.7, 129.47);
      const len = (n[0] - s[0]) ** 2 + (n[1] - s[1]) ** 2;
      const north = (x: number, z: number) => ((x - s[0]) * (n[0] - s[0]) + (z - s[1]) * (n[1] - s[1])) / len + t.blob(x, z, 9, 3, 6) * 0.1;
      const spot = (x: number, z: number, r: number, o: { h?: number; edge?: number } = {}) => t.flatten(x, z, r, { edge: 1.8, ...o });
      spot(0.6, -7.2, 3.4, { h: 3.3, edge: 3.2 }); // Shimura on its hill
      spot(-13.2, 13.4, 2.4, { h: 2.1, edge: 1.2 }); // Kaneda above the bay
      spot(-18.4, 23.9, 2.6); // golden temple
      spot(-31.2, 21.6, 2.6, { h: 0.32, edge: 3 }); // Komoda beach
      spot(-16.4, 30.4, 1.9, { h: 1.1, edge: 2.4 }); // Komatsu
      spot(-4.6, -2.8, 1.8); // Omi
      spot(13.3, -26.1, 2.3); // Jogaku
      spot(33.6, -37, 2.2, { h: 0.55, edge: 3 }); // Izumi

      // Iki, sculpted on a sheet of its own and set down in the south-east
      const iki = new Sculpt(300, 12);
      await iki.dem({ lat: 33.79, lon: 129.713, km: 21 }, { relief: 6, curve: 0.8, soft: 1.2, sea: 5, base: 0.6 });
      iki.erode({ amount: 60, strength: 0.25 });
      t.each((x, z, i) => {
        const u = ((x - IKI.x) / IKI.s / iki.cell) + (iki.n - 1) / 2;
        const v = ((z - IKI.z) / IKI.s / iki.cell) + (iki.n - 1) / 2;
        const c = Math.floor(u);
        const r = Math.floor(v);
        if (c < 0 || r < 0 || c >= iki.n - 1 || r >= iki.n - 1) return;
        const f = u - c;
        const g = v - r;
        const at = (a: number, b: number) => iki.H[b * iki.n + a]!;
        const h = (at(c, r) * (1 - f) + at(c + 1, r) * f) * (1 - g) + (at(c, r + 1) * (1 - f) + at(c + 1, r + 1) * f) * g;
        const rim = smooth(0.5, 0.36, Math.max(Math.abs(u / iki.n - 0.5), Math.abs(v / iki.n - 0.5)));
        t.H[i] = Math.max(t.H[i]!, h > 0 ? h * 0.42 * rim - (1 - rim) * 4 : h * 0.8 - (1 - rim) * 4);
      });
      t.erode({ amount: 120, strength: 0.32 });
      const [ox, oz] = [-1.9, -0.6];
      t.lake([[ox - 1.2, oz - 0.6], [ox + 0.4, oz - 1.1], [ox + 1.5, oz + 0.1], [ox + 0.2, oz + 1.2], [ox - 1.1, oz + 0.7]], { rough: 0.5, shore: 0.9 });

      const south = (x: number, z: number) => smooth(0.42, 0.32, north(x, z));
      const snow = (x: number, z: number) => smooth(0.62, 0.72, north(x, z));
      const near = (cx: number, cz: number, r: number) => (x: number, z: number) => smooth(r, r * 0.55, Math.hypot(x - cx, z - cz) + t.blob(x, z, 3, 3, 12) * 1.6);
      const ginkgo = near(-18.4, 23.9, 5.4);
      const pampas = near(-24.5, 26, 4.8);
      const pampas2 = near(-2.5, 7, 5);
      const lily = near(5.6, -9.2, 3.6);
      const iki1 = near(IKI.x, IKI.z, 17);

      t.layer('grass', undefined, { colors: ['#4d5a24', '#7d8333', '#b3a349', '#d6bd62'] });
      t.layer('grass', (p) => smooth(0.36, 0.46, north(p.x, p.z)), { colors: ['#334a26', '#506b32', '#7a8b42', '#a8ab5e'] });
      t.layer('forest', (p) => (1 - snow(p.x, p.z)) * (t.blob(p.x, p.z, 9) * 0.6 + 0.62) * smooth(1.6, 0.9, p.slope) * smooth(0.2, 0.9, p.shore), { colors: ['#1d2a14', '#38481d', '#5b6626', '#8a8431'], plant: 'broad' });
      t.layer('forest', (p) => south(p.x, p.z) * smooth(-0.05, 0.2, t.blob(p.x, p.z, 10, 3, 2)) * smooth(1.4, 0.8, p.slope) * smooth(0.3, 1.0, p.shore), { colors: ['#6d3a10', '#b06a16', '#e0a024', '#f3cd55'], plant: 'golden' });
      t.layer('forest', (p) => (1 - snow(p.x, p.z)) * smooth(0.12, 0.3, t.blob(p.x, p.z, 8, 3, 5)) * smooth(1.4, 0.8, p.slope) * smooth(0.3, 1.0, p.shore), { colors: ['#4a120c', '#8a2115', '#bf3a20', '#db6b3a'], plant: 'maple' });
      t.layer('forest', (p) => ginkgo(p.x, p.z) * smooth(0.2, 0.8, p.shore), { colors: ['#8a5a12', '#c98f1c', '#efc132', '#f9e07a'], plant: 'golden' });
      t.layer('grass', (p) => Math.max(pampas(p.x, p.z), pampas2(p.x, p.z)) * smooth(1.2, 0.7, p.slope) * smooth(0.2, 0.7, p.shore), { colors: ['#a08a5a', '#cbb88a', '#e6dab4', '#f8f2dc'], plant: 'pampas' });
      t.layer('grass', (p) => lily(p.x, p.z) * smooth(1.2, 0.7, p.slope) * smooth(0.2, 0.7, p.shore), { colors: ['#5a1410', '#9c2016', '#d13a24', '#f0785a'], plant: 'lily' });
      t.layer('rock', (p) => smooth(1.15, 1.75, p.slope), { colors: ['#34312e', '#5b564f', '#8b8374', '#b1a792'] });
      t.layer('snow', (p) => snow(p.x, p.z) * smooth(1.9, 1.1, p.slope) * smooth(0.1, 0.5, p.shore), { colors: ['#93a3b4', '#bccad4', '#dfe6e8', '#f8f7f2'], plant: 'snow' });
      t.layer('sand', (p) => smooth(0.75, 0.2, p.shore) * smooth(0.7, 0.3, p.slope) * smooth(0.55, 0.2, p.h), { colors: ['#9b865e', '#c7b083', '#e2d1a8', '#efe5c6'] });

      t.layer('grass', (p) => iki1(p.x, p.z) * smooth(0.1, 0.34, t.blob(p.x, p.z, 4.5, 3, 9)) * smooth(1.2, 0.7, p.slope) * smooth(0.2, 0.6, p.shore), { colors: ['#5c4478', '#84609f', '#ac86c0', '#d2b4d8'], plant: 'heather' });

      // the road from the southern harbour to the north
      const road = { w: 0.32, color: '#c3a877', alpha: 0.7, wiggle: 0.35 };
      t.road([[-16.4, 30.4], [-18.4, 23.9], [-22, 20.6], [-28.5, 21.5]], road);
      t.road([[-18.4, 23.9], [-16, 18], [-13.2, 13.4]], road);
      t.road([[-4.6, -2.8], [-2.4, -5], [0.6, -7.2], [4, -14], [8, -20], [13.3, -26.1], [20, -30], [27, -36], [33.6, -37]], road);
      const free = [[0.6, -7.2, 3.3], [-13.2, 13.4, 2.4], [-18.4, 23.9, 2.1], [-31.2, 21.6, 2.6], [-16.4, 30.4, 1.9], [-4.6, -2.8, 1.8], [13.3, -26.1, 1.9], [33.6, -37, 2.2]] as const;
      t.clear((x, z) => {
        let c = 1;
        for (const [cx, cz, r] of free) c = Math.min(c, smooth(r, r + 0.5, Math.hypot(x - cx, z - cz)));
        return c;
      });
    },
  },
});
