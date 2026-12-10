// Arte provisional generado con código (no hay archivos de imagen todavía).
// Cuando haya un tileset real (de itch.io, PixelLab, etc.) basta con cargar el PNG
// con la clave 'tiles' y respetar el mismo orden de TILE_NAMES.
import { C } from './palette.js';
import { PERSONAJES, VIEWS, characterRows, characterPalette, validateCharacterArt } from './characters.js';

export const TILE = 16;

export const TILE_NAMES = [
  'grass',
  'flowers',
  'path',
  'street',
  'tree',
  'bench',
  'lamp',
  'roof',
  'wall',
  'window',
  'door',
  'floor',
  'carpet',
  'innerWall',
  'calendarWall',
  'frameWall',
  'case',
  'mat',
  'hedge',
  'hedgeEdge',
  'planter',
  'plaza',
  'inlay',
  'medallion',
  'whiteWall',
  'ivyWall',
  'archFloor',
  'barro',
  'potBush',
  'creamWall',
  'creamWindow',
  'museumDoor',
  'roofInner',
  'wallTop',
  'flowerPot',
  'fern',
  'tableH',
  'tableHSeat',
  'tableV',
  'tableVL',
  'tableVR',
  'chair',
  'pinkWall',
  'pinkWindow',
  'tallerDoor',
  'nicheWall',
  'talavera',
  'workshopFloor',
  'blueWall',
  'blueShelf',
  'pegRack',
  'counter',
  'counterCase',
  'checkTable',
  'greenChair',
  'whiteTable',
  'stool',
  'plywood',
  'monstera',
  'archL',
  'archR',
  // Sierra de Querétaro (sus letras están en la "leyenda" del lugar)
  'serrano',
  'tierra',
  'escalon',
  'maguey',
  'matorral',
  'matorralPaso',
  'roca',
  'encino',
  'nubes',
  'borde',
];

/** Letra del mapa → casilla. Se usa en los archivos de src/places/*.json */
export const LEGEND = {
  '.': 'grass',
  '*': 'flowers',
  P: 'path',
  S: 'street',
  T: 'tree',
  B: 'bench',
  L: 'lamp',
  R: 'roof',
  W: 'wall',
  V: 'window',
  D: 'door',
  f: 'floor',
  r: 'carpet',
  w: 'innerWall',
  c: 'calendarWall',
  k: 'frameWall',
  x: 'case',
  e: 'mat',
  H: 'hedge', // el borde con troncos se pone solo donde el seto termina
  J: 'planter',
  A: 'plaza',
  G: 'inlay',
  O: 'medallion',
  m: 'whiteWall',
  y: 'ivyWall',
  u: 'archFloor',
  b: 'barro',
  M: 'potBush',
  Q: 'creamWall',
  K: 'creamWindow',
  U: 'museumDoor',
  Y: 'wallTop', // muro visto desde arriba (paredes entre cuartos y pasillos)
  F: 'flowerPot',
  Z: 'fern',
  N: 'tableH', // mesa horizontal con mantel
  E: 'tableV', // mesa vertical; dos E juntas forman una mesa ancha
  h: 'chair',
  // Taller de cerámica
  q: 'pinkWall',
  v: 'pinkWindow', // ventana con marco verde y cortinas
  X: 'tallerDoor',
  n: 'nicheWall', // nichos con piezas blancas
  t: 'talavera', // piso de mosaico
  o: 'workshopFloor',
  z: 'blueWall',
  j: 'blueShelf', // repisas con piezas
  I: 'pegRack', // perchero de rombos
  C: 'counter', // la barra
  d: 'counterCase', // barra con vitrina
  a: 'checkTable', // mesa con mantel de cuadritos
  s: 'greenChair',
  l: 'whiteTable', // mesa larga del taller
  i: 'stool',
  p: 'plywood', // mesa de triplay
  g: 'monstera',
  '(': 'archL', // arco entre el café y el taller (siempre en pareja: "()")
  ')': 'archR',
};

export const SOLID = new Set([
  'tree',
  'bench',
  'lamp',
  'roof',
  'wall',
  'window',
  'innerWall',
  'calendarWall',
  'frameWall',
  'case',
  'roofInner',
  'hedge',
  'hedgeEdge',
  'planter',
  'whiteWall',
  'ivyWall',
  'potBush',
  'creamWall',
  'creamWindow',
  'wallTop',
  'flowerPot',
  'fern',
  'tableH',
  'tableHSeat',
  'tableV',
  'tableVL',
  'tableVR',
  'chair',
  'pinkWall',
  'pinkWindow',
  'nicheWall',
  'blueWall',
  'blueShelf',
  'pegRack',
  'counter',
  'counterCase',
  'checkTable',
  'greenChair',
  'whiteTable',
  'stool',
  'plywood',
  'monstera',
  'maguey',
  'matorral',
  'roca',
  'encino',
  'nubes',
  'borde',
]);

export const tileIndex = (name) => Math.max(0, TILE_NAMES.indexOf(name));

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function painter(ctx, ox = 0, oy = 0) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, w, h);
  };
}

function speckle(p, base, dark, chance, seed) {
  p(0, 0, 16, 16, base);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) if (hash(x, y, seed) < chance) p(x, y, 1, 1, dark);
}

