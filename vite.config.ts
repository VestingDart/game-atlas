import { readdirSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import { packs } from './tools/packs.ts';

/** Without hot reload Vite does not notice new worlds: whatever collects files by pattern has to be read again. */
const freshLists: Plugin = {
  name: 'atlas-fresh-lists',
  configureServer(server) {
    const forget = () => {
      for (const [id, m] of server.moduleGraph.idToModuleMap) if (/src\/(worlds\/index|lab|engine\/lab)\.ts$/.test(id)) server.moduleGraph.invalidateModule(m);
    };
    server.watcher.on('add', forget).on('unlink', forget);
  },
};

/** The page describes itself with the number of worlds it really holds. */
const count: Plugin = {
  name: 'atlas-count',
  transformIndexHtml: (html) => html.replaceAll('%WELTEN%', String(readdirSync('src/worlds', { recursive: true }).filter((f) => /meta\.ts$/.test(String(f))).length)),
};

export default defineConfig({
  base: './',
  plugins: [
    // package-lock.json pins Svelte: what a later version will drop is no news for someone starting the atlas
    svelte({ configFile: false, onwarn: (warning, say) => void (warning.code.endsWith('_deprecated') || say?.(warning)) }),
    freshLists,
    count,
    packs(),
  ],
  // tools/shot.mjs starts its own server: a file saved elsewhere must not reload a page that is being photographed
  server: { port: 5173, hmr: process.env.ATLAS_SHOT ? false : undefined, proxy: { '/api': 'http://127.0.0.1:4747' } },
  build: {
    target: 'es2023',
    chunkSizeWarningLimit: 900,
    assetsInlineLimit: 0,
    // names without hashes: an update only replaces what really changed, the server revalidates every file
    rolldownOptions: {
      output: {
        entryFileNames: 'assets/atlas.js',
        chunkFileNames: (c) => {
          const world = /worlds[\\/](\w+)[\\/]scene/.exec(c.facadeModuleId ?? '');
          return world ? `assets/welten/${world[1]}.js` : 'assets/[name].js';
        },
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
