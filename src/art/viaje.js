// Arte de los viajes: la van (de lado y vista desde arriba) y las capas del paisaje que se
// desplazan a distintas velocidades. Las capas miden 160 de ancho y se repiten sin costura.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';

const W = 160;

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// Montañas lejanas.
function mountains(scene) {
  const H = 34;
  const g = pixelGrid(W, H);
  for (let x = 0; x < W; x++) {
    const t = (x / W) * Math.PI * 2;
    const ridge = Math.round(14 - 7 * Math.sin(t * 2 + 0.6) - 4 * Math.sin(t * 5 + 1.3) - 2 * Math.sin(t * 9));
    const back = Math.round(10 - 5 * Math.sin(t * 3 + 2.2) - 3 * Math.sin(t * 7));
    for (let y = Math.max(0, back); y < H; y++) g.set(x, y, C.monteLejos);
    for (let y = Math.max(0, ridge); y < H; y++) g.set(x, y, y === ridge ? C.monteLuz : C.monte);
  }
  g.toTexture(scene, 'fondo-montes');
}

// Fachadas de la ciudad.
function city(scene) {
  const H = 50;
  const g = pixelGrid(W, H);
  const widths = [24, 20, 28, 18, 26, 22, 22];
  const heights = [30, 38, 26, 44, 32, 36, 28];
  const colors = [C.cream, C.rosa, C.wall, C.cal, C.wallTrim, C.rosaLight, C.creamDark];
  let x0 = 0;
  widths.forEach((w, i) => {
    const top = H - heights[i];
    g.rect(x0, top, w, H - top, colors[i]);
    g.rect(x0, top, w, 2, i % 2 ? C.roof : C.baseboard);
    g.rect(x0 + w - 1, top, 1, H - top, C.creamDark);
    for (let wy = top + 5; wy < H - 10; wy += 9)
      for (let wx = x0 + 4; wx < x0 + w - 5; wx += 7) {
        g.rect(wx, wy, 3, 5, C.window);
        g.rect(wx, wy, 3, 1, C.windowLight);
      }
    if (i % 2 === 0) g.rect(x0 + Math.floor(w / 2) - 2, H - 8, 5, 8, C.door);
    x0 += w;
  });
  // cúpula de una iglesia
  for (let y = 0; y < 8; y++)
    for (let x = 76; x < 92; x++) if (Math.hypot(x - 83.5, (y - 8) * 1.6) < 8) g.set(x, y + H - 44 - 6, C.tileBlue);
  g.rect(83, H - 44 - 9, 1, 3, C.gold);
  g.toTexture(scene, 'fondo-ciudad');
}

// Lomas con pinos para la Sierra.
function forest(scene) {
  const H = 50;
  const g = pixelGrid(W, H);
  for (let x = 0; x < W; x++) {
    const t = (x / W) * Math.PI * 2;
    const hill = Math.round(30 - 5 * Math.sin(t * 2 + 1) - 3 * Math.sin(t * 5));
    for (let y = hill; y < H; y++) g.set(x, y, hash(x, y, 3) < 0.08 ? C.grassDark : C.tree);
  }
  const pine = (cx, base, h) => {
    for (let y = 0; y < h; y++) {
      const half = Math.floor(((y % 6) + y / 3) * 0.55) + 1;
      for (let dx = -half; dx <= half; dx++)
        for (const off of [0, -W, W]) {
          const x = cx + dx + off;
          if (x >= 0 && x < W) g.set(x, base - h + y, dx > half / 2 ? C.treeDark : dx < -half / 2 ? C.treeLight : C.tree);
        }
    }
    for (const off of [0, -W, W]) {
      const x = cx + off;
      if (x >= 0 && x < W) g.rect(x, base, 1, 3, C.trunk);
    }
  };
  for (let i = 0; i < 14; i++) {
    const cx = Math.floor(i * 11.4 + hash(i, 0, 4) * 6);
    const base = 34 + Math.floor(hash(i, 1, 4) * 12);
    pine(cx, base, 14 + Math.floor(hash(i, 2, 4) * 18));
  }
  g.toTexture(scene, 'fondo-bosque');
}

