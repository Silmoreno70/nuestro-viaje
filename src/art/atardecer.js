// Arte del paseo en motoneta al atardecer por la costera de Zicatela (vista de lado) y del
// regreso al avión: cielo naranja y morado, sol que se mete en el mar, palmeras a contraluz,
// la carretera y la motoneta con los dos. Las capas miden 160 de ancho y se repiten sin costura.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';
import { PERSONAJES } from './characters.js';

const W = 160;
const TAU = Math.PI * 2;

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// Cielo en franjas, con el paso de un color a otro en tablero de ajedrez (144 de alto).
function sky(scene) {
  const stops = [[0, C.tarde1], [12, C.tarde2], [24, C.tarde3], [36, C.tarde4], [46, C.tarde5], [54, C.tarde6]];
  const g = pixelGrid(W, 144);
  for (let y = 0; y < 144; y++) {
    let i = 0;
    while (i + 1 < stops.length && y >= stops[i + 1][0]) i++;
    const next = stops[i + 1];
    for (let x = 0; x < W; x++) g.set(x, y, next && y >= next[0] - 2 && (x + y) % 2 === 0 ? next[1] : stops[i][1]);
  }
  g.toTexture(scene, 'cielo-tarde');
}

// Nubes alargadas, iluminadas por abajo (fondo transparente).
function clouds(scene) {
  const g = pixelGrid(W, 40);
  for (const [cx, y, len] of [[30, 6, 34], [104, 12, 46], [62, 22, 26], [140, 26, 30], [12, 32, 22]])
    for (let k = -len / 2; k < len / 2; k++) {
      const x = (((Math.round(cx + k)) % W) + W) % W;
      const edge = Math.abs(k) > len / 2 - 4;
      g.set(x, y, C.tarde3);
      if (!edge) g.set(x, y + 1, C.tarde6);
      if (Math.abs(k) < len / 4) g.set(x, y - 1, C.tarde3);
    }
  g.toTexture(scene, 'nubes-tarde');
}

function sunset(scene) {
  const g = pixelGrid(28, 28);
  for (let y = 0; y < 28; y++)
    for (let x = 0; x < 28; x++) {
      const d = Math.hypot(x + 0.5 - 14, y + 0.5 - 14);
      if (d > 12.5) continue;
      if (y > 16 && (y - 17) % 3 === 2) continue; // rayitas del sol de atardecer
      g.set(x, y, d > 10 ? C.solTardeDark : C.solTarde);
    }
  g.toTexture(scene, 'sol-tarde');
}

// Cerros lejanos en el horizonte.
function hills(scene) {
  const g = pixelGrid(W, 14);
  for (let x = 0; x < W; x++) {
    const h = Math.round(5 + 3 * Math.sin((TAU * 2 * x) / W) + 2 * Math.sin((TAU * 5 * x) / W + 1) + (x > 20 && x < 70 ? 3 : 0));
    for (let y = 14 - h; y < 14; y++) g.set(x, y, y === 14 - h ? C.cerroTardeLuz : C.cerroTarde);
  }
  g.toTexture(scene, 'cerros-tarde');
}

// El mar con destellos del cielo.
function sea(scene) {
  const g = pixelGrid(W, 26);
  for (let y = 0; y < 26; y++)
    for (let x = 0; x < W; x++) {
      let c = y < 3 ? C.marTardeRosa : y > 18 ? C.marTardeDark : C.marTarde;
      const r = hash(x >> 2, y, 120);
      if (y % 2 === 0 && r < 0.12) c = y < 10 ? C.marTardeLuz : C.marTardeRosa;
      g.set(x, y, c);
    }
  g.toTexture(scene, 'mar-tarde');
}

// El reflejo del sol en el agua: rayitas que se achican hacia abajo.
function glow(scene) {
  const g = pixelGrid(16, 26);
  for (let y = 0; y < 26; y += 2) {
    const w = Math.max(2, Math.round(12 - y * 0.35 + (hash(0, y, 121) - 0.5) * 4));
    const x0 = Math.round(8 - w / 2 + (hash(1, y, 122) - 0.5) * 3);
    g.rect(x0, y, w, 1, y < 8 ? C.solTarde : C.marTardeLuz);
  }
  g.toTexture(scene, 'reflejo');
}

