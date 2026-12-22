/**
 * Bakes terrain: `npm run bake -- skyrim`, `npm run bake -- skyrim/main --preview`, `npm run bake -- all`.
 * --preview  only writes tools/out/<id>-<patch>.png (half resolution, fast)
 */
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Sculpt } from './lib/sculpt.ts';
import { writePatch, writePreview } from './lib/output.ts';
import type { WorldBake } from './lib/index.ts';

const root = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const preview = args.includes('--preview');
const ids = args.filter((a) => !a.startsWith('--'));
const all = readdirSync(join(import.meta.dirname, 'worlds')).filter((f) => f.endsWith('.ts')).map((f) => f.slice(0, -3));
const jobs = ids.includes('all') ? all : ids;
if (!jobs.length) {
  console.log(`Welche Welt? Vorhanden: ${all.join(', ')}`);
  process.exit(1);
}

for (const job of jobs) {
  const [id, only] = job.split('/') as [string, string | undefined];
  const file = join(import.meta.dirname, 'worlds', `${id}.ts`);
  if (!existsSync(file)) throw new Error(`${file} fehlt`);
  const mod = (await import(file)) as { default: WorldBake };
  const metaFile = join(root, 'src/worlds', id, 'meta.ts');
  const meta = existsSync(metaFile) ? ((await import(metaFile)) as { default: { places?: { name: string; x: number; z: number; patch?: string }[] } }).default : null;
  for (const [name, p] of Object.entries(mod.default)) {
    if (only && only !== name) continue;
    const t0 = performance.now();
    const n = preview ? Math.min(512, p.n ?? 1024) : (p.n ?? 1024);
    const t = new Sculpt(n, p.seed ?? 1);
    if (p.geo) t.geo = p.geo;
    await p.sculpt(t);
    const marks = (meta?.places ?? []).filter((q) => (q.patch ?? 'main') === name).map((q) => ({ x: q.x, z: q.z, label: q.name }));
    await writePreview(t, join(root, 'tools/out', `${id}-${name}.png`), marks);
    if (!preview) {
      const r = await writePatch(t, join(root, 'public/worlds', id), name, p.out);
      console.log(`${id}/${name}: ${((performance.now() - t0) / 1000).toFixed(1)} s, Höhe ${r.min.toFixed(1)} bis ${r.max.toFixed(1)}, Raster ${(r.bytes / 1024) | 0} KB`);
    } else console.log(`${id}/${name}: Vorschau in ${((performance.now() - t0) / 1000).toFixed(1)} s -> tools/out/${id}-${name}.png`);
  }
}
