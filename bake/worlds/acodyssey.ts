import { defineBake, smooth, clamp, type Sculpt } from '../lib/index.ts';

/** Places that get a level building ground (map units, from the geo reference). */
const SITES: [number, number, number, number?][] = [
  [-38.0, -11.6, 1.7], // Kephallonia: Zeus
  [3.7, -7.1, 3.6, 1.0], // Athens
  [-13.6, 8.0, 2.2], // Sparta
  [-24.3, -1.5, 2.0], // Olympia
  [-7.3, -4.7, 1.6], // Korinth
  [25.4, 2.0, 1.1, 0.7], // Mykonos
  [38.1, -27.2, 2.0], // Lesbos
  [20.5, 40.0, 2.0], // Messara / Knossos
];

/** Small islands would be crumbs at this scale: they are raised and widened, as on an illustrated map. */
function islet(t: Sculpt, x0: number, z0: number, rx: number, rz: number, h: number): void {
  t.each((x, z, i) => {
    const d = Math.hypot((x - x0) / rx, (z - z0) / rz) + t.noise.fbm(x / 1.9 + 5, z / 1.9, 5) * 0.95;
    if (d > 1) return;
    const up = 0.12 + h * smooth(1, 0.15, d) * (0.7 + 0.5 * t.noise.ridge(x / 2.2, z / 2.2, 4));
    t.H[i] = Math.max(t.H[i]!, up);
  }, [x0 - rx * 2, z0 - rz * 2, x0 + rx * 2, z0 + rz * 2]);
}

