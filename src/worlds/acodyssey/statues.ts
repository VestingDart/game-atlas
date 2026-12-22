/** The two colossi: Zeus hurling his bolt on Kephallonia, golden Athena on the Acropolis. Front is +z. */
import { Kit } from '../../engine/kit';

type P3 = readonly [number, number, number];

/** About 10.5 units tall. Pale marble body, gold cloak, a glowing thunderbolt. */
export function zeus(): Kit {
  const skin = '#d6cdb8';
  const gold = '#c4922f';
  const dark = '#8d846f';
  const k = new Kit(skin);
  // stepped pedestal
  k.box(4.2, 0.35, 3.6, { c: '#a99c80' }).box(3.6, 0.35, 3.0, { y: 0.35, c: '#bcb096' }).box(2.8, 1.25, 2.3, { y: 0.7, c: '#cfc5ab' }).box(3.05, 0.22, 2.55, { y: 1.95, c: '#ddd4bd' });
  k.box(2.86, 0.16, 2.36, { y: 1.25, c: gold, glow: 0.1 });
  for (let i = -3; i <= 3; i++) k.box(0.14, 0.5, 0.05, { x: i * 0.36, y: 0.72, z: 1.16, c: dark });
  k.at({ y: 2.17 }, () => {
    // striding legs, weight on the back leg
    for (const [s, fz] of [[-1, -0.35], [1, 0.5]] as const) {
      k.tube([[s * 0.72, 0.1, fz], [s * 0.55, 1.45, fz * 0.75], [s * 0.3, 2.85, 0]], (t) => 0.2 + 0.2 * t, { n: 8 });
      k.box(0.34, 0.2, 0.66, { x: s * 0.72, z: fz + 0.12 });
    }
    // himation around the hips with folds
    k.lathe([[0.66, 1.9], [0.56, 2.5], [0.52, 3.15], [0.55, 3.35]], { c: gold, n: 11, smooth: false, glow: 0.08 });
    for (let i = 0; i < 7; i++) {
      const a = -1.5 + i * 0.5;
      k.beam([Math.sin(a) * 0.54, 3.2, Math.cos(a) * 0.54], [Math.sin(a) * 0.68, 1.9, Math.cos(a) * 0.68], 0.1, { c: '#a87a22' });
    }
    // torso: narrow waist, broad chest
    k.lathe([[0.45, 3.2], [0.44, 3.7], [0.62, 4.35], [0.72, 4.75], [0.52, 5.0], [0.2, 5.12]], { n: 12, smooth: true, ao: 0.15 });
    for (const s of [1, -1]) k.ball(0.34, { x: s * 0.62, y: 4.42, squash: 0.95, n: 10 }).ball(0.27, { x: s * 0.26, y: 4.3, z: 0.42, squash: 0.75, n: 9 });
    // neck, head, beard, hair, laurel
    k.cyl(0.19, 0.24, 0.4, { y: 5.0, n: 8 });
    k.ball(0.4, { y: 5.28, squash: 1.1, n: 12 });
    k.ball(0.46, { y: 5.42, z: -0.14, c: dark, squash: 0.98, n: 11 });
    k.lathe([[0.04, 0], [0.24, 0.22], [0.33, 0.55], [0.2, 0.66]], { y: 4.83, z: 0.26, c: dark, n: 9, smooth: false });
    k.box(0.2, 0.06, 0.06, { y: 5.45, z: 0.39, c: dark });
    k.box(0.09, 0.22, 0.12, { y: 5.55, z: 0.4 });
    for (const s of [1, -1]) k.box(0.1, 0.05, 0.02, { x: s * 0.13, y: 5.72, z: 0.39, c: '#3b352a' });
    k.at({ y: 5.94, rx: 78 }, () => k.hoop(0.38, 0.07, { y: -0.38, c: '#e3b84a', glow: 0.25, n: 16 }));
    // right arm drawn back to throw (viewer's left)
    k.tube([[-0.7, 4.62, 0], [-1.55, 4.75, -0.2], [-2.2, 5.55, -0.35], [-2.35, 6.35, -0.4]], (t) => 0.3 - 0.15 * t, { n: 8 });
    k.ball(0.19, { x: -2.35, y: 6.2, z: -0.4, n: 8 });
    // left arm pointing the way, the eagle on the hand
    k.tube([[0.7, 4.62, 0], [1.6, 4.42, 0.2], [2.55, 4.55, 0.55]], (t) => 0.3 - 0.17 * t, { n: 8 });
    k.ball(0.17, { x: 2.62, y: 4.4, z: 0.57, n: 8 });
    k.at({ x: 2.68, y: 4.72, z: 0.58 }, () => {
      k.ball(0.2, { c: '#6d5630', squash: 1.35, n: 8 }).ball(0.12, { y: 0.45, z: 0.08, c: '#8d7444', n: 7 }).cone(0.05, 0.14, { y: 0.55, z: 0.18, rx: 100, c: gold, n: 5 });
      for (const s of [1, -1]) k.extrude([[0, 0.15], [s * 0.75, 0.75], [s * 0.62, 0.35], [s * 0.5, 0.3], [s * 0.4, 0.05], [s * 0.1, 0]], 0.07, { c: '#76602f', z: -0.05 });
    });
    // cloak over the shoulder, falling behind the outstretched arm
    k.extrude([[0.35, 5.0], [0.95, 4.8], [1.75, 4.3], [1.65, 2.9], [1.3, 1.7], [0.95, 2.6], [0.45, 2.2], [0.4, 3.6]], 0.16, { z: -0.36, c: gold, glow: 0.08 });
    k.tube([[0.55, 4.95, 0.2], [0.15, 4.2, 0.66], [-0.3, 3.6, 0.55], [-0.52, 3.2, 0.2]], 0.15, { c: gold, n: 6, glow: 0.08 });
    // thunderbolt: a zigzag spear of light
    k.at({ x: -2.35, y: 6.45, z: -0.38, rz: 62 }, () => {
      const bolt = (s: number) => k.extrude([[0, 0], [0.34 * s, 0.6 * s], [0.08 * s, 0.62 * s], [0.34 * s, 1.55 * s], [-0.2 * s, 0.76 * s], [0.06 * s, 0.72 * s], [-0.14 * s, 0.05 * s]] as [number, number][], 0.14, { c: '#ffe27a', glow: 1, ao: 0 });
      bolt(1);
      bolt(-1);
    });
  });
  return k;
}

