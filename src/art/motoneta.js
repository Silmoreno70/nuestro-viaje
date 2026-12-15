// Arte del juego de la motoneta en Zicatela (vista desde arriba): la carretera junto a la playa,
// la motoneta con los dos, los coches, las conchas y la meta.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';
import { PERSONAJES } from './characters.js';

export const ROAD = { left: 28, right: 132, lanes: [41, 67, 93, 119], center: 80 };

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// Carretera de dos sentidos con arena a los lados (se repite hacia arriba cada 32).
function road(scene) {
  const g = pixelGrid(160, 32);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 160; x++) {
      let c;
      if (x < ROAD.left - 3 || x >= ROAD.right + 3) c = hash(x, y, 100) < 0.1 ? C.arenaDark : C.arena;
      else if (x < ROAD.left || x >= ROAD.right) c = C.stone;
      else {
        c = hash(x, y, 101) < 0.05 ? C.asfaltoLuz : C.asfalto;
        if ((x === 54 || x === 106) && y < 16) c = C.white;
        if (x === ROAD.center - 1 || x === ROAD.center + 1) c = C.gold;
      }
      g.set(x, y, c);
    }
  g.toTexture(scene, 'camino-playa');
}

// Palmera vista desde arriba.
function palmTop(scene) {
  const g = pixelGrid(24, 24);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.3;
    for (let s = 2; s <= 11; s++) {
      const x = Math.round(12 + Math.cos(a) * s);
      const y = Math.round(12 + Math.sin(a) * s);
      g.set(x, y, s > 8 ? C.palmaDark : C.palma);
      g.set(x + (Math.abs(Math.sin(a)) > 0.7 ? 1 : 0), y + (Math.abs(Math.sin(a)) > 0.7 ? 0 : 1), C.palmaDark);
    }
  }
  g.rect(11, 11, 3, 3, C.trunk);
  g.outline(C.outline);
  g.toTexture(scene, 'palma-arriba');
}

// Coche visto desde arriba, con el frente hacia arriba.
function car(scene, key, body, roof) {
  const g = pixelGrid(16, 26);
  g.rect(2, 1, 12, 24, body);
  g.rect(1, 5, 1, 4, C.metal); // llantas
  g.rect(14, 5, 1, 4, C.metal);
  g.rect(1, 18, 1, 4, C.metal);
  g.rect(14, 18, 1, 4, C.metal);
  g.rect(3, 6, 10, 4, C.window); // parabrisas
  g.rect(4, 6, 3, 1, C.windowLight);
  g.rect(3, 10, 10, 8, roof);
  g.rect(3, 18, 10, 3, C.window); // medallón
  g.rect(3, 1, 2, 1, C.flowerB); // faros
  g.rect(11, 1, 2, 1, C.flowerB);
  g.rect(3, 24, 2, 1, C.red); // calaveras
  g.rect(11, 24, 2, 1, C.red);
  g.outline(C.outline);
  g.toTexture(scene, key);
}

export const CAR_KEYS = ['coche-0', 'coche-1', 'coche-2', 'coche-3', 'coche-4'];

function cars(scene) {
  car(scene, 'coche-0', C.red, C.redDark);
  car(scene, 'coche-1', C.tileBlue, C.talavera);
  car(scene, 'coche-2', C.flowerB, C.planterDark);
  car(scene, 'coche-3', C.gingham, C.ginghamDark);
  car(scene, 'coche-4', C.white, C.stone);
}

// La motoneta con los dos: ella maneja y él va atrás (se ven desde arriba).
function scooter(scene) {
  const ella = PERSONAJES.ella;
  const el = PERSONAJES.el;
  const g = pixelGrid(14, 26);
  g.rect(6, 0, 2, 4, C.metal); // llanta de adelante
  g.rect(2, 4, 10, 1, C.metal); // manubrio
  g.set(1, 4, C.outline);
  g.set(12, 4, C.outline);
  g.rect(4, 5, 6, 17, C.red); // la motoneta
  g.rect(5, 5, 4, 2, C.white);
  // ella: hombros y cabeza (cabello largo hacia atrás)
  g.rect(2, 9, 10, 3, ella.ropa);
  g.rect(4, 6, 6, 5, ella.cabello);
  g.rect(5, 11, 4, 2, ella.cabello);
  g.rect(5, 6, 4, 1, ella.piel);
  // él, atrás
  g.rect(2, 16, 10, 3, el.ropa);
  g.rect(4, 13, 6, 5, el.cabello);
  g.rect(6, 22, 2, 4, C.metal); // llanta de atrás
  g.outline(C.outline);
  g.toTexture(scene, 'motoneta');
}

// Concha de abanico: costillas que se juntan en la bisagra.
const SHELL = [
  '...ddddd...',
  '.dddfdfddd.',
  'dlfdfdfdffd',
  'dffdldfdffd',
  'dffdfdfdffd',
  '.dffdddffd.',
  '..dfdddfd..',
  '...ddddd...',
  '..dfffffd..',
  '..ddddddd..',
];

function shell(scene) {
  const g = pixelGrid(11, 10);
  const col = { d: C.conchaDark, f: C.concha, l: C.conchaLight };
  SHELL.forEach((row, y) => [...row].forEach((ch, x) => col[ch] && g.set(x, y, col[ch])));
  g.toTexture(scene, 'concha');
}

// Línea de meta a cuadros, del ancho de la carretera.
function finishLine(scene) {
  const w = ROAD.right - ROAD.left;
  const g = pixelGrid(w, 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < w; x++) g.set(x, y, ((x >> 2) + (y >> 2)) % 2 ? C.outline : C.white);
  g.toTexture(scene, 'meta');
}

export function makeScooterTextures(scene) {
  road(scene);
  palmTop(scene);
  cars(scene);
  scooter(scene);
  shell(scene);
  finishLine(scene);
}
