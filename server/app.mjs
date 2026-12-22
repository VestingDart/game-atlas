// The HTTP server: security rules, the API from docs/steam.md and the static files.
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLibrary, Problem } from './library.mjs';
import { openUrl } from './open.mjs';
import { sendFile, serveStatic } from './static.mjs';
import { ART_KINDS } from './steam-dir.mjs';
import { createStore } from './store.mjs';
import { SteamError } from './web.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LOOPBACK = /^(127\.0\.0\.1|localhost)(:\d{1,5})?$/i;
const BODY_LIMIT = 64 * 1024;

/** Writing calls must come from our own page (or through the dev server's proxy). */
function sameOrigin(req) {
  const site = req.headers['sec-fetch-site'];
  const origin = req.headers['origin'];
  const originHost = origin?.startsWith('http://') ? origin.slice(7) : null;
  if (origin !== undefined && !(originHost && LOOPBACK.test(originHost))) return false;
  // browsers set this themselves, a page cannot fake it
  if (site !== undefined) return site === 'same-origin';
  if (!originHost) return false;
  return originHost === req.headers.host || originHost.endsWith(':5173');
}

function body(req) {
  return new Promise((resolve, reject) => {
    const parts = [];
    let size = 0;
    req.on('data', (part) => {
      size += part.length;
      if (size <= BODY_LIMIT) parts.push(part);
    });
    req.on('error', reject);
    req.on('end', () => {
      if (size > BODY_LIMIT) return reject(new Problem('Die Anfrage ist zu groß.', 413));
      if (!size) return resolve({});
      try {
        const data = JSON.parse(Buffer.concat(parts).toString('utf8'));
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
        resolve(data);
      } catch {
        // the parser's own message would quote the body, which may hold the key
        reject(new Problem('Die Anfrage ließ sich nicht lesen.'));
      }
    });
  });
}

export function createApp(options = {}) {
  const env = options.env ?? process.env;
  const userDir = options.userDir ?? env.ATLAS_DATA ?? join(ROOT, 'data', 'user');
  const dist = options.dist ?? env.ATLAS_DIST ?? join(ROOT, 'dist');
  const launch = options.launch ?? openUrl;
  const atlas = createLibrary({
    env,
    store: createStore(userDir),
    cacheDir: join(userDir, 'cache'),
    researchDir: options.researchDir ?? join(ROOT, 'data', 'research'),
    timeout: options.timeout,
    platform: options.platform,
  });

  function send(res, status, data) {
    let text = JSON.stringify(data);
    const key = atlas.secret();
    // last line of defence: the key never leaves, whatever ended up in a text
    if (key) text = text.replaceAll(key, '…');
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(text);
  }

  async function api(req, res, path) {
    const method = req.method === 'HEAD' ? 'GET' : req.method;
    if (method !== 'GET' && !sameOrigin(req)) return send(res, 403, { problem: 'Diese Anfrage kam nicht vom Atlas selbst.' });
    const route = `${method} ${path}`;
    let match;
    if (route === 'GET /api/status') return send(res, 200, atlas.status());
    if (route === 'GET /api/library') return send(res, 200, await atlas.library());
    if (route === 'POST /api/refresh') return send(res, 200, await atlas.refresh());
    if (route === 'GET /api/history') return send(res, 200, await atlas.history());
    if (route === 'POST /api/config') return send(res, 200, await atlas.configure(await body(req)));
    if (route === 'DELETE /api/config/key') return send(res, 200, atlas.removeKey());
    if ((match = /^GET \/api\/game\/([1-9]\d{0,9})$/.exec(route))) return send(res, 200, await atlas.detail(Number(match[1])));
    if ((match = /^POST \/api\/play\/([1-9]\d{0,9})$/.exec(route)) && Number(match[1]) < 2 ** 32) {
      try {
        await launch(`steam://rungameid/${Number(match[1])}`);
      } catch {
        throw new Problem('Steam ließ sich nicht starten. Öffne Steam selbst und starte das Spiel von dort.', 500);
      }
      return void res.writeHead(204).end();
    }
    if ((match = /^GET \/api\/art\/([1-9]\d{0,9})\/([a-z]+)$/.exec(route)) && ART_KINDS.includes(match[2])) {
      const file = atlas.art(Number(match[1]), match[2]);
      if (file && await sendFile(req, res, file, 'public, max-age=3600')) return;
      return send(res, 404, { problem: 'Dieses Bild liegt nicht im Steam-Ordner.' });
    }
    return send(res, 404, { problem: 'Diesen Aufruf gibt es nicht.' });
  }

  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      if (!LOOPBACK.test(req.headers.host ?? '')) {
        return void res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nur über 127.0.0.1 oder localhost erreichbar.');
      }
      const path = (req.url ?? '/').split('?')[0];
      if (path === '/api' || path.startsWith('/api/')) return await api(req, res, path);
      if (req.method !== 'GET' && req.method !== 'HEAD') return void res.writeHead(405).end();
      await serveStatic(req, res, dist, path);
    } catch (error) {
      if (res.headersSent) return void res.destroy();
      if (error instanceof Problem) return send(res, error.status, { problem: error.message });
      if (error instanceof SteamError) return send(res, 400, { problem: error.message });
      // only the code: messages can carry paths or addresses
      console.error('Fehler im Server:', error?.code ?? error?.name ?? 'unbekannt');
      send(res, 500, { problem: 'Im Atlas ist etwas schiefgegangen. Starte ihn neu und versuch es noch einmal.' });
    }
  });
}