const DRAW = {
  grass(p) {
    p(0, 0, 16, 16, C.grass);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = hash(x, y, 1);
        if (r < 0.05) p(x, y, 1, 1, C.grassDark);
        else if (r > 0.96) p(x, y, 1, 1, C.grassLight);
      }
    for (const [x, y] of [
      [3, 4],
      [11, 9],
      [6, 12],
    ]) {
      p(x, y, 1, 1, C.grassDark);
      p(x + 2, y, 1, 1, C.grassDark);
      p(x + 1, y + 1, 1, 1, C.grassDark);
    }
  },

  flowers(p) {
    DRAW.grass(p);
    const flower = (x, y, c) => {
      p(x, y - 1, 1, 1, c);
      p(x - 1, y, 1, 1, c);
      p(x + 1, y, 1, 1, c);
      p(x, y + 1, 1, 1, c);
      p(x, y, 1, 1, C.flowerCenter);
    };
    flower(4, 4, C.flowerA);
    flower(11, 6, C.flowerB);
    flower(6, 11, C.flowerC);
    flower(13, 13, C.flowerA);
  },

  path(p) {
    speckle(p, C.path, C.pathDark, 0.06, 2);
    p(0, 7, 16, 1, C.pathLine);
    p(0, 15, 16, 1, C.pathLine);
    p(7, 0, 1, 7, C.pathLine);
    p(15, 8, 1, 7, C.pathLine);
  },

  street(p) {
    p(0, 0, 16, 16, C.streetDark);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        const x = (c * 4 + (r % 2) * 2) % 16;
        const y = r * 4;
        const w = Math.min(3, 16 - x);
        p(x, y, w, 3, C.street);
        if (w < 3) p(0, y, 3 - w, 3, C.street);
        p(x, y, 1, 1, C.streetLight);
      }
  },

  tree(p) {
    DRAW.grass(p);
    p(3, 14, 10, 2, C.grassDark);
    p(7, 11, 2, 4, C.trunk);
    for (let y = 0; y < 13; y++)
      for (let x = 0; x < 16; x++) {
        const dx = x - 7.5;
        const dy = y - 6;
        const d = Math.sqrt(dx * dx + dy * dy * 1.1);
        if (d >= 7.2) continue;
        let c = C.tree;
        if (d > 6.2) c = C.treeDark;
        else if (dx + dy < -4 && hash(x, y, 3) > 0.3) c = C.treeLight;
        else if (hash(x, y, 4) < 0.12) c = C.treeDark;
        p(x, y, 1, 1, c);
      }
  },

  // Banca de hierro forjado, como las del jardín.
  bench(p) {
    DRAW.path(p);
    p(1, 13, 14, 2, C.pathDark);
    p(2, 3, 12, 1, C.iron);
    for (let x = 2; x < 14; x += 2) p(x, 4, 1, 3, C.iron);
    p(2, 7, 12, 1, C.iron);
    p(2, 8, 12, 3, C.ironLight);
    p(2, 9, 12, 1, C.iron);
    p(2, 11, 12, 1, C.iron);
    p(2, 12, 1, 3, C.iron);
    p(13, 12, 1, 3, C.iron);
    p(1, 3, 1, 9, C.iron);
    p(14, 3, 1, 9, C.iron);
  },

  // Farol de poste oscuro con linterna.
  lamp(p) {
    DRAW.path(p);
    p(5, 14, 6, 2, C.pathDark);
    p(7, 6, 2, 9, C.iron);
    p(6, 13, 4, 2, C.iron);
    p(5, 0, 6, 1, C.iron);
    p(5, 1, 1, 4, C.iron);
    p(10, 1, 1, 4, C.iron);
    p(6, 1, 4, 4, C.windowLight);
    p(7, 2, 1, 1, C.white);
    p(5, 5, 6, 1, C.iron);
  },

  roof(p) {
    p(0, 0, 16, 16, C.roof);
    for (let y = 0; y < 16; y += 4) {
      p(0, y + 3, 16, 1, C.roofDark);
      for (let x = (y / 4) % 2 ? 2 : 6; x < 16; x += 8) p(x, y, 1, 3, C.roofDark);
    }
    p(0, 14, 16, 2, C.wallDark);
  },

  // Lo alto de un muro grueso de la casona, visto desde arriba.
  wallTop(p) {
    speckle(p, C.calDark, C.columnDark, 0.05, 50);
    p(0, 0, 16, 1, C.cal);
    p(0, 15, 16, 1, C.columnDark);
  },

  // Maceta de barro con geranios.
  flowerPot(p) {
    DRAW.barro(p);
    p(3, 14, 10, 2, C.barroDark);
    p(4, 10, 8, 5, C.pot);
    p(3, 9, 10, 2, C.potLight);
    p(3, 3, 10, 7, C.hedgeDark);
    p(4, 2, 8, 7, C.hedge);
    for (const [x, y, c] of [
      [5, 3, C.red],
      [9, 2, C.flowerA],
      [11, 5, C.red],
      [6, 6, C.flowerA],
      [8, 5, C.red],
    ]) {
      p(x, y, 2, 2, c);
      p(x, y, 1, 1, C.white);
    }
  },

  // Helecho grande en maceta.
  fern(p) {
    DRAW.barro(p);
    p(3, 14, 10, 2, C.barroDark);
    p(5, 11, 6, 4, C.pot);
    p(4, 10, 8, 2, C.potLight);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 0], [1, 0], [0, -1], [-1, -0.5], [1, -0.5]]) {
      for (let t = 0; t < 7; t++) {
        const x = Math.round(7.5 + dx * t);
        const y = Math.round(9 + dy * t * 1.1 - (dx ? t * t * 0.05 : 0));
        if (x >= 0 && x < 16 && y >= 0) p(x, y, 1, 1, t % 2 ? C.hedgeLight : C.hedge);
      }
    }
    p(6, 4, 4, 6, C.hedge);
    p(7, 5, 2, 4, C.hedgeLight);
  },

  // Mesa horizontal con mantel blanco y flores; el plato solo aparece donde hay silla (ver tableHSeat).
  tableH(p) {
    DRAW.grass(p);
    p(0, 13, 16, 2, C.grassDark);
    p(0, 2, 16, 10, C.white);
    p(0, 10, 16, 3, C.calDark);
    for (const [x, y, c] of [
      [5, 4, C.flowerA],
      [9, 5, C.red],
      [7, 6, C.flowerB],
    ])
      p(x, y, 2, 2, c);
    p(7, 4, 2, 2, C.hedge);
  },

  tableHSeat(p) {
    DRAW.grass(p);
    p(0, 13, 16, 2, C.grassDark);
    p(0, 2, 16, 10, C.white);
    p(0, 10, 16, 3, C.calDark);
    plate(p, 7, 5);
    p(3, 4, 1, 4, C.marbleDark);
    p(12, 4, 1, 4, C.marbleDark);
  },

  tableV(p) {
    tableVertical(p, 'both');
  },
  tableVL(p) {
    tableVertical(p, 'left');
  },
  tableVR(p) {
    tableVertical(p, 'right');
  },

  // Silla de madera vista desde arriba.
  chair(p) {
    DRAW.grass(p);
    p(4, 13, 9, 2, C.grassDark);
    p(4, 5, 8, 8, C.woodDark);
    p(5, 6, 6, 6, C.wood);
    p(4, 3, 8, 2, C.woodDark);
    p(4, 13, 1, 2, C.woodDark);
    p(11, 13, 1, 2, C.woodDark);
  },

  // Techo sin alero, para el interior de una manzana (el alero solo va en la orilla).
  roofInner(p) {
    p(0, 0, 16, 16, C.roof);
    for (let y = 0; y < 16; y += 4) {
      p(0, y + 3, 16, 1, C.roofDark);
      for (let x = (y / 4) % 2 ? 2 : 6; x < 16; x += 8) p(x, y, 1, 3, C.roofDark);
    }
  },

  wall(p) {
    speckle(p, C.wall, C.wallDark, 0.04, 5);
    p(0, 12, 16, 1, C.wallTrim);
    p(0, 13, 16, 3, C.wallDark);
  },

  window(p) {
    DRAW.wall(p);
    p(3, 1, 10, 11, C.woodDark);
    p(4, 2, 8, 9, C.window);
    p(4, 2, 3, 3, C.windowLight);
    p(7, 2, 2, 9, C.woodDark);
    p(2, 10, 12, 1, C.metal);
    for (const x of [2, 5, 10, 13]) p(x, 11, 1, 2, C.metal);
  },

  door(p) {
    DRAW.wall(p);
    p(2, 0, 12, 16, C.wallDark);
    p(3, 1, 10, 15, C.door);
    p(7, 1, 2, 15, C.doorDark);
    p(4, 3, 2, 4, C.doorDark);
    p(10, 3, 2, 4, C.doorDark);
    p(6, 9, 1, 1, C.gold);
    p(9, 9, 1, 1, C.gold);
  },

  floor(p) {
    p(0, 0, 16, 16, C.floor);
    for (let y = 0; y < 16; y += 4) {
      p(0, y + 3, 16, 1, C.floorDark);
      p((y / 4) % 2 ? 3 : 11, y, 1, 3, C.floorDark);
    }
  },

  carpet(p) {
    p(0, 0, 16, 16, C.red);
    for (let y = 0; y < 16; y += 4)
      for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) p(x + 1, y + 1, 1, 1, C.redDark);
  },

  innerWall(p) {
    p(0, 0, 16, 16, C.innerWall);
    p(0, 0, 16, 2, C.innerWallDark);
    p(0, 12, 16, 4, C.woodDark);
    p(0, 12, 16, 1, C.wood);
  },

  calendarWall(p) {
    DRAW.innerWall(p);
    p(3, 2, 10, 10, C.white);
    p(3, 2, 10, 3, C.red);
    p(5, 1, 1, 2, C.metal);
    p(10, 1, 1, 2, C.metal);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) p(4 + c * 2, 6 + r * 2, 1, 1, C.outline);
  },

  frameWall(p) {
    DRAW.innerWall(p);
    p(2, 2, 12, 9, C.gold);
    p(3, 3, 10, 7, C.sky);
    p(3, 7, 10, 3, C.treeLight);
    p(5, 6, 4, 1, C.treeLight);
    p(10, 4, 2, 2, C.white);
  },

  case(p) {
    DRAW.floor(p);
    p(1, 7, 14, 8, C.woodDark);
    p(2, 8, 12, 5, C.wood);
    p(1, 1, 14, 6, C.windowLight);
    p(1, 1, 14, 1, C.woodDark);
    p(1, 1, 1, 6, C.woodDark);
    p(14, 1, 1, 6, C.woodDark);
    p(6, 2, 4, 4, C.gold);
    p(7, 3, 2, 2, C.white);
  },

  mat(p) {
    DRAW.floor(p);
    p(1, 2, 14, 12, C.matDark);
    p(2, 3, 12, 10, C.mat);
  },

  // Copa de los laureles vista desde arriba: un muro de hojas.
  hedge(p) {
    p(0, 0, 16, 16, C.hedge);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = hash(x >> 1, y >> 1, 11);
        const n = hash(x, y, 12);
        if (r < 0.25 && n < 0.7) p(x, y, 1, 1, C.hedgeDark);
        else if (r > 0.78 && n < 0.8) p(x, y, 1, 1, C.hedgeLight);
      }
  },

  // Donde el seto termina se ven los troncos blancos y la sombra en el piso.
  hedgeEdge(p) {
    p(0, 0, 16, 16, C.hedgeShadow);
    p(0, 15, 16, 1, C.pathLine);
    DRAW.hedge((x, y, w, h, c) => y < 8 && p(x, y, w, Math.min(h, 8 - y), c));
    for (let x = 0; x < 16; x++) p(x, 7 + (hash(x >> 1, 0, 13) < 0.5 ? 1 : 0), 1, 1, C.hedgeDark);
    for (const x of [3, 11]) {
      p(x - 1, 14, 4, 1, C.pathLine);
      p(x, 9, 2, 5, C.trunkPaint);
      p(x + 1, 9, 1, 5, C.pathLine);
    }
  },

  // Jardinera amarilla con plantas.
  planter(p) {
    DRAW.path(p);
    p(1, 3, 14, 12, C.planterDark);
    p(1, 2, 14, 11, C.planter);
    p(3, 4, 10, 7, C.soil);
    for (const [x, y] of [
      [4, 5],
      [8, 4],
      [10, 7],
      [5, 8],
    ]) {
      p(x, y, 2, 2, C.hedge);
      p(x, y, 1, 1, C.hedgeLight);
    }
    p(6, 6, 2, 2, C.trunkPaint);
  },

  // Adoquín rojo de la plaza de la estatua.
  plaza(p) {
    p(0, 0, 16, 16, C.plaza);
    p(0, 7, 16, 1, C.plazaDark);
    p(0, 15, 16, 1, C.plazaDark);
    p(7, 0, 1, 16, C.plazaDark);
    p(15, 0, 1, 16, C.plazaDark);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) if (hash(x, y, 14) < 0.04) p(x, y, 1, 1, C.plazaDark);
  },

  // Franjas de piedra gris que dibujan el círculo alrededor de la estatua.
  inlay(p) {
    p(0, 0, 16, 16, C.inlay);
    p(0, 7, 16, 1, C.outline);
    p(7, 0, 1, 16, C.outline);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) if (hash(x, y, 15) < 0.06) p(x, y, 1, 1, C.inlayLight);
  },

  // Círculo grabado en la cantera del pasillo central.
  medallion(p) {
    speckle(p, C.path, C.pathDark, 0.06, 2);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 7.5);
        if (d > 6 && d < 7.2) p(x, y, 1, 1, C.pathLine);
        else if (d < 2) p(x, y, 1, 1, C.pathLine);
        else if (Math.abs(x - 7.5) < 0.6 || Math.abs(y - 7.5) < 0.6) if (d < 6) p(x, y, 1, 1, C.pathDark);
      }
  },

  // ---------- Museo del Calendario ----------

  // Muro encalado con zócalo de cantera rosa.
  whiteWall(p) {
    speckle(p, C.cal, C.calDark, 0.03, 30);
    p(0, 0, 16, 2, C.calLight);
    p(0, 2, 16, 1, C.calDark);
    p(0, 12, 16, 4, C.baseboard);
    p(0, 12, 16, 1, C.pedestalDark);
  },

  // Muro cubierto de hiedra.
  ivyWall(p) {
    DRAW.whiteWall(p);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        // Manchas de hojas de 2×2 que cubren casi todo; el blanco asoma entre ellas.
        if (hash(x >> 1, y >> 1, 31) < 0.8)
          p(x, y, 1, 1, hash(x, y, 32) < 0.25 ? C.hedgeLight : hash(x, y, 33) < 0.3 ? C.hedgeDark : C.hedge);
      }
  },

  // Piso bajo un arco: barro con sombra.
  archFloor(p) {
    DRAW.barro(p);
    p(0, 0, 16, 3, C.barroDark);
  },

  // Piso de barro colocado en diagonal, como el del patio y la terraza.
  barro(p) {
    p(0, 0, 16, 16, C.barro);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if ((x + y) % 8 === 0 || (x - y + 16) % 8 === 0) p(x, y, 1, 1, C.barroDark);
        else if (hash(x, y, 34) < 0.04) p(x, y, 1, 1, C.barroLight);
      }
  },

  // Arbusto redondo podado en maceta de barro.
  potBush(p) {
    DRAW.barro(p);
    p(3, 14, 10, 2, C.barroDark);
    p(5, 11, 6, 4, C.pot);
    p(4, 10, 8, 2, C.potLight);
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 5.5);
        if (d > 5.6) continue;
        let c = d > 4.8 ? C.hedgeDark : hash(x, y, 35) < 0.2 ? C.hedgeDark : C.hedge;
        if (x + y < 10 && d < 4.5 && hash(x, y, 36) < 0.5) c = C.hedgeLight;
        p(x, y, 1, 1, c);
      }
  },



  // Fachada color crema de la calle.
  creamWall(p) {
    speckle(p, C.cream, C.creamDark, 0.04, 37);
    p(0, 12, 16, 1, C.creamDark);
    p(0, 13, 16, 3, C.baseboard);
  },

  // Ventana con postigos de madera y reja.
  creamWindow(p) {
    DRAW.creamWall(p);
    p(3, 1, 10, 12, C.column);
    p(4, 2, 8, 10, C.door);
    p(4, 2, 8, 1, C.doorDark);
    p(7, 2, 2, 10, C.doorDark);
    for (const x of [4, 6, 9, 11]) p(x, 3, 1, 9, C.outline);
    p(3, 12, 10, 1, C.columnDark);
  },

  // Portón de madera del museo con marco de cantera.
  museumDoor(p) {
    DRAW.creamWall(p);
    p(1, 0, 14, 16, C.column);
    p(1, 0, 14, 1, C.columnDark);
    p(3, 2, 10, 14, C.door);
    p(7, 2, 2, 14, C.doorDark);
    p(4, 4, 2, 4, C.doorDark);
    p(10, 4, 2, 4, C.doorDark);
    p(4, 10, 2, 4, C.doorDark);
    p(10, 10, 2, 4, C.doorDark);
    p(6, 9, 1, 1, C.gold);
    p(9, 9, 1, 1, C.gold);
  },

  // ---------- Taller de cerámica ----------

  // Muro rosado del café, con zoclo.
  pinkWall(p) {
    speckle(p, C.rosa, C.rosaDark, 0.03, 60);
    p(0, 0, 16, 2, C.rosaLight);
    p(0, 2, 16, 1, C.rosaDark);
    p(0, 13, 16, 3, C.rosaDark);
    p(0, 13, 16, 1, C.baseboard);
  },

  // Ventana con marco verde y cortinas blancas amarradas.
  pinkWindow(p) {
    DRAW.pinkWall(p);
    p(2, 1, 12, 12, C.frameGreenDark);
    p(3, 2, 10, 10, C.windowLight);
    p(3, 2, 10, 2, C.sky);
    p(7, 2, 2, 10, C.frameGreen);
    p(3, 7, 10, 1, C.frameGreen);
    for (const x of [3, 10]) {
      p(x, 1, 3, 11, C.white);
      p(x + (x === 3 ? 2 : 0), 1, 1, 11, C.calDark);
      p(x, 7, 3, 1, C.calDark);
    }
    p(2, 12, 12, 1, C.calDark);
  },

  // Puerta verde con vidrio arriba.
  tallerDoor(p) {
    DRAW.pinkWall(p);
    p(2, 0, 12, 16, C.frameGreenDark);
    p(3, 1, 10, 15, C.frameGreen);
    p(4, 2, 3, 6, C.windowLight);
    p(9, 2, 3, 6, C.windowLight);
    p(4, 2, 1, 1, C.white);
    p(9, 2, 1, 1, C.white);
    p(7, 1, 2, 15, C.frameGreenDark);
    for (let y = 10; y < 15; y += 2) {
      p(4, y, 3, 1, C.frameGreenDark);
      p(9, y, 3, 1, C.frameGreenDark);
    }
    p(6, 9, 1, 1, C.gold);
    p(9, 9, 1, 1, C.gold);
  },

  // Nicho en arco con repisas de madera y piezas blancas sin pintar.
  nicheWall(p) {
    DRAW.pinkWall(p);
    p(3, 3, 10, 10, C.rosaDark);
    p(4, 2, 8, 1, C.rosaDark);
    p(5, 1, 6, 1, C.rosaDark);
    p(4, 4, 8, 8, C.baseboard);
    p(5, 3, 6, 1, C.baseboard);
    p(4, 7, 8, 1, C.wood);
    p(4, 11, 8, 1, C.wood);
    p(4, 8, 8, 1, C.woodDark);
    // piezas: casita, taza, jarrón
    p(5, 5, 2, 2, C.marble);
    p(5, 4, 1, 1, C.marble);
    p(8, 5, 1, 2, C.marble);
    p(9, 4, 2, 3, C.marble);
    p(10, 5, 1, 1, C.marbleDark);
    p(5, 9, 3, 2, C.marble);
    p(8, 10, 1, 1, C.marbleDark);
    p(10, 9, 1, 2, C.marble);
    p(9, 10, 3, 1, C.marble);
  },

  // Mosaico tipo talavera: una flor azul por loseta; las esquinas forman rombos con las vecinas.
  talavera(p) {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
        let c = C.tileBase;
        if (d <= 1) c = C.tileOrange;
        else if (d === 4 || (d === 6 && (x === 7 || x === 8 || y === 7 || y === 8))) c = C.tileBlue;
        else if (d === 5) c = C.tileBlueLight;
        else if (d >= 13) c = C.tileBlueLight;
        p(x, y, 1, 1, c);
      }
  },

  // Piso claro de loseta del taller.
  workshopFloor(p) {
    p(0, 0, 16, 16, C.shopFloor);
    p(0, 7, 16, 1, C.shopGrout);
    p(0, 15, 16, 1, C.shopGrout);
    p(7, 0, 1, 16, C.shopGrout);
    p(15, 0, 1, 16, C.shopGrout);
  },

  // Muro azul pálido del taller.
  blueWall(p) {
    speckle(p, C.blueWall, C.blueWallDark, 0.03, 61);
    p(0, 0, 16, 2, C.white);
    p(0, 2, 16, 1, C.blueWallDark);
    p(0, 13, 16, 3, C.shopGrout);
    p(0, 13, 16, 1, C.blueWallDark);
  },

  // Repisas de madera con piezas recién horneadas.
  blueShelf(p) {
    DRAW.blueWall(p);
    for (const y of [6, 11]) {
      p(1, y, 14, 1, C.wood);
      p(3, y + 1, 1, 2, C.metal);
      p(12, y + 1, 1, 2, C.metal);
    }
    p(2, 4, 2, 2, C.stoneDark);
    p(6, 3, 3, 3, C.marble);
    p(7, 3, 1, 1, C.marbleDark);
    p(11, 4, 2, 2, C.hedgeLight);
    p(3, 9, 3, 2, C.barroLight);
    p(9, 8, 2, 3, C.tileBlueLight);
    p(12, 9, 2, 2, C.marble);
  },

  // Perchero de madera en zigzag, como el de la foto.
  pegRack(p) {
    DRAW.blueWall(p);
    for (let x = 0; x < 16; x++) {
      const t = x % 8;
      const y1 = 4 + (t < 4 ? t : 8 - t);
      const y2 = 8 - (t < 4 ? t : 8 - t);
      p(x, y1, 1, 1, C.wood);
      p(x, y2, 1, 1, C.woodDark);
    }
  },

  // La barra: cubierta gris y frente rosado con azulejitos pegados.
  counter(p) {
    DRAW.talavera(p);
    p(0, 2, 16, 3, C.stone);
    p(0, 4, 16, 1, C.stoneDark);
    p(0, 5, 16, 10, C.rosa);
    p(0, 5, 16, 1, C.rosaDark);
    p(0, 14, 16, 1, C.rosaDark);
    p(2, 8, 3, 3, C.flowerB);
    p(3, 9, 1, 1, C.red);
    p(10, 7, 3, 3, C.tileBlueLight);
    p(11, 8, 1, 1, C.tileBlue);
  },

  // Barra con vitrina de galletas y pan dulce.
  counterCase(p) {
    DRAW.counter(p);
    p(1, 0, 14, 5, C.metal);
    p(2, 1, 12, 3, C.windowLight);
    p(3, 2, 3, 2, C.gold);
    p(7, 2, 2, 2, C.barroLight);
    p(10, 2, 3, 2, C.flowerCenter);
    p(2, 1, 12, 1, C.white);
  },

  // Mesa con mantel de cuadritos verdes (las mesas juntas se ven como una sola).
  checkTable(p) {
    DRAW.talavera(p);
    p(0, 13, 16, 2, C.tileBlue);
    for (let y = 2; y < 13; y++)
      for (let x = 0; x < 16; x++) {
        const band = ((x >> 1) % 2) + ((y >> 1) % 2);
        let c = band === 2 ? C.ginghamDark : band === 1 ? C.gingham : C.white;
        if (y >= 10 && c === C.white) c = C.ginghamLight;
        p(x, y, 1, 1, c);
      }
    p(0, 10, 16, 1, C.ginghamDark);
  },

  // Silla de metal verde.
  greenChair(p) {
    DRAW.talavera(p);
    p(4, 3, 8, 2, C.matDark);
    p(4, 5, 8, 7, C.matDark);
    p(5, 6, 6, 5, C.mat);
    p(4, 12, 1, 3, C.matDark);
    p(11, 12, 1, 3, C.matDark);
  },

  // Mesa larga blanca del taller.
  whiteTable(p) {
    DRAW.workshopFloor(p);
    p(0, 3, 16, 7, C.white);
    p(0, 10, 16, 2, C.marbleDark);
    p(1, 12, 2, 3, C.woodDark);
    p(13, 12, 2, 3, C.woodDark);
    p(6, 5, 2, 2, C.stoneDark);
  },

  // Banco redondo de madera.
  stool(p) {
    DRAW.workshopFloor(p);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, (y - 7) * 1.3);
        if (d < 4.6) p(x, y, 1, 1, d > 3.6 ? C.woodDark : C.wood);
      }
    p(5, 11, 1, 4, C.woodDark);
    p(10, 11, 1, 4, C.woodDark);
  },

  // Mesa de triplay con vetas.
  plywood(p) {
    DRAW.workshopFloor(p);
    p(0, 2, 16, 9, C.plywood);
    for (let x = 0; x < 16; x++) {
      p(x, 4 + Math.round(Math.sin(x * 0.8)), 1, 1, C.plywoodDark);
      p(x, 8 + Math.round(Math.sin(x * 0.6 + 2)), 1, 1, C.plywoodDark);
    }
    p(0, 11, 16, 2, C.plywoodDark);
    p(1, 13, 2, 2, C.woodDark);
    p(13, 13, 2, 2, C.woodDark);
  },

  // Costilla de Adán en maceta blanca.
  monstera(p) {
    DRAW.talavera(p);
    p(4, 15, 8, 1, C.tileBlue);
    p(5, 11, 6, 4, C.marble);
    p(4, 10, 8, 2, C.white);
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 16; x++) {
        const leaf = [[5, 5, 4], [11, 4, 4], [8, 8, 3.5]].find(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r);
        if (!leaf) continue;
        const slit = (x + y * 2) % 5 === 0 && Math.hypot(x - leaf[0], y - leaf[1]) > 1.5;
        p(x, y, 1, 1, slit ? C.tileBase : Math.hypot(x - leaf[0], y - leaf[1]) > leaf[2] - 1 ? C.treeDark : C.tree);
      }
    p(7, 1, 1, 1, C.treeLight);
    p(10, 2, 2, 1, C.treeLight);
  },

  // Arco entre el café y el taller: dos casillas, la izquierda y la derecha.
  archL(p) {
    archHalf(p, 16);
  },
  archR(p) {
    archHalf(p, 0);
  },

  // ---- Sierra de Querétaro ----

  serrano(p) {
    p(0, 0, 16, 16, C.serrano);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = hash(x, y, 60);
        if (r < 0.07) p(x, y, 1, 1, C.serranoDark);
        else if (r > 0.95) p(x, y, 1, 1, C.serranoLight);
      }
    for (const [x, y] of [[2, 5], [10, 2], [6, 11], [13, 12]]) {
      p(x, y, 1, 2, C.serranoDark);
      p(x + 1, y - 1, 1, 2, C.serranoLight);
      p(x + 2, y, 1, 2, C.serranoDark);
    }
  },

  tierra(p) {
    speckle(p, C.tierra, C.tierraDark, 0.08, 61);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const r = hash(x, y, 62);
        if (r < 0.025) p(x, y, 1, 1, C.lajaLight);
        else if (r > 0.98) p(x, y, 1, 1, C.lajaGray);
      }
  },

  // Escalones de lajas acomodadas sobre la tierra roja, como en la subida al mirador.
  escalon(p) {
    DRAW.tierra(p);
    // una hilera de lajas disparejas por casilla, con tierra entre escalón y escalón
    let x = -1;
    let k = 0;
    while (x < 16) {
      const w = 3 + Math.floor(hash(k, 0, 63) * 4);
      const y = 5 + Math.floor(hash(k, 1, 63) * 3) - 1;
      const h = 5 + Math.floor(hash(k, 2, 63) * 2);
      const body = hash(k, 0, 64) < 0.35 ? C.lajaGray : C.laja;
      const x0 = Math.max(0, x);
      const x1 = Math.min(16, x + w);
      if (x1 > x0) {
        p(x0, y, x1 - x0, h, body);
        p(x0, y, x1 - x0, 1, C.lajaLight);
        p(x0, y + h, x1 - x0, 1, C.lajaDark);
        if (x1 - x0 > 3) p(x0 + 1, y + 2, 1, 1, C.lajaLight);
      }
      x += w + (hash(k, 3, 63) < 0.4 ? 1 : 0);
      k++;
    }
  },

  // Maguey: roseta de pencas azul verdosas.
  maguey(p) {
    DRAW.serrano(p);
    p(3, 14, 10, 2, C.serranoDark);
    const leaves = [[8, 0], [3, 2], [13, 2], [5, 4], [11, 4], [0, 8], [15, 8], [2, 13], [14, 13]];
    for (const pass of [0, 1])
      for (const [ex, ey] of leaves) {
        const n = 24;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const cx = 8 + (ex - 8) * t;
          const cy = 11 + (ey - 11) * t;
          const w = (pass === 0 ? 2.2 : 1.5) * (1 - t * 0.85);
          for (let y = Math.floor(cy - w); y <= cy + w; y++)
            for (let x = Math.floor(cx - w); x <= cx + w; x++)
              if (x >= 0 && x < 16 && y >= 0 && y < 16 && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= w)
                p(x, y, 1, 1, pass === 0 ? C.magueyDark : x + y < cx + cy ? C.magueyLight : C.maguey);
        }
        if (pass === 1) p(Math.min(15, ex), Math.min(15, ey), 1, 1, C.magueyDark);
      }
  },

  matorral(p) {
    DRAW.serrano(p);
    p(1, 14, 14, 2, C.serranoDark);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const dx = x + 0.5 - 8;
        const dy = (y + 0.5 - 7.5) * 1.1;
        const r = 7.4 + 0.9 * Math.sin(Math.atan2(dy, dx) * 5 + 1);
        const d = Math.hypot(dx, dy);
        if (d > r) continue;
        let c = C.matorral;
        if (d > r - 1.2) c = C.matorralDark;
        else if (dx + dy < -3 && hash(x >> 1, y >> 1, 65) < 0.6) c = C.matorralLight;
        else if (hash(x, y, 66) < 0.15) c = C.matorralDark;
        p(x, y, 1, 1, c);
      }
  },

  // Casi igual que el matorral, pero se puede atravesar: los caminos escondidos.
  // La pista: las ramas están abiertas abajo y se ve la vereda de tierra roja que cruza.
  matorralPaso(p) {
    DRAW.matorral(p);
    p(0, 12, 16, 4, C.tierra);
    for (let x = 0; x < 16; x++) {
      p(x, 11 + (hash(x, 0, 72) < 0.5 ? 1 : 0), 1, 1, C.matorralDark);
      if (hash(x, 1, 72) < 0.3) p(x, 14, 1, 1, C.tierraDark);
    }
    p(3, 13, 1, 1, C.lajaLight);
    p(12, 14, 1, 1, C.lajaLight);
  },

  roca(p) {
    DRAW.serrano(p);
    p(2, 13, 13, 2, C.serranoDark);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const dx = (x + 0.5 - 8) / 6.6;
        const dy = (y + 0.5 - 9) / 5.4;
        const d = Math.hypot(dx, dy);
        if (d > 1) continue;
        let c = C.lajaGray;
        if (d > 0.86) c = C.lajaDark;
        else if (dx + dy < -0.55) c = C.lajaLight;
        else if (dx + dy > 0.6) c = C.laja;
        p(x, y, 1, 1, c);
      }
    p(6, 8, 4, 1, C.lajaDark);
  },

  // Encino de monte: copa redonda y oscura.
  encino(p) {
    DRAW.serrano(p);
    p(2, 14, 12, 2, C.serranoDark);
    p(7, 11, 2, 4, C.trunk);
    for (let y = 0; y < 13; y++)
      for (let x = 0; x < 16; x++) {
        const dx = x - 7.5;
        const dy = y - 6;
        const d = Math.sqrt(dx * dx + dy * dy * 1.1);
        if (d >= 7.6) continue;
        let c = C.matorral;
        if (d > 6.5) c = C.matorralDark;
        else if (dx + dy < -4 && hash(x >> 1, y >> 1, 67) > 0.35) c = C.matorralLight;
        else if (hash(x, y, 68) < 0.2) c = C.matorralDark;
        p(x, y, 1, 1, c);
      }
  },

  // Mar de nubes visto desde arriba (se repite sin costura).
  nubes(p) {
    p(0, 0, 16, 16, C.nubeSombra);
    const puffs = [[3, 3, 4.5], [11, 2, 4], [7, 9, 5], [15, 11, 4.2], [1, 13, 3.6]];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        let best = 9;
        let lower = false;
        for (const [cx, cy, r] of puffs) {
          const dx = Math.min(Math.abs(x + 0.5 - cx), 16 - Math.abs(x + 0.5 - cx));
          const dy = Math.min(Math.abs(y + 0.5 - cy), 16 - Math.abs(y + 0.5 - cy));
          const d = Math.hypot(dx, dy) / r;
          if (d < best) {
            best = d;
            lower = y + 0.5 > cy;
          }
        }
        if (best < 0.75) p(x, y, 1, 1, C.nube);
        else if (best < 1 && !lower) p(x, y, 1, 1, C.nube);
        else if (best > 1.25 && hash(x, y, 69) < 0.5) p(x, y, 1, 1, C.nubeAzul);
      }
  },

  // Orilla del mirador: el pasto termina en un borde de piedras y abajo están las nubes.
  borde(p) {
    DRAW.nubes((x, y, w, h, c) => y < 6 && p(x, y, w, Math.min(h, 6 - y), c));
    DRAW.serrano((x, y, w, h, c) => y + h > 9 && p(x, Math.max(y, 9), w, h - Math.max(0, 9 - y), c));
    for (let x = 0; x < 16; x++) {
      const top = 5 + (hash(x >> 1, 0, 70) < 0.5 ? 0 : 1);
      const seam = (x + 1) % 5 === 0;
      p(x, top, 1, 1, seam ? C.lajaDark : C.lajaLight);
      p(x, top + 1, 1, 9 - top - 2, seam ? C.lajaDark : hash(x, 1, 71) < 0.3 ? C.lajaGray : C.laja);
      p(x, 8, 1, 1, C.lajaDark);
    }
  },
};


