// Arte del snorkel en la Isla del Coral (vista de lado, bajo el agua): el agua con rayos de luz,
// la arena del fondo, corales, rocas, algas, peces, los dos nadando con visor y snórkel,
// y lo que se encuentra en la arena.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';
import { PERSONAJES } from './characters.js';

const W = 160;
export const SURFACE_Y = 12; // línea del agua
export const FLOOR_Y = 84; // arena del fondo (arriba del cuadro de diálogo)

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// El agua: clara arriba, más honda abajo; arriba de la línea, el reflejo de la superficie.
function water(scene) {
  const g = pixelGrid(W, 144);
  const stops = [[0, '#bfe6f5'], [SURFACE_Y, '#5fb6d9'], [40, '#3f9bd0'], [70, C.mar], [110, C.marDark]];
  for (let y = 0; y < 144; y++) {
    let i = 0;
    while (i + 1 < stops.length && y >= stops[i + 1][0]) i++;
    const next = stops[i + 1];
    for (let x = 0; x < W; x++) g.set(x, y, next && y >= next[0] - 2 && (x + y) % 2 === 0 ? next[1] : stops[i][1]);
  }
  g.toTexture(scene, 'agua-fondo');
}

// Rayos de luz inclinados (transparente entre rayos).
function rays(scene) {
  const g = pixelGrid(W, 70);
  for (let y = 0; y < 70; y++)
    for (let x = 0; x < W; x++) {
      const band = (x + y * 0.5) % 40;
      if (band < 6 && hash(x, y, 140) < 0.35 - y * 0.004) g.set(x, y, '#8fd0ea');
    }
  g.toTexture(scene, 'rayos');
}

function surface(scene) {
  const g = pixelGrid(W, 6);
  const f = (Math.PI * 2) / W;
  for (let x = 0; x < W; x++) {
    const y = Math.round(2 + Math.sin(f * 8 * x) * 1.5);
    g.set(x, y, C.white);
    g.set(x, y + 1, '#bfe6f5');
  }
  g.toTexture(scene, 'superficie');
}

function sand(scene) {
  const g = pixelGrid(W, 60);
  for (let y = 0; y < 60; y++)
    for (let x = 0; x < W; x++) {
      const top = Math.round(1.5 + Math.sin((x / W) * Math.PI * 2 * 5) * 1.5);
      if (y < top) continue;
      let c = y === top ? C.white : C.arena;
      if (y > top && (y + Math.round(Math.sin(x / 6) * 2)) % 7 === 0) c = C.arenaDark; // ondas de la arena
      if (hash(x, y, 141) < 0.05) c = C.arenaDark;
      g.set(x, y, c);
    }
  g.toTexture(scene, 'arena-fondo');
}

function corals(scene) {
  // coral de ramas
  let g = pixelGrid(16, 18);
  const branch = (x0, y0, dx, len) => {
    for (let s = 0; s < len; s++) g.rect(Math.round(x0 + dx * s), y0 - s, 2, 1, s > len - 3 ? C.flowerA : C.coral);
  };
  branch(7, 17, 0, 14);
  branch(7, 12, -0.6, 8);
  branch(8, 10, 0.6, 8);
  branch(6, 15, -0.9, 6);
  branch(9, 15, 0.9, 7);
  g.outline(C.outline);
  g.toTexture(scene, 'coral-0');
  // coral cerebro
  g = pixelGrid(16, 10);
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot((x + 0.5 - 8) / 7, (y + 0.5 - 10) / 8.5);
      if (d <= 1) g.set(x, y, (x + Math.round(Math.sin(y) * 2)) % 4 === 0 ? C.planterDark : C.flowerB);
    }
  g.outline(C.outline);
  g.toTexture(scene, 'coral-1');
  // abanico de mar
  g = pixelGrid(16, 16);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot((x + 0.5 - 8) / 7.5, (y + 0.5 - 15) / 13);
      if (d <= 1 && (d > 0.92 || (x + y) % 3 === 0 || x === 8)) g.set(x, y, C.tarde3);
    }
  g.rect(7, 12, 2, 4, C.tarde2);
  g.toTexture(scene, 'coral-2');
}

function rock(scene) {
  const g = pixelGrid(20, 10);
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 20; x++) {
      const d = Math.hypot((x + 0.5 - 10) / 9.5, (y + 0.5 - 10) / 9);
      if (d <= 1) g.set(x, y, y < 4 ? C.stone : hash(x, y, 142) < 0.2 ? C.palmaDark : C.stoneDark);
    }
  g.outline(C.outline);
  g.toTexture(scene, 'roca-mar');
}

