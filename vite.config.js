import { defineConfig } from 'vite';

// base './' para que funcione igual en GitHub Pages, Netlify o abriendo la carpeta dist.
export default defineConfig({
  base: './',
  // Phaser solo pesa ~330 KB comprimido; no hace falta partirlo.
  build: { chunkSizeWarningLimit: 1500 },
});
