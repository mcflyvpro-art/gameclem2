import { defineConfig } from 'vite';

// Builds the page that paints every place once, so the phone only has to show images.
export default defineConfig({
  base: './',
  publicDir: false,
  build: { outDir: 'dist-bake', emptyOutDir: true, rollupOptions: { input: 'bake.html' } },
});