// Mitad de un arco: piso del taller adentro, muro rosado afuera de la curva.
function archHalf(p, cx) {
  DRAW.workshopFloor(p);
  p(0, 0, 16, 2, C.shopGrout);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - 16) * 1.15);
      if (d > 16) p(x, y, 1, 1, C.rosa);
      else if (d > 14.8) p(x, y, 1, 1, C.rosaDark);
    }
}

// Plato blanco con borde (para las mesas).
function plate(p, x, y) {
  p(x - 1, y, 4, 2, C.marbleDark);
  p(x, y - 1, 2, 4, C.marbleDark);
  p(x, y, 2, 2, C.marble);
}

// Mesa vertical: el mantel cuelga por el lado de afuera y los platos van cerca de la orilla.
function tableVertical(p, side) {
  DRAW.grass(p);
  const left = side !== 'right';
  const right = side !== 'left';
  const x0 = left ? 2 : 0;
  const x1 = right ? 14 : 16;
  p(x0, 0, x1 - x0, 16, C.white);
  if (left) p(2, 0, 1, 16, C.calDark);
  if (right) p(13, 0, 1, 16, C.calDark);
  if (left) plate(p, 5, 6);
  if (right) plate(p, 10, 6);
  if (side === 'left') p(14, 12, 2, 2, C.flowerA);
}

