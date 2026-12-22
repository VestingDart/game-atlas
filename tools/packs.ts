import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Puts the baked terrain of the finished build into packs: `worlds/far.json` holds the small version of every world
 * for the overview, `worlds/<id>.json` one world in full. A few requests instead of hundreds.
 *
 * Layout: { file name: content as base64 }, one file per line. Text, because not every host passes on unknown binary files.
 */
export function packs(): Plugin {
  let out = '';
  return {
    name: 'atlas-packs',
    apply: 'build',
    configResolved(c) {
      out = resolve(c.root, c.build.outDir, 'worlds');
    },
    closeBundle() {
      if (!existsSync(out)) return;
      const far: [string, Buffer][] = [];
      for (const id of readdirSync(out).sort()) {
        const dir = join(out, id);
        if (!statSync(dir).isDirectory()) continue;
        const near: [string, Buffer][] = [];
        for (const f of readdirSync(dir).sort()) (/\.far\./.test(f) ? far : near).push([/\.far\./.test(f) ? `${id}/${f}` : f, readFileSync(join(dir, f))]);
        if (near.length) writeFileSync(join(out, `${id}.json`), pack(near));
        rmSync(dir, { recursive: true });
      }
      if (far.length) writeFileSync(join(out, 'far.json'), pack(far));
    },
  };
}

const pack = (files: [string, Buffer][]): string => `{\n${files.map(([name, b]) => `${JSON.stringify(name)}:"${b.toString('base64')}"`).join(',\n')}\n}\n`;