/** About 8 units tall: peplos, aegis, crested helmet, tall spear and the round shield. */
export function athena(): Kit {
  const gold = '#c99a35';
  const deep = '#a0741f';
  const ivory = '#e8dcc4';
  const k = new Kit(gold);
  k.box(2.2, 0.3, 1.9, { c: '#bcb096' }).box(1.8, 0.55, 1.5, { y: 0.3, c: '#d8cfb8' }).box(2.0, 0.14, 1.7, { y: 0.85, c: '#e4dcc8' });
  k.at({ y: 0.99 }, () => {
    // long peplos with deep folds
    k.lathe([[0.82, 0], [0.62, 1.2], [0.47, 2.6], [0.4, 3.25]], { n: 12, smooth: false, glow: 0.1 });
    for (let i = 0; i < 11; i++) {
      const a = -1.7 + i * 0.34;
      k.beam([Math.sin(a) * 0.45, 2.7, Math.cos(a) * 0.45], [Math.sin(a) * 0.82, 0.04, Math.cos(a) * 0.82], 0.11, { c: deep, glow: 0.08 });
    }
    k.lathe([[0.66, 2.15], [0.48, 3.0]], { n: 12, smooth: false, c: '#d9ac44', glow: 0.1, open: true });
    k.cyl(0.47, 0.47, 0.16, { y: 3.0, c: deep, n: 12 });
    k.lathe([[0.4, 3.1], [0.55, 3.75], [0.56, 4.1], [0.2, 4.4]], { n: 12, smooth: true, glow: 0.1 });
    // aegis with the gorgon head
    k.extrude([[-0.55, 4.18], [0.55, 4.18], [0.4, 3.7], [0, 3.32], [-0.4, 3.7]], 0.12, { z: 0.5, c: '#6d7a4a' });
    k.ball(0.16, { y: 3.68, z: 0.56, c: ivory, squash: 1, n: 9 });
    for (const s of [1, -1]) k.ball(0.24, { x: s * 0.56, y: 3.82, n: 9, glow: 0.1 });
    // ivory face and arms
    k.cyl(0.15, 0.18, 0.3, { y: 4.36, c: ivory, n: 8 });
    k.ball(0.33, { y: 4.56, c: ivory, squash: 1.16, n: 12 });
    for (const s of [1, -1]) k.box(0.1, 0.035, 0.02, { x: s * 0.11, y: 4.99, z: 0.325, c: '#4a3a28' });
    // hair on the shoulders
    for (const s of [1, -1]) k.tube([[s * 0.28, 4.9, 0], [s * 0.4, 4.45, 0.08], [s * 0.34, 4.05, 0.38]], 0.1, { c: deep, n: 6 });
    // Corinthian helmet pushed back, tall crest
    k.at({ y: 5.14 }, () => {
      k.ball(0.39, { half: true, n: 12, squash: 1.05, glow: 0.15 }).cyl(0.42, 0.42, 0.1, { y: -0.04, c: deep, n: 12 });
      k.box(0.3, 0.14, 0.28, { y: 0.02, z: 0.36, c: '#e0b44a' });
      k.box(0.12, 0.22, 0.14, { y: 0.34, c: deep });
      k.at({ ry: 90 }, () => {
        const outer: [number, number][] = [];
        const inner: [number, number][] = [];
        for (let i = 0; i <= 10; i++) {
          const a = -0.45 + (i / 10) * 3.75;
          outer.push([-Math.cos(a) * 0.8, 0.25 + Math.sin(a) * 0.82]);
          inner.push([-Math.cos(a) * 0.4, 0.2 + Math.sin(a) * 0.42]);
        }
        k.extrude([...outer, ...inner.reverse()], 0.18, { c: '#a3301f' });
      });
    });
    // right arm (viewer's left) holds the spear upright
    k.tube([[-0.56, 3.95, 0], [-0.98, 3.25, 0.1], [-1.32, 3.6, 0.35]], (t) => 0.17 - 0.06 * t, { c: ivory, n: 7 });
    k.ball(0.14, { x: -1.34, y: 3.5, z: 0.36, c: ivory, n: 8 });
    const spear: [P3, P3] = [[-1.36, -0.1, 0.36], [-1.36, 7.0, 0.36]];
    k.beam(spear[0], spear[1], 0.13, { c: '#e0b44a', glow: 0.2 });
    k.spire(0.2, 0.75, 4, { x: -1.36, y: 6.95, z: 0.36, c: '#f2d27a', glow: 0.45 }).cyl(0.13, 0.13, 0.12, { x: -1.36, y: 6.85, z: 0.36, c: deep, n: 8 });
    // left arm down on the rim of the shield
    k.tube([[0.56, 3.95, 0], [1.02, 3.1, 0.05], [1.2, 2.55, 0.15]], (t) => 0.17 - 0.06 * t, { c: ivory, n: 7 });
    // round shield standing at her side
    k.at({ x: 1.24, y: 1.25, z: 0.42, ry: 16 }, () => {
      k.cyl(1.2, 1.2, 0.14, { rx: 90, c: deep, n: 24 });
      k.hoop(1.15, 0.085, { y: -1.15, z: 0.16, c: '#efca62', n: 28, glow: 0.2 });
      k.cyl(0.92, 0.92, 0.06, { rx: 90, z: 0.13, c: gold, n: 24 });
      k.hoop(0.6, 0.05, { y: -0.6, z: 0.21, c: '#8f3a22', n: 24 });
      k.ball(0.3, { y: -0.3, z: 0.2, c: ivory, n: 10 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283;
        k.beam([Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.24], [Math.cos(a + 0.25) * 0.55, Math.sin(a + 0.25) * 0.55, 0.22], 0.08, { c: '#6d7a4a' });
      }
    });
  });
  return k;
}