function seaweed(scene) {
  const g = pixelGrid(7, 24);
  for (let y = 0; y < 24; y++) {
    const x = Math.round(3 + Math.sin(y / 3) * 1.5);
    g.rect(x - 1, y, 2, 1, y % 5 === 0 ? C.palmaDark : C.palma);
    if (y % 6 === 2) g.set(x + 1, y, C.palma);
  }
  g.toTexture(scene, 'alga');
}

function fish(scene) {
  [[C.flowerB, C.flowerCenter], [C.flowerCenter, C.white], [C.tileBlue, C.flowerB]].forEach(([body, stripe], i) => {
    const g = pixelGrid(11, 7);
    for (let y = 0; y < 7; y++)
      for (let x = 3; x < 11; x++) if (Math.hypot((x + 0.5 - 7) / 3.8, (y + 0.5 - 3.5) / 2.6) <= 1) g.set(x, y, body);
    g.rect(6, 1, 1, 5, stripe);
    g.rect(0, 1, 2, 2, body); // cola
    g.rect(0, 4, 2, 2, body);
    g.set(2, 3, body);
    g.set(9, 3, C.outline); // ojo
    g.outline(C.outline);
    g.toTexture(scene, `pez-${i}`);
  });
}

// Nadando de lado (mira a la derecha), con visor y snórkel; dos cuadros de patada.
function swimmers(scene) {
  for (const who of ['ella', 'el'])
    for (const f of [0, 1]) {
      const p = PERSONAJES[who];
      const g = pixelGrid(24, 11);
      g.rect(7, 4, 9, 3, p.ropa); // cuerpo
      g.rect(2, 5, 6, 2, p.piel); // piernas
      if (f) g.rect(0, 3, 2, 2, p.piel);
      else g.rect(0, 7, 2, 2, p.piel);
      g.rect(16, 3, 5, 4, p.cabello); // cabeza
      g.rect(19, 5, 2, 2, p.piel);
      g.rect(19, 4, 3, 1, C.vidrioLight); // visor
      g.set(21, 5, C.vidrio);
      g.rect(17, 0, 1, 3, C.flowerB); // snórkel
      g.set(18, 0, C.flowerB);
      g.rect(20, 7, 3, 1, p.piel); // brazo
      if (who === 'ella') g.rect(12, 2, 5, 2, p.cabello); // cabello largo flotando
      g.outline(C.outline);
      g.toTexture(scene, `buceo-${who}-${f}`);
    }
}

function bubble(scene) {
  const g = pixelGrid(3, 3);
  for (const [x, y] of [[1, 0], [0, 1], [2, 1], [1, 2]]) g.set(x, y, C.white);
  g.toTexture(scene, 'burbuja');
}

function finds(scene) {
  // montoncito de arena donde se busca
  let g = pixelGrid(16, 5);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) if (Math.hypot((x + 0.5 - 8) / 8, (y + 0.5 - 5) / 4.5) <= 1) g.set(x, y, y < 2 ? C.white : C.arenaDark);
  g.toTexture(scene, 'monticulo');
  // cangrejo
  g = pixelGrid(12, 8);
  g.rect(3, 3, 6, 3, C.red);
  g.rect(1, 1, 2, 2, C.red);
  g.rect(9, 1, 2, 2, C.red);
  g.rect(2, 6, 1, 1, C.redDark);
  g.rect(9, 6, 1, 1, C.redDark);
  g.set(4, 2, C.outline);
  g.set(7, 2, C.outline);
  g.outline(C.outline);
  g.toTexture(scene, 'cangrejo');
  // estrella de mar
  g = pixelGrid(11, 11);
  for (let y = 0; y < 11; y++)
    for (let x = 0; x < 11; x++) {
      const a = Math.atan2(y + 0.5 - 5.5, x + 0.5 - 5.5);
      const r = Math.hypot(x + 0.5 - 5.5, y + 0.5 - 5.5);
      if (r < 2 + 3.4 * Math.max(0, Math.cos(5 * (a + Math.PI / 2)))) g.set(x, y, C.flowerCenter);
    }
  g.outline(C.outline);
  g.toTexture(scene, 'estrella-mar');
  // los asientos de la rueda: dos canastillas de colores
  g = pixelGrid(16, 10);
  for (const [x, c] of [[1, C.red], [9, C.tileBlue]]) {
    g.rect(x, 3, 6, 6, c);
    g.rect(x, 3, 6, 1, C.gold);
    g.rect(x + 2, 0, 2, 3, C.metal);
  }
  g.outline(C.outline);
  g.toTexture(scene, 'asientos');
}

export function makeSnorkelTextures(scene) {
  water(scene);
  rays(scene);
  surface(scene);
  sand(scene);
  corals(scene);
  rock(scene);
  seaweed(scene);
  fish(scene);
  swimmers(scene);
  bubble(scene);
  finds(scene);
}
