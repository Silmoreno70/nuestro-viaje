// Arte del viaje a Oaxaca: el autobús al aeropuerto de la Ciudad de México, el avión,
// la costa de Puerto Escondido y los delfines. Las capas de fondo miden 160 de ancho
// y se repiten sin costura.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';

const W = 160;

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// El autobús de lado (mira a la derecha). Las llantas son las mismas de la van.
export const BUS_WHEELS = [16, 62]; // centro de cada hueco de llanta

function busSide(scene) {
  const g = pixelGrid(80, 31);
  for (let y = 2; y < 26; y++)
    for (let x = 2; x < 78; x++) {
      if ((x < 4 || x > 75) && y < 4) continue; // esquinas redondeadas
      let c = C.white;
      if (y === 18 || y === 19) c = C.red;
      else if (y === 20) c = C.tileBlue;
      else if (y >= 23) c = C.stone;
      g.set(x, y, c);
    }
  // ventanas con postes
  g.rect(5, 5, 56, 9, C.window);
  for (let x = 5; x < 61; x += 11) g.rect(x, 5, 4, 2, C.windowLight);
  for (let x = 15; x < 61; x += 11) g.rect(x, 5, 1, 9, C.stoneDark);
  // puerta y parabrisas
  g.rect(64, 5, 6, 17, C.window);
  g.rect(64, 5, 2, 3, C.windowLight);
  g.rect(67, 5, 1, 17, C.stoneDark);
  g.rect(72, 4, 5, 12, C.windowLight);
  g.rect(72, 4, 5, 1, C.window);
  g.rect(76, 19, 2, 2, C.gold);
  g.rect(2, 19, 2, 2, C.red);
  g.rect(8, 3, 14, 1, C.stone); // aire acondicionado del techo
  for (const cx of BUS_WHEELS)
    for (let y = 18; y < 31; y++) for (let x = cx - 7; x <= cx + 7; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - 25) < 7) g.set(x, y, null);
  g.outline(C.outline);
  g.toTexture(scene, 'autobus-lado');
}

// El autobús estacionado, visto desde arriba (1 casilla de ancho, 3 de largo; el frente arriba).
function busTop(scene) {
  const g = pixelGrid(16, 48);
  g.rect(2, 1, 12, 46, C.white);
  g.rect(1, 4, 1, 3, C.white);
  g.rect(14, 4, 1, 3, C.white);
  g.rect(3, 2, 10, 4, C.window);
  g.rect(3, 2, 4, 1, C.windowLight);
  g.rect(2, 7, 12, 1, C.red);
  g.rect(4, 12, 8, 7, C.stone); // aire acondicionado
  g.rect(5, 13, 6, 1, C.stoneDark);
  g.rect(5, 15, 6, 1, C.stoneDark);
  g.rect(5, 17, 6, 1, C.stoneDark);
  g.rect(5, 26, 6, 4, C.calLight); // escotillas
  g.rect(5, 35, 6, 4, C.calLight);
  g.rect(2, 42, 12, 1, C.tileBlue);
  g.rect(3, 44, 10, 2, C.window);
  g.rect(3, 1, 2, 1, C.gold);
  g.rect(11, 1, 2, 1, C.gold);
  g.outline(C.outline);
  g.toTexture(scene, 'autobus-arriba');
}

// Rascacielos de la Ciudad de México.
function cdmx(scene) {
  const H = 50;
  const g = pixelGrid(W, H);
  let x = 0;
  let k = 0;
  while (x < W) {
    const w = Math.min(W - x, 9 + Math.floor(hash(k, 0, 90) * 9));
    const tall = hash(k, 1, 90) < 0.25;
    const top = tall ? 4 + Math.floor(hash(k, 2, 90) * 6) : 16 + Math.floor(hash(k, 2, 90) * 20);
    const glass = hash(k, 3, 90) < 0.5;
    for (let y = top; y < H; y++)
      for (let i = 0; i < w - 1; i++) {
        let c = glass ? C.vidrio : C.concreto;
        if (i === w - 2) c = glass ? C.window : C.concretoDark;
        else if (glass ? (y - top) % 4 === 0 : i % 3 === 1 && (y - top) % 4 === 2) c = glass ? C.vidrioLight : C.window;
        g.set(x + i, y, c);
      }
    if (tall) g.rect(x + Math.floor(w / 2) - 1, top - 4, 1, 4, C.metal); // antena
    x += w;
    k++;
  }
  g.toTexture(scene, 'fondo-cdmx');
}

