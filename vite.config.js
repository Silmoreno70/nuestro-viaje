import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// "npm run build:artefacto" arma la versión que se publica como artefacto de Claude (carpeta
// dist-artefacto): ahí solo se permite cargar librerías y fuentes de ciertos CDN, así que Phaser
// viene de cdnjs y la fuente de Google Fonts en vez de ir dentro del paquete.
const artefacto = {
  resolve: {
    alias: {
      phaser: here('./artefacto/phaser-global.js'),
      '@fontsource/press-start-2p/latin-400.css': here('./artefacto/vacio.css'),
    },
  },
  build: { outDir: 'dist-artefacto', emptyOutDir: true },
  plugins: [
    {
      name: 'artefacto-html',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { name: 'claude:search', content: 'Un pequeño juego de rol en pixel art, estilo consola portátil de 8 bits. Se camina por plazas, museos, montañas, playas y una isla, con minijuegos (pintar una taza, manejar una motoneta, volar en globo, bucear), para juntar las piezas de una rueda de la fortuna.' }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=block' }, injectTo: 'head' },
        { tag: 'script', attrs: { src: 'https://cdnjs.cloudflare.com/ajax/libs/phaser/3.90.0/phaser.min.js' }, injectTo: 'head' },
      ],
    },
  ],
};

// base './' para que funcione igual en GitHub Pages, Netlify o abriendo la carpeta dist.
export default defineConfig(({ mode }) => ({
  base: './',
  // Phaser solo pesa ~330 KB comprimido; no hace falta partirlo.
  build: { chunkSizeWarningLimit: 1500 },
  ...(mode === 'artefacto' ? artefacto : {}),
}));
