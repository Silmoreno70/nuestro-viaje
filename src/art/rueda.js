// Las piezas de la rueda de la fortuna. Todas miden lo mismo y comparten el centro,
// así que encimadas forman la rueda completa (base, cuatro cuartos y asientos).
import { C } from './palette.js';
import { pixelGrid } from './textures.js';

export const WHEEL_SIZE = 88;
const CX = 44;
const CY = 40;
const R = 36;

const polar = (x, y) => {
  const dx = x + 0.5 - CX;
  const dy = y + 0.5 - CY;
  return { dx, dy, r: Math.hypot(dx, dy), ang: (Math.atan2(dy, dx) * 180) / Math.PI };
};
// 1 arriba-derecha, 2 abajo-derecha, 3 abajo-izquierda, 4 arriba-izquierda
const quadrantOf = (ang) => (ang >= -90 && ang < 0 ? 1 : ang >= 0 && ang < 90 ? 2 : ang >= 90 ? 3 : 4);

function quarter(scene, n) {
  const g = pixelGrid(WHEEL_SIZE, WHEEL_SIZE);
  for (let y = 0; y < WHEEL_SIZE; y++)
    for (let x = 0; x < WHEEL_SIZE; x++) {
      const { dx, dy, r, ang } = polar(x, y);
      if (quadrantOf(ang) !== n || r > R + 1.5) continue;
      if (r > R + 0.5) g.set(x, y, C.outline);
      else if (r >= R - 3) g.set(x, y, r < R - 2 ? C.stoneDark : C.white);
      else if (r >= 20 && r <= 21.6) g.set(x, y, C.stone);
      else if (r >= 6) {
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8;
          const along = dx * Math.cos(a) + dy * Math.sin(a);
          if (along > 0 && Math.abs(dx * Math.sin(a) - dy * Math.cos(a)) < 0.75) g.set(x, y, C.stoneDark);
        }
      }
    }
  // foquitos sobre el aro
  for (let k = 0; k < 24; k++) {
    const a = ((k * 15 + 7.5) * Math.PI) / 180;
    const x = Math.floor(CX + Math.cos(a) * (R - 1.5));
    const y = Math.floor(CY + Math.sin(a) * (R - 1.5));
    if (quadrantOf(polar(x, y).ang) === n) g.set(x, y, C.gold);
  }
  g.toTexture(scene, `pieza-cuarto-${n}`);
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

function base(scene) {
  const g = pixelGrid(WHEEL_SIZE, WHEEL_SIZE);
  g.rect(14, 82, 60, 5, C.pathDark);
  g.rect(14, 82, 60, 2, C.path);
  for (const fx of [24, 64]) {
    line(g, CX, CY, fx, 82, 1.6, C.stoneDark);
    line(g, CX, CY, fx, 82, 0.6, C.stone);
  }
  line(g, 33, 64, 55, 64, 1, C.stoneDark);
  for (let y = CY - 6; y <= CY + 6; y++)
    for (let x = CX - 6; x <= CX + 6; x++) {
      const d = Math.hypot(x + 0.5 - CX, y + 0.5 - CY);
      if (d <= 5) g.set(x, y, d < 2.5 ? C.goldDark : C.gold);
    }
  g.outline(C.outline);
  g.toTexture(scene, 'pieza-base');
}

function seats(scene) {
  const g = pixelGrid(WHEEL_SIZE, WHEEL_SIZE);
  const colors = [C.red, C.tileBlue, C.flowerB, C.gingham];
  for (let k = 0; k < 8; k++) {
    const a = ((k * 45 + 22.5) * Math.PI) / 180;
    const px = Math.round(CX + Math.cos(a) * R);
    const py = Math.round(CY + Math.sin(a) * R);
    g.rect(px, py, 1, 3, C.metal);
    g.rect(px - 3, py + 3, 7, 6, colors[k % colors.length]);
    g.rect(px - 3, py + 3, 7, 1, C.white);
    g.rect(px - 2, py + 5, 5, 2, C.windowLight);
  }
  g.outline(C.outline);
  g.toTexture(scene, 'pieza-asientos');
}

// Destello que delata dónde hay una pieza escondida.
function glint(scene) {
  const g = pixelGrid(7, 7);
  g.rect(3, 0, 1, 7, C.gold);
  g.rect(0, 3, 7, 1, C.gold);
  g.rect(2, 2, 3, 3, C.white);
  g.set(3, 3, C.white);
  g.toTexture(scene, 'destello');
}

// Ruedita para el contador de piezas.
function miniWheel(scene) {
  const g = pixelGrid(13, 13);
  for (let y = 0; y < 13; y++)
    for (let x = 0; x < 13; x++) {
      const dx = x - 6;
      const dy = y - 6;
      const r = Math.hypot(dx, dy);
      if (r > 3.6 && r <= 5.2) g.set(x, y, C.white);
      else if (r <= 1) g.set(x, y, C.gold);
      else if (r <= 3.6 && (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) g.set(x, y, C.stoneDark);
    }
  g.outline(C.outline);
  g.toTexture(scene, 'rueda-mini');
}

// Pin de mapa para el contador de la zona.
function pin(scene) {
  const g = pixelGrid(13, 13);
  for (let y = 0; y < 13; y++)
    for (let x = 0; x < 13; x++) {
      const d = Math.hypot(x - 6, y - 4.5);
      const tip = y > 4 && y < 12 && Math.abs(x - 6) <= (11.5 - y) * 0.55;
      if (d <= 1.3) g.set(x, y, C.white);
      else if (d <= 4.2 || tip) g.set(x, y, x < 5 && y < 5 ? C.flowerA : C.red);
    }
  g.outline(C.outline);
  g.toTexture(scene, 'pin-zona');
}

export function makeWheelTextures(scene) {
  miniWheel(scene);
  pin(scene);
  base(scene);
  for (let n = 1; n <= 4; n++) quarter(scene, n);
  seats(scene);
  glint(scene);
}
