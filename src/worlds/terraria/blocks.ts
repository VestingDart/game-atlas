/** The block patterns: every material is a little pixel painting on the face of a cube. */
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

/** pixels along one edge of a block face */
const N = 4;

interface Mat {
  /** base tones, picked per pixel */
  c: string[];
  /** own pattern instead of the random tones */
  p?: (i: number, j: number, r: number) => string | null;
  glow?: number;
}

const ore = (spot: string, shine: string): Mat['p'] => (i, j) => {
  const k = `${i}${j}`;
  return k === '12' || k === '21' || k === '30' ? spot : k === '22' || k === '01' ? shine : null;
};
const STONE = ['#6b6a72', '#7a7880', '#76747c', '#62616a'];
const DIRT = ['#80543a', '#8e5f41', '#75492f', '#8a5a3e'];

export const MATS: Record<string, Mat> = {
  dirt: { c: DIRT },
  grass: { c: DIRT, p: (i, j, r) => (j === 3 ? (r > 0.5 ? '#62c434' : '#4fae2c') : j === 2 && r > 0.55 ? '#3f9426' : null) },
  jgrass: { c: ['#5a3f3a', '#654640', '#503632'], p: (i, j, r) => (j === 3 ? (r > 0.5 ? '#8ee02a' : '#62b41e') : j === 2 && r > 0.4 ? '#468c1c' : null) },
  cgrass: { c: ['#4c3a60', '#584470', '#423254'], p: (i, j, r) => (j === 3 ? (r > 0.5 ? '#9b72e0' : '#7f56c4') : j === 2 && r > 0.55 ? '#6a48a4' : null) },
  hgrass: { c: ['#b8a8c4', '#c6b6cf', '#a898b8'], p: (i, j, r) => (j === 3 ? ['#6ce8e0', '#86b8ff', '#e88af0', '#ffd27a'][i]! : j === 2 && r > 0.5 ? '#5cc8d8' : null) },
  rgrass: { c: ['#7c2e30', '#8c3638', '#6c2628'], p: (i, j, r) => (j === 3 ? (r > 0.5 ? '#e83c34' : '#c42a28') : null) },
  mud: { c: ['#5a3f3a', '#654640', '#503632', '#5e423a'] },
  stone: { c: STONE, p: (i, j) => ((i + j * 2) % 7 === 0 ? '#54535c' : null) },
  clay: { c: ['#a2614e', '#b06c56', '#955646'] },
  sand: { c: ['#e2c46c', '#ebd07c', '#d6b65e', '#e8ca72'] },
  sandstone: { c: ['#b88c4a', '#c49a56', '#a87e40'], p: (i, j) => (j === 1 ? '#96703a' : null) },
  snow: { c: ['#e6eef8', '#dbe6f4', '#f0f5fc'] },
  ice: { c: ['#8cc4ea', '#9cd0f0', '#7cb4e0'], p: (i, j) => (i === j ? '#cceaff' : null) },
  ebon: { c: ['#5a4a78', '#665488', '#4c3e68', '#564670'] },
  flesh: { c: ['#8e3438', '#9e3e40', '#7c2a30'], p: (i, j, r) => (r > 0.87 ? '#d46258' : null) },
  pearl: { c: ['#c8b4d4', '#d8c6e2', '#b6a0c6'], p: (i, j, r) => (r > 0.85 ? '#8ae8f0' : r > 0.76 ? '#f0a0e8' : null) },
  ash: { c: ['#4c4248', '#584c52', '#423840', '#50464c'] },
  hellstone: { c: ['#4c4248', '#584c52'], p: ore('#e8502a', '#ffa238'), glow: 0.45 },
  copper: { c: STONE, p: ore('#d8803c', '#ffb46a'), glow: 0.22 },
  iron: { c: STONE, p: ore('#c4b0a0', '#efe0d0'), glow: 0.14 },
  gold: { c: STONE, p: ore('#f0c028', '#fff070'), glow: 0.4 },
  diamond: { c: STONE, p: ore('#4ce0ee', '#d0ffff'), glow: 0.55 },
  brick: { c: ['#34569c', '#3c62ac', '#2e4c8c'], p: (i, j) => (j === 1 || j === 3 ? (i === (j === 1 ? 1 : 3) ? '#1c2c58' : null) : null) },
  temple: { c: ['#a8582a', '#b86630', '#984c24'], p: (i, j) => ((i === 1 || i === 2) && (j === 1 || j === 2) ? '#d89238' : i === 0 || j === 0 ? '#6c3418' : null) },
  hive: { c: ['#d89420', '#e8a830', '#c48218'], p: (i, j) => ((i + j) % 3 === 0 ? '#f8d060' : null), glow: 0.12 },
  wood: { c: ['#a8743c', '#b48046', '#9c6a36'], p: (i, j) => (j === 0 ? '#6e4a26' : j === 2 && i === 1 ? '#84582c' : null) },
  roof: { c: ['#b0392e', '#c04436', '#9c3028'], p: (i, j) => (j === 0 ? '#6e201c' : null) },
  cloud: { c: ['#e8f0fa', '#f4f8ff', '#d8e4f4'] },
  sunplate: { c: ['#e8c84a', '#f4d860', '#d8b43c'], p: (i, j) => (i === 0 || j === 0 ? '#a8842c' : null) },
  water: { c: ['#3c8ce0', '#4496e6', '#3684d8'] },
  lava: { c: ['#c82c04', '#e04408', '#b42404', '#f05a0a'], p: (i, j, r) => (r > 0.84 ? '#ffb024' : null), glow: 0.55 },

  // walls behind the caves: the same stuff, dark and quiet
  wdirt: { c: ['#4a3226', '#523829', '#422c22'] },
  wstone: { c: ['#3c3c46', '#44434e', '#36363f'] },
  wjungle: { c: ['#2e3a22', '#364428', '#28321e'] },
  wcorrupt: { c: ['#332646', '#3a2c50', '#2c203c'] },
  whallow: { c: ['#6c5a7c', '#766488', '#625272'] },
  wcrimson: { c: ['#4a1c22', '#542228', '#40181e'] },
  wsand: { c: ['#7a5c34', '#846438', '#6e522e'] },
  wice: { c: ['#36546e', '#3e5e7a', '#304a62'] },
  whell: { c: ['#2a1016', '#32141a', '#220c12'] },
  wbrick: { c: ['#1e2c52', '#22325c', '#1a2648'], p: (i, j) => (j === 1 || j === 3 ? (i === (j === 1 ? 1 : 3) ? '#121a34' : null) : null) },
  wtemple: { c: ['#4c2814', '#562e18', '#442210'] },
  whive: { c: ['#7a5010', '#865812', '#6c460e'] },
  wwood: { c: ['#6a4a2c', '#735131', '#5e4126'], p: (i) => (i === 0 ? '#4c341e' : null) },
};

