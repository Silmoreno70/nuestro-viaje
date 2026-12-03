// La taza del Taller de cerámica, en grande, para la escena de TazaScene.
// Es una taza redonda: de un lado tiene un globo aerostático con la lona hecha de cuadros de colores;
// del otro, un gato que sostiene el letrero "¿Puedo ser tu novio?" con dos casillas (Sí / No).
// El asa es la cola del gato.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';

export const MUG_W = 136;
export const MUG_H = 92;

const A = 54; // medio ancho del cuerpo
const B = 40; // medio alto del cuerpo
const CY = 48;
const CX_GLOBO = 58; // lado del globo: el asa queda a la derecha
const CX_GATO = MUG_W - CX_GLOBO; // lado del gato: el asa queda a la izquierda

const inBody = (x, y, cx) => y >= 10 && Math.abs((x + 0.5 - cx) / A) ** 4 + Math.abs((y + 0.5 - CY) / B) ** 4 <= 1;
const inEllipse = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---------- El globo ----------

const GLOBO = { cx: CX_GLOBO, cy: 42, r: 22, boca: 66 };
const COLS = [36, 51, 66, 81]; // la lona se parte en 3 × 4 cuadros
const ROWS = [20, 32, 44, 56, 67];
const COLORES = ['red', 'flowerB', 'tileBlue', 'gingham', 'flowerA', 'flowerCenter'];

function inEnvelope(x, y) {
  const px = x + 0.5;
  const py = y + 0.5;
  if (py <= GLOBO.cy) return Math.hypot(px - GLOBO.cx, py - GLOBO.cy) <= GLOBO.r;
  if (py > GLOBO.boca) return false;
  const half = 5 + 17 * Math.cos(((py - GLOBO.cy) / (GLOBO.boca - GLOBO.cy)) * (Math.PI / 2));
  return Math.abs(px - GLOBO.cx) <= half;
}

function cellOf(x, y) {
  if (!inEnvelope(x, y)) return null;
  const c = COLS.findIndex((v, i) => x >= v && x < COLS[i + 1]);
  const r = ROWS.findIndex((v, i) => y >= v && y < ROWS[i + 1]);
  return c < 0 || r < 0 ? null : `${c},${r}`;
}

const CANASTA = { id: 'canasta', x0: 52, y0: 72, w: 12, h: 8, cx: 58, cy: 76, color: 'wood' };

/** Lo que se pinta: cada cuadro de la lona y la canasta. x0, y0, cx, cy son posiciones dentro de la taza. */
export const PATCHES = (() => {
  const cells = new Map();
  for (let y = 0; y < MUG_H; y++)
    for (let x = 0; x < MUG_W; x++) {
      const id = cellOf(x, y);
      if (!id) continue;
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id).push([x, y]);
    }
  const list = [...cells.entries()].map(([id, px]) => {
    const [c, r] = id.split(',').map(Number);
    const xs = px.map((p) => p[0]);
    const ys = px.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    return {
      id: `globo-${c}-${r}`,
      c,
      r,
      px,
      color: COLORES[(c + 2 * r) % COLORES.length],
      x0,
      y0,
      w: Math.max(...xs) - x0 + 1,
      h: Math.max(...ys) - y0 + 1,
      cx: Math.round(xs.reduce((a, b) => a + b, 0) / px.length),
      cy: Math.round(ys.reduce((a, b) => a + b, 0) / px.length),
    };
  });
  list.sort((a, b) => a.r - b.r || a.c - b.c);
  list.push(CANASTA);
  return list;
})();

// ---------- El letrero ----------

/** Letrero que sostiene el gato, con los renglones del mensaje y las dos casillas. */
export const SIGN = {
  x: 56,
  y: 28,
  w: 68,
  h: 44,
  centro: 90,
  renglones: [30, 39, 48],
  si: { label: { x: 59, y: 61 }, box: { x: 77, y: 60 } },
  no: { label: { x: 92, y: 61 }, box: { x: 110, y: 60 } },
};

// ---------- Dibujo ----------