function drawPixels(scene, key, rows, palette) {
  const tex = scene.textures.createCanvas(key, rows[0].length, rows.length);
  const p = painter(tex.getContext());
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (palette[ch]) p(x, y, 1, 1, palette[ch]);
    }),
  );
  tex.refresh();
  return tex;
}

function makeTileset(scene) {
  const tex = scene.textures.createCanvas('tiles', TILE * TILE_NAMES.length, TILE);
  const ctx = tex.getContext();
  TILE_NAMES.forEach((name, i) => DRAW[name](painter(ctx, i * TILE)));
  tex.refresh();

  // Una casilla de pasto suelta para la pantalla de título.
  const grass = scene.textures.createCanvas('pasto', TILE, TILE);
  DRAW.grass(painter(grass.getContext()));
  grass.refresh();
}

// Lienzo de píxeles con contorno automático, para objetos de formas irregulares.
export function pixelGrid(w, h) {
  const grid = Array.from({ length: h }, () => Array(w).fill(null));
  const set = (x, y, c) => {
    if (x >= 0 && y >= 0 && x < w && y < h) grid[y][x] = c;
  };
  return {
    grid,
    set,
    rect(x, y, rw, rh, c) {
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, c);
    },
    has: (x, y) => Boolean(grid[y]?.[x]),
    outline(color) {
      const edge = [];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
          if (!grid[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid[y + dy]?.[x + dx] && grid[y + dy][x + dx] !== color))
            edge.push([x, y]);
      edge.forEach(([x, y]) => set(x, y, color));
    },
    toTexture(scene, key) {
      const tex = scene.textures.createCanvas(key, w, h);
      const p = painter(tex.getContext());
      grid.forEach((row, y) => row.forEach((c, x) => c && p(x, y, 1, 1, c)));
      tex.refresh();
      return tex;
    },
  };
}

