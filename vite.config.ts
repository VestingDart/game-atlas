import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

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

export default defineConfig({
  base: './',
  plugins: [svelte(), freshLists],
  // tools/shot.mjs starts its own server: a file saved elsewhere must not reload a page that is being photographed
  server: { port: 5173, hmr: process.env.ATLAS_SHOT ? false : undefined, proxy: { '/api': 'http://127.0.0.1:4747' } },
  build: { target: 'es2023', chunkSizeWarningLimit: 900, assetsInlineLimit: 0 },
});