function drawMug(g, cx, side) {
  // asa: la cola del gato, con rayas
  const hx = cx + side * (A - 4);
  for (let y = 0; y < MUG_H; y++)
    for (let x = 0; x < MUG_W; x++) {
      const dx = (x + 0.5 - hx) * side;
      if (dx < 0 || !inEllipse(x, y, hx, CY, 24, 20) || inEllipse(x, y, hx, CY, 14, 11)) continue;
      const ang = Math.atan2(y + 0.5 - CY, dx);
      g.set(x, y, Math.floor((ang + 4) / 0.32) % 3 === 0 ? C.catGrayDark : C.catGray);
    }
  // cuerpo redondo
  for (let y = 0; y < MUG_H; y++)
    for (let x = 0; x < MUG_W; x++) {
      if (!inBody(x, y, cx)) continue;
      const rel = (x + 0.5 - cx) / A;
      let c = C.marble;
      if (rel > 0.86) c = C.marbleDark;
      else if (rel < -0.84 && rel > -0.93) c = C.white;
      if (y + 0.5 > CY + B - 5) c = C.marbleDark;
      g.set(x, y, c);
    }
  // boca
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < MUG_W; x++) {
      if (!inEllipse(x, y, cx, 10, 36, 6)) continue;
      g.set(x, y, inEllipse(x, y, cx, 10, 32, 4) ? (y < 10 ? C.calDark : C.cal) : C.white);
    }
}

function composite(dst, src) {
  src.grid.forEach((row, y) => row.forEach((c, x) => c && dst.set(x, y, c)));
}

function disc(g, cx, cy, rx, ry, color) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (inEllipse(x, y, cx, cy, rx, ry)) g.set(x, y, color);
}

function cloud(g, x, y) {
  disc(g, x, y, 4, 2.5, C.blueWall);
  disc(g, x + 5, y - 1.5, 4, 3.2, C.blueWall);
  disc(g, x + 10, y, 4, 2.5, C.blueWall);
  for (let i = x - 3; i < x + 14; i++) g.set(i, Math.round(y + 2), C.blueWallDark);
}

// Lado del globo: la lona está dibujada a lápiz (punteado) hasta que ella la pinta.
function makeGlobeSide(scene) {
  const g = pixelGrid(MUG_W, MUG_H);
  drawMug(g, CX_GLOBO, 1);
  cloud(g, 14, 30);
  cloud(g, 84, 62);
  for (let y = 0; y < MUG_H; y++)
    for (let x = 0; x < MUG_W; x++) {
      const id = cellOf(x, y);
      if (!id) continue;
      const edge = NEIGHBORS.some(([dx, dy]) => cellOf(x + dx, y + dy) !== id);
      if (edge && (x + y) % 2 === 0) g.set(x, y, C.stoneDark);
    }
  const { x0, y0, w, h } = CANASTA;
  for (let x = x0; x < x0 + w; x++)
    for (let y = y0; y < y0 + h; y++)
      if ((x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1) && (x + y) % 2 === 0) g.set(x, y, C.stoneDark);
  for (let y = 66; y < y0; y++) {
    g.set(53, y, C.woodDark);
    g.set(62, y, C.woodDark);
  }
  g.outline(C.outline);
  g.toTexture(scene, 'taza-globo');
}