function beach(scene) {
  const g = pixelGrid(W, 12);
  for (let x = 0; x < W; x++) {
    const foam = Math.round(1 + Math.sin((TAU * 4 * x) / W) + 0.6 * Math.sin((TAU * 11 * x) / W));
    for (let y = 0; y < 12; y++) {
      if (y < foam) continue;
      let c = y <= foam + 1 ? C.espumaTarde : hash(x, y, 123) < 0.12 ? C.arenaTardeDark : C.arenaTarde;
      g.set(x, y, c);
    }
  }
  g.toTexture(scene, 'playa-tarde');
}

// Palmeras a contraluz (fondo transparente, la base abajo).
function palms(scene) {
  const H = 56;
  const g = pixelGrid(W, H);
  for (const [px, h, lean] of [[18, 46, 6], [32, 34, -3], [84, 50, -7], [128, 40, 5]]) {
    let tx = px;
    for (let y = H - 1; y > H - h; y--) {
      const t = (H - y) / h;
      tx = Math.round(px + lean * t * t);
      g.rect(tx, y, 2, 1, C.silueta);
    }
    const ty = H - h;
    for (const [dx, dy] of [[-12, 4], [-9, -3], [-2, -7], [5, -5], [11, -1], [12, 7], [-6, 8]])
      for (let s = 0; s <= 12; s++) {
        const t = s / 12;
        g.set(Math.round(tx + 1 + dx * t), Math.round(ty + dy * t + t * t * 6), C.silueta);
        if (s % 3 === 1) g.set(Math.round(tx + 1 + dx * t), Math.round(ty + dy * t + t * t * 6) + 1, C.silueta);
      }
  }
  // matorrales al pie de las palmeras
  for (let x = 0; x < W; x++) {
    const h = Math.max(0, Math.round(2 + 2 * Math.sin((TAU * 7 * x) / W) + Math.sin((TAU * 13 * x) / W)));
    for (let y = H - h; y < H; y++) g.set(x, y, C.silueta);
  }
  g.toTexture(scene, 'palmas-tarde');
}

// Bardita entre la playa y la carretera.
function wall(scene) {
  const g = pixelGrid(W, 6);
  for (let x = 0; x < W; x++)
    for (let y = 0; y < 6; y++) g.set(x, y, y === 0 ? C.bardaTardeLuz : x % 20 === 0 ? C.silueta : C.bardaTarde);
  g.toTexture(scene, 'barda-tarde');
}

function road(scene) {
  const g = pixelGrid(W, 18);
  for (let x = 0; x < W; x++)
    for (let y = 0; y < 18; y++) {
      let c = hash(x, y, 124) < 0.06 ? C.asfaltoTardeLuz : C.asfaltoTarde;
      if (y === 0) c = C.bardaTarde;
      else if (y === 8 && x % 20 < 10) c = C.rayaTarde;
      else if (y === 16) c = C.bardaTardeLuz;
      g.set(x, y, c);
    }
  g.toTexture(scene, 'carretera-tarde');
}

// Matas y pasto a contraluz en primer plano (arriba transparente).
function brush(scene) {
  const H = 28;
  const g = pixelGrid(W, H);
  for (let x = 0; x < W; x++) {
    let h = Math.round(16 + 5 * Math.sin((TAU * 3 * x) / W) + 3 * Math.sin((TAU * 8 * x) / W + 2));
    if (hash(x, 0, 125) < 0.18) h += 3; // hierbitas
    for (let y = H - h; y < H; y++) g.set(x, y, C.silueta);
  }
  g.toTexture(scene, 'matas-tarde');
}

function stars(scene) {
  const g = pixelGrid(W, 60);
  for (let y = 0; y < 44; y++)
    for (let x = 0; x < W; x++) if (hash(x, y, 126) < 0.012) g.set(x, y, hash(x, y, 127) < 0.3 ? C.solTarde : C.white);
  g.toTexture(scene, 'estrellas');
}

// Gaviota a contraluz, con las alas arriba y abajo.
function gulls(scene) {
  const frames = [['d.....d', '.d...d.', '..ddd..'], ['..ddd..', '.d...d.', 'd.....d']];
  frames.forEach((rows, i) => {
    const g = pixelGrid(7, 3);
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch === 'd' && g.set(x, y, C.silueta)));
    g.toTexture(scene, `gaviota-${i}`);
  });
}

