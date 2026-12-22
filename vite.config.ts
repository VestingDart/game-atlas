import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [svelte()],
  // tools/shot.mjs starts its own server: a file saved elsewhere must not reload a page that is being photographed
  server: { port: 5173, hmr: process.env.ATLAS_SHOT ? false : undefined, proxy: { '/api': 'http://127.0.0.1:4747' } },
  build: { target: 'es2023', chunkSizeWarningLimit: 900, assetsInlineLimit: 0 },
});