// Fuente central del Jardín Guerrero: pileta lobulada de piedra gris con taza al centro (3×3 casillas).
function makeFountain(scene) {
  const g = pixelGrid(48, 48);
  const cx = 23.5;
  const cy = 22;
  const squash = 0.82;
  const inside = (x, y, extra = 0) => {
    const dx = x - cx;
    const dy = (y - cy) / squash;
    const r = 19.5 + 2.8 * Math.cos(8 * Math.atan2(dy, dx)) + extra;
    return Math.hypot(dx, dy) <= r;
  };
  // Pared frontal de la pileta (da altura).
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++)
      if (!inside(x, y) && y > cy && [1, 2, 3, 4].some((k) => inside(x, y - k)))
        g.set(x, y, hash(x, y, 20) < 0.15 ? C.fountainStone : C.fountainStoneDark);
  // Borde y agua.
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      if (!inside(x, y)) continue;
      if (inside(x, y, -3.5)) g.set(x, y, hash(x, y, 21) < 0.07 ? C.waterLight : C.water);
      else g.set(x, y, inside(x, y - 1) ? C.fountainStoneLight : C.fountainStone);
    }
  // Taza baja del centro.
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const d = Math.hypot(x - cx, (y - (cy + 1)) / squash);
      if (d <= 7) g.set(x, y, d <= 5 ? C.water : C.fountainStoneLight);
      else if (d <= 8 && y > cy + 1) g.set(x, y, C.fountainStoneDark);
    }
  // Columna, taza alta y remate.
  g.rect(22, 8, 4, 15, C.fountainStone);
  g.rect(22, 8, 1, 15, C.fountainStoneLight);
  g.rect(25, 8, 1, 15, C.fountainStoneDark);
  g.rect(18, 9, 12, 3, C.fountainStoneLight);
  g.rect(19, 9, 10, 1, C.water);
  g.rect(18, 12, 12, 1, C.fountainStoneDark);
  g.rect(22, 4, 4, 5, C.fountainStone);
  g.rect(23, 2, 2, 2, C.fountainStoneLight);
  g.outline(C.outline);
  // Chorros de agua (sin contorno).
  for (const [x, y] of [
    [23, 0],
    [24, 1],
    [19, 13],
    [28, 13],
    [17, 15],
    [30, 15],
    [20, 20],
    [27, 20],
  ])
    g.set(x, y, C.waterLight);
  g.toTexture(scene, 'fuente');
}