function strips(scene) {
  // banqueta de cantera con guarnición
  let g = pixelGrid(16, 6);
  g.rect(0, 0, 16, 4, C.path);
  g.rect(7, 0, 1, 4, C.pathDark);
  g.rect(15, 0, 1, 4, C.pathDark);
  g.rect(0, 4, 16, 2, C.stoneDark);
  g.toTexture(scene, 'banqueta');
  // orilla de pasto y tierra
  g = pixelGrid(16, 6);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 16; x++) g.set(x, y, y > 3 ? C.soil : hash(x, y, 5) < 0.2 ? C.grassDark : C.grass);
  g.toTexture(scene, 'orilla');
  // carretera
  g = pixelGrid(32, 22);
  for (let y = 0; y < 22; y++) for (let x = 0; x < 32; x++) g.set(x, y, hash(x, y, 6) < 0.06 ? C.asfaltoLuz : C.asfalto);
  g.rect(0, 1, 32, 1, C.white);
  g.rect(0, 10, 14, 2, C.flowerB);
  g.rect(0, 20, 32, 1, C.white);
  g.toTexture(scene, 'carretera');
  // pasto de enfrente con cerca de madera
  g = pixelGrid(32, 46);
  for (let y = 0; y < 46; y++)
    for (let x = 0; x < 32; x++) {
      const r = hash(x, y, 7);
      g.set(x, y, r < 0.08 ? C.grassDark : r > 0.97 ? C.grassLight : C.grass);
    }
  g.rect(0, 6, 32, 2, C.wood);
  g.rect(0, 13, 32, 2, C.wood);
  g.rect(4, 2, 3, 16, C.woodDark);
  g.rect(5, 2, 1, 16, C.wood);
  for (const [x, y, c] of [[14, 24, C.flowerA], [24, 32, C.flowerB], [8, 38, C.flowerC], [27, 22, C.flowerA]]) {
    g.rect(x, y, 2, 2, c);
    g.set(x, y + 2, C.grassDark);
  }
  g.toTexture(scene, 'pasto-frente');
}

// La van de lado (mira a la derecha). Las llantas van aparte para que giren.
function vanSide(scene) {
  const g = pixelGrid(62, 28);
  for (let y = 2; y < 23; y++)
    for (let x = 2; x < 60; x++) {
      if (x > 50 && x - 50 > (y - 2) * 1.3 && y < 10) continue; // parabrisas inclinado
      if ((x < 4 || x > 57) && y < 4) continue; // esquinas redondeadas
      let c = C.white;
      if (y >= 15 && y <= 16) c = C.tileBlue;
      else if (y >= 19) c = C.stone;
      g.set(x, y, c);
    }
  // ventanas
  for (const wx of [6, 17, 28, 39]) {
    g.rect(wx, 5, 9, 7, C.window);
    g.rect(wx, 5, 3, 2, C.windowLight);
  }
  for (let y = 4; y < 12; y++)
    for (let x = 50; x < 59; x++) if (g.has(x, y) && x - 50 <= (y - 2) * 1.3 + 1 && x < 57) g.set(x, y, C.windowLight);
  g.rect(37, 4, 1, 15, C.stoneDark); // línea de la puerta
  g.rect(33, 13, 3, 1, C.metal);
  g.rect(58, 13, 2, 2, C.gold);
  g.rect(2, 13, 2, 2, C.red);
  // huecos de las llantas
  for (const cx of [15, 47])
    for (let y = 16; y < 24; y++) for (let x = cx - 7; x <= cx + 7; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - 23) < 7) g.set(x, y, null);
  g.outline(C.outline);
  g.toTexture(scene, 'van-lado');
}

