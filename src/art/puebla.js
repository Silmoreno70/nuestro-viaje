// Arte del final en Puebla: el tren (de lado), los volcanes, la Estrella de Puebla
// (la rueda de la fortuna gigante: aro, patas y cabinas), el carrusel y su escena.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';
import { PERSONAJES } from './characters.js';

const W = 160;
export const ESTRELLA = { R: 46, AXLE: 66, CABINAS: 12 }; // radio del aro; del eje al piso; número de cabinas

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function line(g, x0, y0, x1, y1, w, color) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = x0 + (x1 - x0) * t;
    const cy = y0 + (y1 - y0) * t;
    for (let y = Math.floor(cy - w); y <= cy + w; y++)
      for (let x = Math.floor(cx - w); x <= cx + w; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= w) g.set(x, y, color);
  }
}

const head = (g, x, y, who) => {
  const p = PERSONAJES[who];
  g.rect(x, y, 4, 4, p.piel);
  g.rect(x, y, 4, 2, p.cabello);
  if (who === 'ella') g.rect(x - 1, y, 1, 4, p.cabello);
};

// ---------- El tren ----------

function train(scene) {
  // locomotora (mira a la derecha)
  let g = pixelGrid(54, 28);
  g.rect(2, 8, 40, 14, C.red);
  g.rect(2, 8, 40, 2, C.redDark);
  g.rect(36, 4, 14, 18, C.red); // cabina del maquinista
  g.rect(36, 4, 14, 2, C.redDark);
  g.rect(39, 7, 8, 6, C.vidrioLight);
  g.rect(50, 14, 3, 8, C.metal); // defensa
  g.rect(8, 3, 5, 5, C.metal); // chimenea
  g.rect(2, 16, 34, 2, C.gold);
  for (const x of [8, 20, 32, 44]) {
    g.rect(x - 4, 21, 9, 7, C.outline);
    g.rect(x - 3, 22, 7, 5, C.metal);
    g.set(x, 24, C.gold);
  }
  g.outline(C.outline);
  g.toTexture(scene, 'tren-loco');
  // vagones de pasajeros; en uno van los dos asomándose por la ventana
  for (const nos of [false, true]) {
    g = pixelGrid(48, 28);
    g.rect(1, 6, 46, 16, C.cream);
    g.rect(1, 4, 46, 3, C.redDark);
    g.rect(1, 17, 46, 2, C.red);
    for (let k = 0; k < 4; k++) {
      g.rect(4 + k * 11, 9, 8, 6, C.vidrio);
      g.rect(4 + k * 11, 9, 8, 1, C.vidrioLight);
    }
    if (nos) {
      head(g, 17, 10, 'ella');
      head(g, 28, 10, 'el');
    }
    for (const x of [8, 18, 30, 40]) {
      g.rect(x - 4, 21, 9, 7, C.outline);
      g.rect(x - 3, 22, 7, 5, C.metal);
      g.set(x, 24, C.gold);
    }
    g.outline(C.outline);
    g.toTexture(scene, nos ? 'tren-vagon-nos' : 'tren-vagon');
  }
  // las vías: rieles y durmientes (se repite)
  g = pixelGrid(W, 10);
  g.rect(0, 0, W, 10, C.tierra);
  for (let x = 0; x < W; x += 8) g.rect(x, 3, 5, 6, C.woodDark);
  g.rect(0, 2, W, 2, C.metal);
  g.rect(0, 2, W, 1, C.white);
  for (let x = 0; x < W; x++) if (hash(x, 9, 150) < 0.3) g.set(x, 9, C.tierraDark);
  g.toTexture(scene, 'vias');
}

// El Popocatépetl (con su fumarola) y el Iztaccíhuatl, nevados; transparente arriba.
function volcanoes(scene) {
  const H = 46;
  const g = pixelGrid(W, H);
  const popo = (x) => H - Math.max(0, 40 - Math.abs(x - 46) * 0.95);
  const izta = (x) => {
    const d = x - 118;
    return H - Math.max(0, 30 - Math.abs(d) * 0.55 + (Math.abs(d) < 22 ? Math.sin((d + 22) / 7) * 3 : 0));
  };
  for (let x = 0; x < W; x++) {
    const top = Math.min(popo(x), izta(x), H - 6);
    for (let y = Math.max(0, Math.floor(top)); y < H; y++) {
      const snowLine = popo(x) <= izta(x) ? popo(x) + 9 + hash(x, 0, 151) * 3 : izta(x) + 5 + hash(x, 1, 151) * 2;
      g.set(x, y, y < snowLine ? (x % 9 < 4 ? C.white : C.nube) : y > H - 8 ? C.monte : C.monteLejos);
    }
  }
  // la fumarola del Popo
  for (const [x, y, r] of [[46, 4, 2], [49, 2, 2.5], [53, 1, 2]])
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j) <= r) g.set(x + i, y + j, C.nubeSombra);
  g.toTexture(scene, 'volcanes');
}