// Fuentecitas redondas con una esfera, alrededor de la fuente central.
function makeSmallFountain(scene) {
  const g = pixelGrid(16, 16);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, (y - 9) / 0.7);
      const above = Math.hypot(x - 7.5, (y - 2 - 9) / 0.7);
      if (d <= 6) g.set(x, y, d <= 4 ? C.water : C.fountainStoneLight);
      else if (above <= 6 && y > 9) g.set(x, y, C.fountainStoneDark);
    }
  g.rect(7, 5, 2, 5, C.fountainStone);
  g.rect(6, 1, 4, 4, C.fountainStone);
  g.set(6, 1, null);
  g.set(9, 1, null);
  g.set(6, 4, null);
  g.set(9, 4, null);
  g.set(7, 2, C.fountainStoneLight);
  g.outline(C.outline);
  g.toTexture(scene, 'fuentecita');
}

// Estatua de bronce sobre pedestal de cantera (ocupa 2×2 casillas y se ve más alta).
function makeStatue(scene) {
  const g = pixelGrid(32, 56);
  // Pedestal.
  g.rect(3, 49, 26, 6, C.pedestalDark);
  g.rect(3, 49, 26, 1, C.pedestal);
  g.rect(5, 30, 22, 19, C.pedestal);
  g.rect(5, 30, 2, 19, C.pedestalLight);
  g.rect(25, 30, 2, 19, C.pedestalDark);
  g.rect(4, 27, 24, 4, C.pedestalLight);
  g.rect(4, 30, 24, 1, C.pedestalDark);
  g.rect(9, 35, 14, 10, C.bronzeDark);
  g.rect(10, 36, 12, 8, C.outline);
  for (const x of [12, 15, 18]) g.rect(x, 38, 2, 1, C.gold);
  g.rect(12, 41, 8, 1, C.goldDark);
  // Figura de pie.
  g.rect(14, 3, 4, 5, C.bronze);
  g.rect(14, 3, 1, 5, C.bronzeLight);
  g.rect(15, 8, 2, 1, C.bronzeDark);
  g.rect(12, 9, 8, 10, C.bronze);
  g.rect(12, 9, 2, 10, C.bronzeLight);
  g.rect(18, 9, 2, 10, C.bronzeDark);
  g.rect(11, 9, 2, 2, C.gold);
  g.rect(19, 9, 2, 2, C.gold);
  g.rect(10, 11, 2, 7, C.bronze);
  g.rect(10, 11, 1, 7, C.bronzeLight);
  g.rect(20, 11, 2, 5, C.bronzeDark);
  g.rect(21, 15, 1, 11, C.bronzeLight);
  g.rect(13, 19, 2, 7, C.bronze);
  g.rect(13, 19, 1, 7, C.bronzeLight);
  g.rect(17, 19, 2, 7, C.bronzeDark);
  g.rect(11, 26, 11, 1, C.bronzeDark);
  g.outline(C.outline);
  g.toTexture(scene, 'estatua');
}

