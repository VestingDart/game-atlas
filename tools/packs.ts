import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Puts the baked terrain of the finished build into packs: `worlds/far.bin` holds the small version of every world
 * for the overview, `worlds/<id>.bin` one world in full. A few requests instead of hundreds.
 *
 * Layout: length of the index as uint32, the index as JSON { name: [offset, length] }, then the files one after the other.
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
        if (near.length) writeFileSync(join(out, `${id}.bin`), pack(near));
        rmSync(dir, { recursive: true });
      }
      if (far.length) writeFileSync(join(out, 'far.bin'), pack(far));
    },
  };
}

function pack(files: [string, Buffer][]): Buffer {
  let at = 0;
  const index: Record<string, [number, number]> = {};
  for (const [name, b] of files) {
    index[name] = [at, b.length];
    at += b.length;
  }
  const head = Buffer.from(JSON.stringify(index));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  return Buffer.concat([size, head, ...files.map(([, b]) => b)]);
}
