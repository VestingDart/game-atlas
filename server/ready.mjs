// What server/start.mjs has to know before it starts the atlas. Has to run on old Node versions as well.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** TypeScript without a build step came with 22.18, in the 23 line with 23.6. */
export function tooOld(version) {
  const parts = version.split('.').map(Number);
  return parts[0] < 22 || (parts[0] === 22 && parts[1] < 18) || (parts[0] === 23 && parts[1] < 6);
}

/** When a file, or the youngest file in a folder, was last written. 0 if there is none. */
function written(path) {
  if (!existsSync(path)) return 0;
  const stat = statSync(path);
  if (!stat.isDirectory()) return stat.mtimeMs;
  return readdirSync(path).reduce((max, name) => Math.max(max, written(join(path, name))), stat.mtimeMs);
}

/** True while there is no interface yet, or one older than the files it is made of. */
export function needsBuild(root) {
  const sources = ['src', 'public', 'index.html', 'vite.config.ts', 'package-lock.json'].map((p) => written(join(root, p)));
  return Math.max(...sources) > written(join(root, 'dist', 'index.html'));
}

/** True until npm has fetched what the list asks for. npm notes that in a hidden copy of the list. */
export function needsParts(root) {
  return written(join(root, 'package-lock.json')) > written(join(root, 'node_modules', '.package-lock.json'));
}