// Portada blanca con remate ondulado y cruz, entre el patio y el jardín (6 casillas de ancho).
// El hueco del arco queda transparente para ver el piso de abajo.
function makeGateway(scene) {
  const g = pixelGrid(96, 40);
  const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  for (let x = 4; x < 92; x++) {
    const top = Math.round(22 - 13 * bump(x, 48, 13) - 5 * bump(x, 20, 6) - 5 * bump(x, 76, 6));
    for (let y = top; y < 40; y++) g.set(x, y, C.cal);
    g.set(x, top, C.calLight);
  }
  g.rect(0, 22, 96, 18, C.cal);
  g.rect(0, 22, 96, 2, C.calDark);
  g.rect(0, 36, 96, 4, C.baseboard);
  // Columnas de cantera a los lados del arco.
  g.rect(28, 24, 3, 16, C.column);
  g.rect(65, 24, 3, 16, C.column);
  // Hueco del arco.
  for (let y = 22; y < 40; y++)
    for (let x = 31; x < 65; x++) if (Math.hypot(x - 47.5, (y - 40) * 1.05) < 17) g.set(x, y, null);
  // Remates (pináculos) y cruz.
  for (const cx of [20, 76]) {
    g.rect(cx - 1, 8, 3, 5, C.cal);
    g.rect(cx - 2, 6, 5, 2, C.calLight);
    g.rect(cx, 4, 1, 2, C.calLight);
  }
  g.rect(46, 4, 4, 6, C.cal);
  g.rect(47, 0, 2, 5, C.calDark);
  g.rect(45, 1, 6, 1, C.calDark);
  g.outline(C.outline);
  g.toTexture(scene, 'portada');
}

// Fuente del patio: pila redonda con borde de talavera y estatua blanca sobre columna rosa.
function makeCourtyardFountain(scene) {
  const g = pixelGrid(32, 46);
  const cy = 36;
  for (let y = 0; y < 46; y++)
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot((x - 15.5) / 15, (y - cy) / 8);
      const up = Math.hypot((x - 15.5) / 15, (y - 3 - cy) / 8);
      if (d <= 1) {
        if (d > 0.82) g.set(x, y, (x + y) % 3 === 0 ? C.talavera : C.marble);
        else g.set(x, y, hash(x, y, 40) < 0.08 ? C.pondLight : C.pondWater);
      } else if (up <= 1 && y > cy) g.set(x, y, (x % 4 === 0) ? C.talavera : C.marbleDark);
    }
  // Columna.
  g.rect(14, 16, 4, 21, C.pedestal);
  g.rect(14, 16, 1, 21, C.pedestalLight);
  g.rect(17, 16, 1, 21, C.pedestalDark);
  g.rect(12, 14, 8, 3, C.pedestalLight);
  // Estatua.
  g.rect(15, 1, 3, 3, C.marble);
  g.rect(14, 4, 5, 10, C.marble);
  g.rect(18, 4, 1, 10, C.marbleDark);
  g.rect(13, 9, 7, 5, C.marble);
  g.rect(19, 2, 1, 4, C.marble);
  g.rect(12, 5, 2, 4, C.marble);
  g.outline(C.outline);
  g.toTexture(scene, 'fuente-patio');
}