export type Shape = 'front' | 'mid' | 'back' | 'wall';

/** A cube of edge `s` around the origin. Only the faces that can be seen are built. */
export function blockGeometry(name: string, shape: Shape, s: number) {
  const m = MATS[name]!;
  const k = new Kit();
  const r = mulberry(name.length * 97 + name.charCodeAt(0) * 13 + name.charCodeAt(1));
  const h = s / 2;
  const glow = m.glow ?? 0;
  const tone = () => m.c[Math.floor(r() * m.c.length)]!;
  const px: string[] = [];
  const bright: number[] = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const t = tone();
      const special = m.p?.(i, j, r()) ?? null;
      px.push(special ?? t);
      bright.push(special && m.glow ? glow : m.glow && name === 'lava' ? glow : name === 'hive' ? glow : 0);
    }
  type V = [number, number, number];
  const quad = (a: V, b: V, c: V, d: V, col: string, g = 0) => k.face([a, b, c, d], { c: col, ao: 0, glow: g });
  if (shape === 'front' || shape === 'wall') {
    const q = s / N;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = -h + i * q;
        const y = -h + j * q;
        quad([x, y, h], [x + q, y, h], [x + q, y + q, h], [x, y + q, h], px[j * N + i]!, bright[j * N + i]!);
      }
  }
  if (shape === 'back') quad([h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h], m.c[0]!, name === 'lava' ? glow : 0);
  if (shape !== 'wall') {
    const g = name === 'lava' ? glow : 0;
    // the top carries the grass colour
    const lid = m.p && name.endsWith('grass') ? px[(N - 1) * N + 1]! : m.c[0]!;
    quad([-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h], lid, g);
    quad([-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h], m.c[m.c.length - 1]!, g);
    quad([h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h], m.c[0]!, g);
    quad([-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h], m.c[m.c.length - 1]!, g);
  }
  return k.build();
}