// Lado del gato: el gato sostiene el letrero con una pata y su cola se vuelve el asa.
function makeCatSide(scene) {
  const g = pixelGrid(MUG_W, MUG_H);
  drawMug(g, CX_GATO, -1);

  // la cola sale del gato y se une con el asa
  for (let x = 22; x < 34; x++) {
    for (let y = 62; y < 70; y++) g.set(x, y, x % 4 === 0 ? C.catGrayDark : C.catGray);
    if (x > 25) {
      g.set(x, 61, C.outline);
      g.set(x, 70, C.outline);
    }
  }

  const sign = pixelGrid(MUG_W, MUG_H);
  sign.rect(SIGN.x, SIGN.y, SIGN.w, SIGN.h, C.tileBase);
  sign.rect(SIGN.x, SIGN.y + SIGN.h - 2, SIGN.w, 2, C.plywood);
  sign.outline(C.outline);
  composite(g, sign);

  const cat = pixelGrid(MUG_W, MUG_H);
  disc(cat, 41, 63, 11, 12, C.catGray); // cuerpo
  disc(cat, 44, 66, 5, 7, C.white); // panza
  for (const y of [56, 60, 64]) for (let x = 31; x < 35; x++) cat.set(x, y, C.catGrayDark);
  for (let t = 0; t <= 1; t += 0.05) disc(cat, 48 + 8 * t, 55 - 7 * t, 1.8, 1.8, C.catGray); // brazo
  disc(cat, 57, 47.5, 2.4, 2.4, C.white); // pata sobre el letrero
  disc(cat, 37, 74.5, 2.2, 1.6, C.white);
  disc(cat, 45, 74.5, 2.2, 1.6, C.white);
  disc(cat, 42, 41, 9, 8, C.catGray); // cabeza
  for (let y = 27; y < 36; y++)
    for (let x = 32; x < 53; x++) {
      const k = (y - 27) / 9;
      if (Math.abs(x + 0.5 - 35.5) <= k * 3) cat.set(x, y, C.catGray);
      if (Math.abs(x + 0.5 - 48.5) <= k * 3) cat.set(x, y, C.catGray);
    }
  cat.set(35, 32, C.catPink);
  cat.set(48, 32, C.catPink);
  disc(cat, 43, 45.5, 4.5, 2.6, C.white); // hocico
  for (const [x, y] of [[40, 34], [40, 35], [42, 33], [42, 34], [44, 34], [44, 35]]) cat.set(x, y, C.catGrayDark);
  for (const [x, y] of [[39, 40], [39, 41], [46, 40], [46, 41], [42, 46], [44, 46]]) cat.set(x, y, C.outline);
  cat.set(42, 44, C.catPink);
  cat.set(43, 44, C.catPink);
  cat.outline(C.outline);
  composite(g, cat);

  g.outline(C.outline);
  g.toTexture(scene, 'taza-gato');
}

function makePatchTextures(scene) {
  for (const p of PATCHES) {
    const g = pixelGrid(p.w, p.h);
    if (p.id === 'canasta') {
      g.rect(0, 0, p.w, p.h, C.wood);
      for (let y = 1; y < p.h - 1; y++) for (let x = 1; x < p.w - 1; x++) if ((x + y) % 3 === 0) g.set(x, y, C.woodDark);
      g.rect(0, 0, p.w, 1, C.outline);
      g.rect(0, p.h - 1, p.w, 1, C.outline);
      g.rect(0, 0, 1, p.h, C.outline);
      g.rect(p.w - 1, 0, 1, p.h, C.outline);
    } else {
      const mine = new Set(p.px.map(([x, y]) => `${x},${y}`));
      for (const [x, y] of p.px) {
        const edge =
          NEIGHBORS.some(([dx, dy]) => !inEnvelope(x + dx, y + dy)) ||
          [[-1, 0], [0, -1]].some(([dx, dy]) => !mine.has(`${x + dx},${y + dy}`));
        let c = C[p.color];
        if (Math.hypot(x + 0.5 - (GLOBO.cx - 10), y + 0.5 - (GLOBO.cy - 10)) < 3) c = C.white;
        g.set(x - p.x0, y - p.y0, edge ? C.outline : c);
      }
    }
    g.toTexture(scene, p.id);
  }
}

// Casillas del letrero: vacía, pintada de "sí" (roja) y pintada de "no" (azul).
function makeBoxes(scene) {
  for (const [key, fill] of [['casilla', C.white], ['casilla-si', C.red], ['casilla-no', C.tileBlue]]) {
    const g = pixelGrid(10, 10);
    g.rect(0, 0, 10, 10, C.outline);
    g.rect(1, 1, 8, 8, fill);
    if (key !== 'casilla') {
      g.set(2, 2, C.white);
      g.set(3, 2, C.white);
      g.set(2, 3, C.white);
    }
    g.toTexture(scene, key);
  }
}

// Pincel con la punta roja.
function makeBrush(scene) {
  const g = pixelGrid(14, 14);
  for (let t = 0; t < 8; t++) {
    g.set(12 - t, 1 + t, C.wood);
    g.set(13 - t, 1 + t, C.woodDark);
  }
  g.rect(4, 8, 2, 2, C.stone);
  g.set(3, 10, C.red);
  g.set(2, 11, C.red);
  g.set(3, 11, C.redDark);
  g.set(2, 12, C.red);
  g.outline(C.outline);
  g.toTexture(scene, 'pincel');
}

/** Crea las texturas de la escena de la taza (solo la primera vez). */
export function makeMugTextures(scene) {
  if (scene.textures.exists('taza-globo')) return;
  makeGlobeSide(scene);
  makeCatSide(scene);
  makePatchTextures(scene);
  makeBoxes(scene);
  makeBrush(scene);
}