// Mesa del café con sombrilla.
function makeCafeTable(scene) {
  const g = pixelGrid(16, 28);
  for (let y = 0; y < 9; y++) {
    const half = Math.min(7, 2 + y * 0.9);
    for (let x = Math.ceil(7.5 - half); x <= Math.floor(7.5 + half); x++) g.set(x, y, y > 6 ? C.canvasDark : (x + y) % 5 === 0 ? C.canvasDark : C.canvas);
  }
  g.rect(7, 9, 2, 12, C.metal);
  g.rect(2, 19, 12, 4, C.woodDark);
  g.rect(2, 19, 12, 2, C.wood);
  g.rect(3, 23, 1, 4, C.woodDark);
  g.rect(12, 23, 1, 4, C.woodDark);
  g.outline(C.outline);
  g.toTexture(scene, 'mesa');
}

// Ciprés alto y angosto, cubierto de hiedra (una casilla de base, tres de alto).
function makeCypress(scene) {
  const g = pixelGrid(16, 48);
  for (let y = 0; y < 45; y++) {
    const t = y / 44;
    const half = 1 + 6.2 * Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.08)) ** 0.8;
    for (let x = 0; x < 16; x++) {
      const dx = x - 7.5;
      if (Math.abs(dx) > half) continue;
      let c = C.cypress;
      if (dx > half - 2) c = C.cypressDark;
      else if (dx < -half + 2.5 && hash(x, y, 41) < 0.6) c = C.cypressLight;
      else if (hash(x >> 1, y >> 1, 42) < 0.2) c = C.cypressDark;
      g.set(x, y, c);
    }
  }
  g.rect(7, 44, 2, 4, C.trunk);
  g.outline(C.outline);
  g.toTexture(scene, 'cipres');
}

// Árbol grande del patio (base de 2×2 casillas; la copa es más ancha y más alta).
function makeBigTree(scene) {
  const g = pixelGrid(48, 60);
  g.rect(20, 40, 8, 18, C.trunk);
  g.rect(20, 40, 2, 18, C.wood);
  g.rect(17, 55, 14, 3, C.trunk);
  for (let y = 0; y < 46; y++)
    for (let x = 0; x < 48; x++) {
      const blobs = [
        [24, 20, 19],
        [12, 26, 11],
        [36, 26, 11],
        [24, 9, 12],
      ];
      const inside = blobs.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) * 1.1) < r);
      if (!inside) continue;
      const shade = y > 34 || x > 38 ? C.treeDark : C.tree;
      let c = shade;
      if (x + y < 34 && hash(x >> 1, y >> 1, 51) < 0.6) c = C.treeLight;
      else if (hash(x >> 1, y >> 1, 52) < 0.18) c = C.treeDark;
      g.set(x, y, c);
    }
  g.outline(C.outline);
  g.toTexture(scene, 'arbol');
}

// ---------- La taza del Taller de cerámica ----------
// (La taza grande de la escena está en taza.js.)

// Taza redonda chiquita sobre la mesa, con la paleta de pinturas al lado y la cola del gato de asa.
function makeTableMug(scene, painted) {
  const g = pixelGrid(16, 16);
  for (let y = 8; y < 14; y++) for (let x = 0; x < 7; x++) if (Math.hypot(x - 3, (y - 10.5) * 1.3) < 3.6) g.set(x, y, C.white);
  g.set(1, 9, C.red);
  g.set(3, 9, C.tileBlue);
  g.set(1, 11, C.flowerB);
  g.set(4, 11, C.gingham);
  for (let y = 5; y < 15; y++)
    for (let x = 7; x < 14; x++)
      if (Math.abs((x + 0.5 - 10.5) / 3.6) ** 4 + Math.abs((y + 0.5 - 10) / 4.8) ** 4 <= 1)
        g.set(x, y, x > 11 ? C.marbleDark : C.marble);
  g.rect(8, 5, 5, 1, C.calDark);
  for (const [x, y] of [[14, 8], [15, 9], [15, 10], [14, 11]]) g.set(x, y, C.catGray);
  if (painted) {
    [[9, 7, 'red'], [10, 7, 'flowerB'], [11, 7, 'tileBlue'], [9, 8, 'gingham'], [10, 8, 'flowerA'], [11, 8, 'flowerCenter'], [10, 9, 'red']].forEach(
      ([x, y, c]) => g.set(x, y, C[c]),
    );
    g.set(10, 11, C.wood);
  }
  g.outline(C.outline);
  g.toTexture(scene, painted ? 'taza-pintada' : 'taza');
}

function makeMugArt(scene) {
  makeTableMug(scene, false);
  makeTableMug(scene, true);
}

function makeProps(scene) {
  makeFountain(scene);
  makeSmallFountain(scene);
  makeStatue(scene);
  makeGateway(scene);
  makeCourtyardFountain(scene);
  makeCafeTable(scene);
  makeCypress(scene);
  makeBigTree(scene);
  makeMugArt(scene);

  drawPixels(
    scene,
    'placa',
    [
      '................',
      '................',
      '................',
      '..oooooooooooo..',
      '..oggggggggggo..',
      '..ogddddddddgo..',
      '..ogdggggggdgo..',
      '..ogddddddddgo..',
      '..ogdggggddddgo.',
      '..ogddddddddgo..',
      '..oggggggggggo..',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
      '................',
    ].map((r) => r.slice(0, 16)),
    { o: C.outline, g: C.gold, d: C.goldDark },
  );

  // Brillo de los recuerdos: dos cuadros lado a lado.
  const sparkle = drawPixels(
    scene,
    'brillo',
    [
      '...............................',
      '.......y.......................',
      '.......y................y......',
      '.......y.......................',
      '.......w...............y.y.....',
      '...yyywwwyyy..........yyw......',
      '.......w...............yyy.....',
      '.......y................y......',
      '.......y.......................',
      '.......y.......................',
      '...............................',
      '...............................',
      '...............................',
      '...............................',
      '...............................',
      '...............................',
    ].map((r) => r.padEnd(32, '.')),
    { y: C.gold, w: C.white },
  );
  sparkle.add('0', 0, 0, 0, 16, 16);
  sparkle.add('1', 0, 16, 0, 16, 16);

  drawPixels(
    scene,
    'corazon',
    ['........', '.rr.rr..', 'rrrrrrr.', 'rwrrrrr.', 'rrrrrrr.', '.rrrrr..', '..rrr...', '...r....'],
    { r: C.red, w: C.white },
  );
}

function makeCharacters(scene) {
  validateCharacterArt();
  for (const [key, look] of Object.entries(PERSONAJES)) {
    const tex = scene.textures.createCanvas(key, TILE * 9, TILE);
    const ctx = tex.getContext();
    const palette = characterPalette(look);
    let i = 0;
    for (const view of VIEWS) {
      for (let step = 0; step < 3; step++, i++) {
        const p = painter(ctx, i * TILE);
        characterRows(view, step, look.cabelloLargo).forEach((row, y) =>
          row.forEach((ch, x) => {
            if (palette[ch]) p(x, y, 1, 1, palette[ch]);
          }),
        );
        tex.add(`${view}${step}`, 0, i * TILE, 0, TILE, TILE);
      }
    }
    tex.refresh();
  }
}

export function generateTextures(scene) {
  makeTileset(scene);
  makeProps(scene);
  makeCharacters(scene);
}