// Terminal del aeropuerto con su torre de control.
function airport(scene) {
  const g = pixelGrid(140, 54);
  for (let y = 28; y < 54; y++) for (let x = 0; x < 112; x++) g.set(x, y, y < 31 ? C.stone : C.concreto);
  for (let x = 0; x < 112; x++) {
    const roof = 24 + Math.round(3 * Math.sin((x / 112) * Math.PI));
    for (let y = 28 - (roof - 24); y < 28; y++) g.set(x, y, C.stoneDark);
  }
  g.rect(4, 34, 104, 14, C.vidrio);
  for (let x = 4; x < 108; x += 6) g.rect(x, 34, 1, 14, C.concretoDark);
  g.rect(4, 34, 104, 2, C.vidrioLight);
  g.rect(48, 40, 14, 14, C.window); // entrada
  // torre de control
  g.rect(118, 14, 8, 40, C.concreto);
  g.rect(124, 14, 2, 40, C.concretoDark);
  g.rect(112, 4, 20, 10, C.concreto);
  g.rect(113, 6, 18, 5, C.vidrioLight);
  g.rect(113, 6, 18, 1, C.window);
  g.rect(121, 0, 2, 4, C.metal);
  g.set(121, 0, C.red);
  g.outline(C.outline);
  g.toTexture(scene, 'aeropuerto');
}

// El avión de lado (mira a la derecha); en el aire guarda las llantas.
function plane(scene, gear) {
  const g = pixelGrid(72, 26);
  for (let y = 9; y < 19; y++)
    for (let x = 6; x < 70; x++) {
      const nose = x > 62 && Math.hypot((x - 62) / 7.5, (y - 14) / 5) > 1;
      const tail = x < 16 && y < 9 + (16 - x) * 0.5;
      if (nose || tail) continue;
      g.set(x, y, y === 16 ? C.red : y > 16 ? C.stone : C.white);
    }
  for (let y = 0; y < 11; y++) for (let x = 5; x < 18; x++) if (x - 5 > y * 0.9 && x < 9 + y) g.set(x, y, C.red); // cola
  g.rect(4, 11, 10, 2, C.stone); // estabilizador
  for (let x = 20; x < 60; x += 3) g.set(x, 12, C.window);
  g.rect(63, 11, 4, 2, C.window);
  for (let y = 16; y < 22; y++) for (let x = 28; x < 46; x++) if (x - 28 >= (y - 16) * 2 && x < 40 + (y - 16)) g.set(x, y, C.stoneDark); // ala
  g.rect(36, 19, 9, 4, C.stone); // turbina
  g.rect(44, 19, 1, 4, C.metal);
  if (gear) {
    g.rect(52, 19, 1, 4, C.metal); // tren de aterrizaje
    g.rect(51, 23, 3, 2, C.outline);
    g.rect(22, 19, 1, 4, C.metal);
    g.rect(21, 23, 3, 2, C.outline);
  }
  g.outline(C.outline);
  g.toTexture(scene, gear ? 'avion' : 'avion-vuelo');
}

function runway(scene) {
  const g = pixelGrid(W, 24);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < 24; y++) {
      let c = C.asfalto;
      if (y < 3 || y > 20) c = hash(x, y, 91) < 0.15 ? C.serranoDark : C.serrano;
      else if (y === 4 || y === 19) c = C.white;
      else if (y === 12 && x % 20 < 10) c = C.white;
      else if (hash(x, y, 92) < 0.06) c = C.asfaltoLuz;
      g.set(x, y, c);
    }
  }
  g.toTexture(scene, 'pista');
}

// Nubes sueltas en el cielo (fondo transparente).
function skyClouds(scene) {
  const H = 70;
  const g = pixelGrid(W, H);
  const puffs = [[20, 14, 9], [34, 12, 7], [82, 40, 10], [96, 37, 8], [70, 42, 6], [134, 20, 8], [146, 23, 6], [10, 56, 7], [124, 60, 6]];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (const [cx, cy, r] of puffs) {
        const dx = Math.min(Math.abs(x + 0.5 - cx), W - Math.abs(x + 0.5 - cx));
        const d = Math.hypot(dx, (y + 0.5 - cy) * 1.6);
        if (d < r) {
          g.set(x, y, y > cy + r * 0.25 ? C.nubeSombra : C.nube);
          break;
        }
      }
  g.toTexture(scene, 'nubecitas');
}

