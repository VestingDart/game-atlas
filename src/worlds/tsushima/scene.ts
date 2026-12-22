import type { SceneBuilder } from '../../engine/world';

const build: SceneBuilder = (ctx) => {
  ctx.plant('golden', { mask: 'golden', n: 2600, size: [0.32, 0.72] });
  ctx.plant('maple', { mask: 'maple', n: 1500, size: [0.3, 0.66] });
  ctx.plant('broad', { mask: 'broad', n: 8600, size: [0.28, 0.66], tint: ['#ffffff', '#d8e0a8', '#b9c98a'] });
  ctx.clouds({ y: 15, n: 8, alpha: 0.4 });
  ctx.weather({ kind: 'leaves' });
  ctx.birds({ x: -5, y: 9, z: 10, n: 18 });
};
export default build;
