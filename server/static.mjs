// Serves the built interface and pictures from disk.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.wasm': 'application/wasm',
  '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.webmanifest': 'application/manifest+json',
};

const MISSING = `<!doctype html><html lang="de"><meta charset="utf-8"><title>Game Atlas</title>
<body style="background:#0b0d12;color:#e8e6df;font:18px/1.6 system-ui;max-width:36em;margin:15vh auto;padding:0 1em">
<h1>Die Oberfläche ist noch nicht gebaut</h1>
<p>Führe im Ordner des Atlas diesen Befehl aus und lade die Seite danach neu:</p>
<pre style="background:#161a22;padding:1em">npm run build</pre></body></html>`;

/** false when there is no such file */
export async function sendFile(req, res, file, cacheControl) {
  let info;
  try {
    info = await stat(file);
  } catch {
    return false;
  }
  if (!info.isFile()) return false;
  const etag = `"${info.size.toString(36)}-${Math.round(info.mtimeMs).toString(36)}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', cacheControl);
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304).end();
    return true;
  }
  res.writeHead(200, {
    'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': info.size,
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
  return true;
}

export async function serveStatic(req, res, dist, pathname) {
  let path;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    path = null;
  }
  const root = resolve(dist);
  const file = path === null || path.includes('\0') || path.includes('\\') ? null : resolve(root, `.${path}`);
  if (file === null || (file !== root && !file.startsWith(root + sep))) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Ungültiger Pfad.');
    return;
  }
  // only the fonts never change; every other file keeps its name over updates and is compared by its ETag
  const cache = path.startsWith('/fonts/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (file !== root && await sendFile(req, res, file, cache)) return;
  if (path === '/' || !extname(path)) {
    if (await sendFile(req, res, join(root, 'index.html'), 'no-cache')) return;
    res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8' }).end(MISSING);
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nicht gefunden.');
}
