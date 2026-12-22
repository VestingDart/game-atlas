// Used by the start scripts. Exit code 1: Node too old, 2: the interface has to be built, 0: ready.
// Has to run on old Node versions as well.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const [major, minor] = process.versions.node.split('.').map(Number);

function newest(path) {
  let stat;
  try {
    stat = statSync(path);
  } catch {
    return 0;
  }
  if (!stat.isDirectory()) return stat.mtimeMs;
  return readdirSync(path).reduce((max, name) => Math.max(max, newest(join(path, name))), stat.mtimeMs);
}

if (major < 22 || (major === 22 && minor < 18) || (major === 23 && minor < 6)) process.exit(1);
let built = 0;
try {
  built = statSync(join(root, 'dist', 'index.html')).mtimeMs;
} catch {
  // not built yet
}
const sources = Math.max(...['src', 'public', 'index.html'].map((p) => newest(join(root, p))));
process.exit(built && built >= sources ? 0 : 2);