// La motoneta de lado (mira a la derecha): ella maneja y él va atrás abrazándola.
// Dos cuadros: los rayos de las llantas y el cabello de ella con el viento.
function scooterSide(scene, frame) {
  const ella = PERSONAJES.ella;
  const el = PERSONAJES.el;
  const g = pixelGrid(32, 28);
  const R = 3.5;
  // carrocería trasera (cofre redondo)
  for (let y = 14; y < 22; y++)
    for (let x = 3; x < 17; x++)
      if (((x + 0.5 - 9.5) / 7) ** 2 + ((y + 0.5 - 19.5) / 5) ** 2 <= 1) g.set(x, y, y >= 20 ? C.redDark : C.red);
  g.rect(5, 17, 9, 1, C.white);
  g.set(3, 17, C.flowerA); // calavera
  g.rect(14, 19, 8, 2, C.red); // piso
  g.rect(14, 21, 8, 1, C.redDark);
  // escudo y dirección, un poco inclinados hacia adelante
  for (let y = 9; y < 21; y++) {
    const x0 = 21 + Math.round((20 - y) * 0.15);
    g.rect(x0, y, 3, 1, y < 11 ? C.redDark : C.red);
  }
  for (let x = 22; x < 29; x++) g.set(x, 18 + (x < 24 || x > 27 ? 1 : 0), C.red); // salpicadera
  g.rect(22, 8, 4, 1, C.metal); // manubrio
  g.rect(25, 10, 2, 2, C.solTarde); // faro
  g.rect(4, 13, 12, 2, C.silueta); // asiento

  // él, atrás
  g.rect(6, 0, 5, 1, el.cabello);
  g.rect(6, 1, 3, 1, el.cabello);
  g.rect(9, 1, 2, 4, el.piel);
  g.rect(6, 2, 2, 2, el.cabello);
  g.rect(8, 2, 1, 3, el.piel);
  g.rect(7, 4, 1, 1, el.piel);
  g.set(10, 2, C.outline);
  g.rect(6, 5, 4, 7, el.ropa);
  g.set(10, 7, el.ropa);
  g.set(11, 8, el.ropa);
  g.set(12, 9, el.piel); // la abraza
  g.rect(7, 11, 6, 2, el.pantalon);
  g.rect(12, 13, 2, 5, el.pantalon);
  g.rect(12, 18, 3, 1, el.zapatos);

  // ella, adelante
  g.rect(13, 2, 5, 1, ella.cabello);
  g.rect(13, 3, 3, 3, ella.cabello);
  g.rect(16, 3, 2, 3, ella.piel);
  g.rect(15, 6, 2, 1, ella.piel);
  g.set(17, 4, C.outline);
  g.rect(12, 4, 1, 5, ella.cabello); // cabello largo
  if (frame) {
    g.set(11, 4, ella.cabello);
    g.set(11, 5, ella.cabello);
  } else {
    g.set(11, 6, ella.cabello);
    g.set(11, 7, ella.cabello);
  }
  g.rect(13, 7, 4, 5, ella.ropa);
  g.set(17, 8, ella.ropa);
  g.rect(18, 8, 4, 1, ella.piel); // brazos al manubrio
  g.rect(14, 12, 6, 2, ella.pantalon);
  g.rect(18, 14, 2, 4, ella.pantalon);
  g.rect(18, 18, 3, 1, ella.zapatos);

  // llantas
  for (const cx of [8, 25])
    for (let y = 19; y < 28; y++)
      for (let x = cx - 5; x < cx + 5; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 23.5);
        if (d <= R) g.set(x, y, d > 2 ? C.outline : C.metal);
      }
  for (const cx of [8, 25]) {
    const [a, b] = frame ? [[-1, -1], [0, 0]] : [[0, -1], [-1, 0]];
    g.set(cx + a[0], 23 + a[1] + 1, C.outline);
    g.set(cx + b[0], 23 + b[1] + 1, C.metal);
  }
  g.outline(C.outline);
  g.toTexture(scene, `motoneta-lado-${frame}`);
}

export function makeSunsetTextures(scene) {
  sky(scene);
  clouds(scene);
  sunset(scene);
  hills(scene);
  sea(scene);
  glow(scene);
  beach(scene);
  palms(scene);
  wall(scene);
  road(scene);
  brush(scene);
  stars(scene);
  gulls(scene);
  scooterSide(scene, 0);
  scooterSide(scene, 1);
}