// Siluetas de Puebla: cúpulas de talavera y torres de iglesias.
function city(scene) {
  const H = 30;
  const g = pixelGrid(W, H);
  const buildings = [[0, 14, 18], [18, 22, 12], [30, 16, 22], [52, 10, 16], [68, 20, 26], [94, 14, 14], [108, 18, 20], [128, 12, 32]];
  for (const [x0, w, h] of buildings) {
    g.rect(x0, H - h, w, h, C.rosaDark);
    for (let y = H - h + 3; y < H - 2; y += 5) for (let x = x0 + 2; x < x0 + w - 2; x += 4) g.set(x, y, C.cream);
  }
  // cúpulas de talavera
  for (const [cx, base, r] of [[40, 10, 6], [80, 6, 7], [118, 12, 5]]) {
    for (let y = -r; y <= 0; y++)
      for (let x = -r; x <= r; x++) if (Math.hypot(x, y) <= r) g.set(cx + x, base + y, (x + y) % 3 === 0 ? C.tileBlueLight : C.tileBlue);
    g.rect(cx, base - r - 3, 1, 3, C.gold);
  }
  // torres
  for (const tx of [60, 100]) {
    g.rect(tx, 2, 5, H - 2, C.rosa);
    g.rect(tx + 1, 4, 3, 3, C.outline);
    g.rect(tx + 2, 0, 1, 2, C.gold);
  }
  g.toTexture(scene, 'fondo-puebla');
}

// ---------- La Estrella de Puebla ----------

function wheelRing(scene) {
  const S = 100;
  const c = 50;
  const R = ESTRELLA.R;
  const g = pixelGrid(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      if (r <= R + 1 && r > R - 1) g.set(x, y, C.white);
      else if (r <= R - 5 && r > R - 7) g.set(x, y, C.white);
      else if (r <= R - 1 && r > R - 5 && Math.abs(Math.sin(a * 24)) < 0.25) g.set(x, y, C.stone); // celosía entre los aros
    }
  // rayos
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI * 2) / 24;
    line(g, c + Math.cos(a) * 5, c + Math.sin(a) * 5, c + Math.cos(a) * (R - 6), c + Math.sin(a) * (R - 6), 0.45, k % 2 ? C.stone : C.white);
  }
  // el centro
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (Math.hypot(x, y) <= 5.5) g.set(c + x, c + y, Math.hypot(x, y) < 2.5 ? C.goldDark : C.stoneDark);
  // foquitos de colores sobre el aro
  const lights = [C.gold, C.flowerB, C.tileBlueLight, C.white];
  for (let k = 0; k < 36; k++) {
    const a = (k * Math.PI * 2) / 36;
    g.set(Math.floor(c + Math.cos(a) * R), Math.floor(c + Math.sin(a) * R), lights[k % lights.length]);
  }
  g.outline(C.outline);
  g.toTexture(scene, 'estrella-aro');
}

// Patas en A y la plataforma con escaleras; el eje queda en (48, 4).
function wheelLegs(scene) {
  const g = pixelGrid(96, 72);
  const ax = 48;
  const ay = 4;
  for (const fx of [12, 84]) {
    line(g, ax, ay, fx, 64, 1.8, C.stoneDark);
    line(g, ax, ay, fx, 64, 0.8, C.white);
    line(g, ax, ay, fx + (fx < ax ? 10 : -10), 64, 1.1, C.stone); // segunda pata
  }
  line(g, 26, 44, 70, 44, 0.8, C.stone);
  line(g, 20, 54, 76, 54, 0.8, C.stone);
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) <= 3.5) g.set(ax + x, ay + y, C.stoneDark);
  // plataforma de embarque
  g.rect(4, 62, 88, 10, C.concreto);
  g.rect(4, 62, 88, 2, C.white);
  g.rect(4, 70, 88, 2, C.concretoDark);
  for (let k = 0; k < 4; k++) g.rect(40 + k * 2, 64 + k * 2, 16 - k * 4, 2, k % 2 ? C.concretoDark : C.concreto); // escalera
  g.outline(C.outline);
  g.toTexture(scene, 'estrella-patas');
}

// Cabinas de vidrio; en la "nuestra" van los dos.
function cabins(scene) {
  for (const nos of [false, true]) {
    const g = pixelGrid(11, 12);
    g.rect(5, 0, 1, 2, C.metal);
    g.rect(1, 2, 9, 9, nos ? C.red : C.white);
    g.rect(2, 4, 7, 5, C.vidrio);
    g.rect(2, 4, 7, 1, C.vidrioLight);
    if (nos) {
      g.rect(3, 6, 2, 2, PERSONAJES.ella.cabello);
      g.rect(6, 6, 2, 2, PERSONAJES.el.cabello);
    }
    g.outline(C.outline);
    g.toTexture(scene, nos ? 'cabina-nos' : 'cabina');
  }
}

