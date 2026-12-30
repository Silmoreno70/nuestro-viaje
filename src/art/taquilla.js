// La taquilla de boletos (2 casillas de base) y el boleto de la lista de destinos.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';

// Letras de 3 × 5 para el letrero.
const LETRAS = {
  B: ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'],
  O: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  L: ['x..', 'x..', 'x..', 'x..', 'xxx'],
  E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'],
  T: ['xxx', '.x.', '.x.', '.x.', '.x.'],
  S: ['xxx', 'x..', 'xxx', '..x', 'xxx'],
};

function booth(scene) {
  const g = pixelGrid(34, 40);
  // letrero
  g.rect(1, 1, 32, 9, C.goldDark);
  g.rect(2, 2, 30, 7, C.gold);
  [...'BOLETOS'].forEach((ch, i) =>
    LETRAS[ch].forEach((row, y) => [...row].forEach((v, x) => v === 'x' && g.set(3 + i * 4 + x, 3 + y, C.outline))),
  );
  // toldo de rayas con ondas
  for (let x = 1; x < 33; x++) {
    const stripe = Math.floor((x - 1) / 4) % 2;
    const drop = (x - 1) % 4 === 0 || (x - 1) % 4 === 3 ? 5 : 6;
    g.rect(x, 11, 1, drop, stripe ? C.white : C.red);
    g.set(x, 11, stripe ? C.stone : C.redDark);
  }
  // ventanilla con el encargado
  g.rect(3, 17, 28, 11, C.wood);
  g.rect(6, 17, 22, 10, C.window);
  g.rect(14, 19, 6, 5, '#e0ad84');
  g.rect(14, 18, 6, 2, C.redDark); // gorra
  g.rect(13, 20, 8, 1, C.redDark);
  g.set(15, 22, C.outline);
  g.set(18, 22, C.outline);
  g.rect(12, 24, 10, 3, C.tileBlue);
  g.rect(8, 18, 1, 5, C.windowLight);
  g.rect(9, 18, 1, 3, C.windowLight);
  // mostrador y tablas
  g.rect(1, 27, 32, 2, C.wallTrim);
  g.rect(3, 29, 28, 10, C.red);
  for (let x = 7; x < 31; x += 6) g.rect(x, 29, 1, 10, C.redDark);
  g.rect(3, 29, 28, 1, C.redDark);
  // un boleto pintado al frente
  g.rect(11, 31, 12, 6, C.cream);
  g.set(11, 33, C.redDark);
  g.set(22, 33, C.redDark);
  g.rect(14, 33, 6, 1, C.goldDark);
  g.rect(14, 35, 4, 1, C.goldDark);
  g.outline(C.outline);
  g.toTexture(scene, 'taquilla');
}

// Boleto con muescas a los lados y la línea para cortarlo.
function ticket(scene, key, paper, edge) {
  const w = 148;
  const g = pixelGrid(w, 13);
  g.rect(0, 0, w, 13, paper);
  g.rect(0, 0, w, 1, edge);
  g.rect(0, 12, w, 1, edge);
  for (let y = 2; y < 12; y += 2) g.set(12, y, edge);
  for (const x of [0, w - 1])
    for (let y = 0; y < 13; y++) if (y >= 5 && y <= 7) g.set(x, y, null);
    else g.set(x, y, edge);
  for (const x of [1, w - 2]) for (let y = 5; y <= 7; y++) g.set(x, y, edge);
  g.toTexture(scene, key);
}

export function makeTicketTextures(scene) {
  booth(scene);
  ticket(scene, 'boleto', C.cream, C.creamDark);
  ticket(scene, 'boleto-elegido', C.gold, C.goldDark);
}