export default defineBake({
  main: {
    seed: 431,
    geo: { lat: 37.55, lon: 23.45, km: 660 },
    async sculpt(t) {
      await t.dem(t.geo!, { relief: 6.2, curve: 0.82, soft: 0.8, sea: 6, base: 0.32, max: 2400 });
      islet(t, -38.1, -11.8, 3.6, 4.4, 0.9); // Kephallonia
      islet(t, 25.3, 2.0, 2.2, 1.9, 1.1); // Mykonos
      islet(t, 22.6, 4.6, 1.0, 0.8, 0.7); // Delos and neighbours
      islet(t, 24.0, 10.5, 1.4, 1.7, 1.0); // Paros
      // Thera: a broken ring around a smoking cone
      t.each((x, z, i) => {
        const dx = x - 26.6;
        const dz = z - 19.4;
        const d = Math.hypot(dx, dz) + t.noise.fbm(x / 1.4, z / 1.4, 4) * 0.5;
        if (d > 4.2) return;
        const a = Math.atan2(dz, dx);
        const ring = smooth(1.0, 0.25, Math.abs(d - 2.5)) * (Math.abs(a - 2.6) < 0.45 || Math.abs(a + 1.9) < 0.3 ? 0 : 1);
        t.H[i] = ring > 0.05 ? 0.1 + ring * (1.1 + 0.5 * t.noise.ridge(x, z, 4)) : d < 2.2 ? 0.02 : Math.min(t.H[i]!, -0.6);
      }, [21, 14, 32, 25]);
      t.each((x, z, i) => {
        const d = Math.hypot(x - 26.6, z - 19.4);
        if (d < 2.1) t.H[i] = d < 1.3 ? 0.05 : -1.0;
      }, [23, 16, 30, 23]);
      t.volcano(26.6, 19.4, { h: 2.6, r: 1.5, crater: 0.45 });
      // the mountains that carry a story
      t.peak(-14.9, 10.6, { h: 4.2, r: 3.2, sharp: 1.5 }); // Taygetos
      t.peak(-12.0, -18.2, { h: 3.6, r: 3.4, sharp: 1.5 }); // Parnassos above Delphi
      for (const [x, z, r, h] of SITES) t.flatten(x, z, r, { h, edge: r * 0.7 });
      t.flatten(-12.4, -15.4, 1.1, { edge: 1.6 });
      // erosion would silt up the bays: the sea floor stays as surveyed
      const sea = Float32Array.from(t.H);
      t.erode({ amount: 130, strength: 0.34 });
      for (let i = 0; i < sea.length; i++) if (sea[i]! < 0) t.H[i] = sea[i]!;
      // level the building grounds again, and give Korinth its steep castle hill
      for (const [x, z, r] of SITES.slice(1)) if (x !== 25.4) t.flatten(x, z, r * 0.95, { edge: r * 0.5 });
      t.plateau([[-9.0, -7.3], [-7.9, -7.8], [-6.9, -7.2], [-7.1, -6.2], [-8.2, -5.9], [-8.9, -6.4]], { h: 2.9, edge: 0.5, rough: 0.35, scale: 1.5 });
      t.cut([[-49, -49], [49, -49], [49, 49], [-49, 49]], { rough: 0 });

      // ground: dry gold in the lowlands, olive green above
      t.layer('grass', undefined, { colors: ['#5f5c30', '#7d7a3e', '#9f9250', '#bba76a'] });
      t.layer('grass', (p) => smooth(-0.05, 0.3, t.blob(p.x, p.z, 8, 3, 1)) * smooth(0.3, 1.2, p.h), { colors: ['#43522a', '#5d6c33', '#7d8640', '#99984e'] });
      t.layer('forest', (p) => smooth(-0.1, 0.25, t.blob(p.x, p.z, 7, 4, 2)) * smooth(1.7, 0.9, p.slope) * smooth(0.3, 0.9, p.shore), { colors: ['#26371f', '#3b5029', '#5b6b37', '#7f8a4a'], plant: 'olive' });
      t.layer('forest', (p) => smooth(0.1, 0.4, t.blob(p.x, p.z, 6, 3, 9)) * smooth(0.8, 2.0, p.h) * smooth(1.6, 1.0, p.slope), { colors: ['#17291c', '#263d27', '#37522f', '#4e6a3c'], plant: 'pine' });
      t.layer('fields', (p) => smooth(0.05, 0.28, t.blob(p.x, p.z, 5, 3, 7)) * smooth(0.55, 0.25, p.slope) * smooth(0.9, 0.55, p.h) * smooth(0.4, 0.8, p.shore), { colors: ['#6b7236', '#a09a4c', '#c9ac5c', '#dcc57e'] });
      t.layer('rock', (p) => smooth(1.0, 1.7, p.slope), { colors: ['#6f6658', '#9d937f', '#c6bda8', '#e6dfcd'] });
      t.layer('rock', (p) => smooth(3.4, 4.8, p.h + t.blob(p.x, p.z, 3) * 0.6), { colors: ['#8d8779', '#b9b3a2', '#d9d4c5', '#f1eee4'] });
      // white limestone shores with pale beaches in the coves
      t.layer('rock', (p) => smooth(0.65, 0.2, p.shore) * smooth(-0.05, 0.02, p.h), { colors: ['#b6aa90', '#d6ccb3', '#ebe4d0', '#f7f2e4'] });
      t.layer('sand', (p) => smooth(0.5, 0.15, p.shore) * smooth(0.6, 0.25, p.slope) * smooth(0.02, 0.3, t.blob(p.x, p.z, 3.5, 3, 4)), { colors: ['#c3a973', '#dfc791', '#efdcae', '#f8ecc8'] });
      // the volcano: black and red rock
      t.layer('ash', (p) => smooth(2.2, 1.5, Math.hypot(p.x - 26.6, p.z - 19.4)), { colors: ['#1d1a19', '#35292a', '#54342c', '#77483a'] });
      t.layer('lava', (p) => smooth(0.6, 0.3, Math.hypot(p.x - 26.6, p.z - 19.4)), { glow: 0.9 });
      t.layer('paving', (p) => Math.max(0, ...SITES.map(([x, z, r]) => smooth(r * 0.85, r * 0.5, Math.hypot(p.x - x, p.z - z)))), { colors: ['#9b8a68', '#b8a681', '#d3c29c', '#e6d8b4'], alpha: 0.8 });
      t.road([[3.7, -7.1], [-2, -8.5], [-7.6, -5.6], [-11, 1], [-13.6, 8]], { color: '#d8c89e' });
      t.road([[-7.6, -5.6], [-16, -4], [-24.3, -1.5]], { color: '#d8c89e' });
      t.road([[3.7, -7.1], [-4, -13], [-12.4, -15.4]], { color: '#d8c89e' });
      t.clear((x, z) => clamp(Math.min(...SITES.map(([sx, sz, r]) => smooth(r * 0.8, r * 1.2, Math.hypot(x - sx, z - sz))))));
    },
  },
});