// ---------- El carrusel ----------

// El carrusel en el mapa (3 × 3 casillas): techo de rayas, tubos dorados y caballitos.
function carouselMap(scene) {
  for (const f of [0, 1]) {
    const g = pixelGrid(48, 52);
    // piso redondo
    for (let y = 38; y < 50; y++) for (let x = 0; x < 48; x++) if (Math.hypot((x + 0.5 - 24) / 23, (y + 0.5 - 44) / 6) <= 1) g.set(x, y, y > 45 ? C.woodDark : C.wood);
    // tubos y caballitos
    const horses = [[8, 0], [18, 1], [30, 0], [40, 1]];
    for (const [x, ph] of horses) {
      g.rect(x, 14, 1, 30, C.gold);
      const hy = 30 + ((ph + f) % 2 ? -3 : 0);
      g.rect(x - 3, hy, 7, 4, C.white);
      g.rect(x + 3, hy - 3, 2, 4, C.white);
      g.rect(x - 2, hy + 4, 1, 3, C.white);
      g.rect(x + 2, hy + 4, 1, 3, C.white);
      g.set(x, hy, C.red);
    }
    g.rect(22, 10, 4, 34, C.rosa); // poste central
    // techo de rayas en cono
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 48; x++) {
        const half = 4 + y * 1.35;
        if (Math.abs(x + 0.5 - 24) <= half) g.set(x, y, Math.floor((x - 24) / (2 + y * 0.35) + 20) % 2 ? C.red : C.white);
      }
    for (let x = 2; x < 46; x += 4) g.rect(x, 16, 3, 2, x % 8 === 2 ? C.gold : C.red); // orilla de olanes
    g.rect(23, 0, 2, 3, C.gold);
    g.outline(C.outline);
    g.toTexture(scene, `carrusel-${f}`);
  }
}

// Para la escena del carrusel: el techo (de frente), el piso y los caballitos (con o sin jinete).
function carouselScene(scene) {
  let g = pixelGrid(136, 40);
  for (let y = 0; y < 30; y++)
    for (let x = 0; x < 136; x++) {
      const half = 10 + y * 2.1;
      if (Math.abs(x + 0.5 - 68) <= half) g.set(x, y, Math.floor((x - 68) / (4 + y * 0.6) + 40) % 2 ? C.red : C.white);
    }
  for (let x = 2; x < 134; x += 6) {
    g.rect(x, 30, 6, 4, x % 12 === 2 ? C.gold : C.red);
    g.rect(x + 1, 34, 4, 2, x % 12 === 2 ? C.gold : C.red);
    g.set(x + 3, 31, C.white); // foquitos
  }
  g.rect(66, 0, 4, 4, C.gold);
  g.outline(C.outline);
  g.toTexture(scene, 'carrusel-techo');

  g = pixelGrid(136, 16);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 136; x++) if (Math.hypot((x + 0.5 - 68) / 67, (y + 0.5 - 6) / 6) <= 1 || (y >= 6 && y < 12 && x > 1 && x < 135)) g.set(x, y, y >= 8 ? C.woodDark : C.wood);
  for (let x = 6; x < 130; x += 8) g.set(x, 10, C.gold);
  g.outline(C.outline);
  g.toTexture(scene, 'carrusel-piso');

  for (const rider of [null, 'ella', 'el']) {
    g = pixelGrid(20, 22);
    const hy = 10;
    g.rect(3, hy, 12, 5, C.white); // cuerpo
    g.rect(14, hy - 5, 3, 7, C.white); // cuello
    g.rect(15, hy - 7, 5, 3, C.white); // cabeza
    g.rect(13, hy - 6, 2, 6, C.flowerB); // crin
    g.rect(1, hy, 2, 4, C.flowerB); // cola
    for (const lx of [4, 7, 11, 14]) g.rect(lx, hy + 5, 1, 4, C.white);
    g.rect(7, hy, 5, 2, C.red); // silla
    g.set(18, hy - 6, C.outline);
    if (rider) {
      const p = PERSONAJES[rider];
      g.rect(8, hy - 6, 4, 6, p.ropa);
      g.rect(8, hy - 10, 4, 4, p.piel);
      g.rect(8, hy - 11, 4, 2, p.cabello);
      if (rider === 'ella') g.rect(7, hy - 10, 1, 5, p.cabello);
      g.rect(9, hy, 2, 4, p.pantalon ?? p.ropa);
    }
    g.outline(C.outline);
    g.toTexture(scene, rider ? `caballito-${rider}` : 'caballito');
  }
}

export function makePueblaTextures(scene) {
  train(scene);
  volcanoes(scene);
  city(scene);
  wheelRing(scene);
  wheelLegs(scene);
  cabins(scene);
  carouselMap(scene);
  carouselScene(scene);
}