// Horizonte de la costa: mar, playa y palmeras (detrás de la pista al aterrizar).
function coastBackdrop(scene) {
  const H = 44;
  const g = pixelGrid(W, H);
  for (let x = 0; x < W; x++)
    for (let y = 10; y < H; y++) {
      let c = y < 30 ? (hash(x >> 2, y, 93) < 0.12 ? C.marLight : y < 18 ? C.marDark : C.mar) : C.arena;
      if (y === 29 || (y === 30 && hash(x >> 1, 0, 94) < 0.5)) c = C.white;
      g.set(x, y, c);
    }
  for (const px of [12, 52, 100, 138]) {
    for (let y = 18; y < 36; y++) g.set(px + Math.round((36 - y) * 0.15), y, C.trunk);
    const tx = px + 3;
    for (const [dx, dy] of [[-7, 3], [-4, -1], [0, -3], [5, -1], [8, 3]])
      for (let s = 0; s <= 8; s++) g.set(Math.round(tx + (dx * s) / 8), Math.round(17 + (dy * s) / 8 + Math.abs(dx) * (s / 8) ** 2 * 0.4), s < 6 ? C.palma : C.palmaDark);
  }
  g.toTexture(scene, 'fondo-playa');
}

// Espuma de las olas (fondo transparente).
function waves(scene) {
  const g = pixelGrid(W, 8);
  const f = (Math.PI * 2) / W;
  for (let x = 0; x < W; x++) {
    const y = Math.round(3 + 1.6 * Math.sin(f * 6 * x) + Math.sin(f * 15 * x + 1));
    g.set(x, y, C.white);
    if (Math.sin(f * 6 * x) > 0.2) g.set(x, y + 1, C.marLight);
  }
  g.toTexture(scene, 'olas');
}

function palm(scene) {
  const g = pixelGrid(30, 46);
  for (let y = 12; y < 46; y++) {
    const x = Math.round(13 + ((46 - y) / 34) ** 2 * 5);
    g.rect(x, y, 3, 1, (y >> 1) % 2 ? C.trunk : C.wood);
  }
  const top = [19, 12];
  for (const [dx, dy] of [[-12, 6], [-9, -2], [-2, -8], [6, -6], [11, 0], [12, 8]])
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const x = Math.round(top[0] + dx * t);
      const y = Math.round(top[1] + dy * t + t * t * 5);
      g.set(x, y, C.palma);
      g.set(x, y + 1, t > 0.5 ? C.palmaDark : C.palma);
    }
  g.rect(17, 13, 2, 2, C.woodDark);
  g.rect(20, 14, 2, 2, C.woodDark);
  g.outline(C.outline);
  g.toTexture(scene, 'palmera');
}

function dolphin(scene) {
  const g = pixelGrid(28, 14);
  for (let y = 0; y < 14; y++)
    for (let x = 0; x < 28; x++) {
      const dx = (x + 0.5 - 13) / 10;
      const dy = (y + 0.5 - 8) / (3.6 - Math.abs(dx) * 1.2);
      if (Math.hypot(dx, dy) > 1 || x < 4 || x > 23) continue;
      g.set(x, y, y < 7 ? C.delfinDark : y > 9 ? C.delfinLight : C.delfin);
    }
  g.rect(23, 8, 4, 2, C.delfin); // pico
  g.rect(23, 9, 4, 1, C.delfinLight);
  for (let y = 2; y < 6; y++) for (let x = 11; x < 16; x++) if (x - 11 < (6 - y) * 1.3 && x - 11 >= (5 - y)) g.set(x, y, C.delfinDark); // aleta
  g.rect(1, 5, 3, 2, C.delfinDark); // cola
  g.rect(1, 9, 3, 2, C.delfinDark);
  g.rect(3, 7, 2, 2, C.delfinDark);
  g.set(20, 7, C.outline); // ojo
  g.outline(C.outline);
  g.toTexture(scene, 'delfin');
}

function sun(scene) {
  const g = pixelGrid(20, 20);
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < 20; x++) {
      const d = Math.hypot(x + 0.5 - 10, y + 0.5 - 10);
      if (d < 8) g.set(x, y, d < 6 ? C.flowerB : C.gold);
    }
  g.toTexture(scene, 'sol');
}

// La chancla de ella (la que se llevó el mar).
function sandal(scene) {
  const g = pixelGrid(10, 6);
  g.rect(1, 3, 8, 2, C.flowerA);
  g.rect(3, 1, 4, 1, C.white);
  g.set(3, 2, C.white);
  g.set(6, 2, C.white);
  g.outline(C.outline);
  g.toTexture(scene, 'chancla');
}

export function makeOaxacaTextures(scene) {
  sandal(scene);
  busSide(scene);
  busTop(scene);
  cdmx(scene);
  airport(scene);
  plane(scene, true);
  plane(scene, false);
  runway(scene);
  skyClouds(scene);
  coastBackdrop(scene);
  waves(scene);
  palm(scene);
  dolphin(scene);
  sun(scene);
}