function wheels(scene) {
  for (const f of [0, 1]) {
    const g = pixelGrid(12, 12);
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 12; x++) {
        const d = Math.hypot(x + 0.5 - 6, y + 0.5 - 6);
        if (d <= 5.5) g.set(x, y, d > 3.4 ? C.metal : C.stone);
      }
    const spokes = f ? [[0, 0], [-2, 0], [2, 0], [0, -2], [0, 2]] : [[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1], [-2, -2], [2, 2], [-2, 2], [2, -2]];
    for (const [dx, dy] of spokes) g.set(5 + dx + (dx > 0 ? 1 : 0), 5 + dy + (dy > 0 ? 1 : 0), C.stoneDark);
    g.toTexture(scene, `llanta-${f}`);
  }
}

// La van estacionada, vista desde arriba (1 casilla de ancho, 2 de largo; el frente arriba).
function vanTop(scene) {
  const g = pixelGrid(16, 32);
  g.rect(2, 2, 12, 28, C.white);
  g.rect(1, 6, 1, 3, C.white); // espejos
  g.rect(14, 6, 1, 3, C.white);
  g.rect(3, 4, 10, 4, C.window);
  g.rect(3, 4, 4, 1, C.windowLight);
  g.rect(3, 9, 10, 1, C.stone);
  g.rect(4, 12, 8, 13, C.calLight);
  for (const y of [13, 17, 21]) g.rect(5, y, 6, 1, C.stoneDark); // parrilla del techo
  g.rect(2, 26, 12, 1, C.tileBlue);
  g.rect(3, 27, 10, 2, C.window);
  g.rect(3, 2, 2, 1, C.gold);
  g.rect(11, 2, 2, 1, C.gold);
  g.outline(C.outline);
  g.toTexture(scene, 'van-arriba');
}

export function makeTripTextures(scene) {
  mountains(scene);
  city(scene);
  forest(scene);
  strips(scene);
  vanSide(scene);
  wheels(scene);
  vanTop(scene);
  makeCurvesTexture(scene);
}

// ---------- La carretera de curvas de la Sierra (vista desde arriba) ----------

/** Camino en zigzag de abajo hacia arriba. at(u) da el punto del camino para u entre 0 y 1. */
export const CURVAS = {
  w: W,
  h: 480,
  at(u) {
    return { x: 80 + 46 * Math.sin(u * Math.PI * 7), y: 452 - u * 392 };
  },
};

export function makeCurvesTexture(scene) {
  const { w, h } = CURVAS;
  const g = pixelGrid(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const r = hash(x, y, 8);
      g.set(x, y, r < 0.1 ? C.grassDark : r > 0.97 ? C.grassLight : C.grass);
    }
  const samples = Array.from({ length: 1400 }, (_, i) => CURVAS.at(i / 1399));
  const stamp = (cx, cy, rad, color) => {
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
      for (let x = Math.floor(cx - rad); x <= cx + rad; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= rad) g.set(x, y, color);
  };
  // claro de tierra al final, donde está el letrero
  const end = CURVAS.at(1);
  stamp(end.x, end.y - 8, 22, C.pathDark);
  stamp(end.x, end.y - 8, 20, C.path);
  for (const p of samples) stamp(p.x, p.y, 12, C.soil);
  for (const p of samples) stamp(p.x, p.y, 10, C.asfalto);
  samples.forEach((p, i) => {
    if (Math.floor(i / 12) % 2 === 0) g.set(Math.floor(p.x), Math.floor(p.y), C.flowerB);
  });
  // pinos vistos desde arriba, lejos del camino
  for (let i = 0; i < 260; i++) {
    const x = hash(i, 1, 9) * w;
    const y = hash(i, 2, 9) * h;
    const r = 4 + Math.floor(hash(i, 3, 9) * 4);
    if (samples.some((p) => Math.hypot(p.x - x, p.y - y) < r + 14)) continue;
    if (Math.hypot(end.x - x, end.y - 8 - y) < r + 24) continue;
    stamp(x + 2, y + 2, r, C.hedgeDark);
    stamp(x, y, r, C.treeDark);
    stamp(x, y, r - 1.2, C.tree);
    stamp(x - r / 3, y - r / 3, r / 3, C.treeLight);
  }
  g.toTexture(scene, 'curvas');
}
