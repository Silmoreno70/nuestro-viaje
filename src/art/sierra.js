// Arte de la Sierra de Querétaro: la peña entre las nubes, el árbol torcido con el columpio,
// la neblina que pasa por el mapa y las piezas de la escena del columpio.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// Línea gruesa que se adelgaza (troncos, ramas).
function stroke(g, pts, w0, w1, color, light) {
  const total = pts.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]), 0);
  let done = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    const steps = Math.ceil(len * 2);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const cx = ax + (bx - ax) * t;
      const cy = ay + (by - ay) * t;
      const w = w0 + (w1 - w0) * ((done + len * t) / total);
      for (let y = Math.floor(cy - w); y <= cy + w; y++)
        for (let x = Math.floor(cx - w); x <= cx + w; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (d <= w) g.set(x, y, light && x + 0.5 < cx - w * 0.3 ? light : color);
        }
    }
    done += len;
  }
}

// Follaje ralo, como el del árbol de la foto.
function foliage(g, clumps, seed) {
  for (const [cx, cy, r] of clumps)
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.25) / r;
        if (d > 1 || hash(x >> 1, y >> 1, seed) > 0.78 - d * 0.2) continue;
        const c = d > 0.75 || y > cy + r * 0.3 ? C.matorral : hash(x, y, seed + 1) < 0.5 ? C.matorralLight : C.serranoLight;
        g.set(x, y, c);
      }
}

// La peña: cara de roca naranja con el lomo verde, saliendo del mar de nubes.
function pena(scene, w, h, key) {
  const g = pixelGrid(w, h);
  const prof = [[0.02, 0.84], [0.13, 0.44], [0.25, 0.16], [0.36, 0.07], [0.46, 0.17], [0.7, 0.19], [0.83, 0.36], [0.98, 0.84]];
  const topAt = (u) => {
    for (let i = 1; i < prof.length; i++) {
      const [x0, y0] = prof[i - 1];
      const [x1, y1] = prof[i];
      if (u <= x1) return (y0 + ((u - x0) / (x1 - x0)) * (y1 - y0)) * h;
    }
    return h;
  };
  const veg = Math.max(2, Math.round(h * 0.08));
  for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w;
    if (u < prof[0][0] || u > prof.at(-1)[0]) continue;
    const top = Math.round(topAt(u));
    for (let y = top; y < h; y++) {
      const dy = y - top;
      let c;
      if (dy < veg) c = u < 0.4 && dy === 0 ? C.matorralLight : C.matorral;
      else if (y > h * 0.66) c = (x + Math.floor(y * 0.6)) % 6 < 2 ? C.matorralDark : C.matorral;
      else {
        // roca con grietas cortas y vetas, iluminada de un lado
        c = u > 0.66 ? C.riscoDark : u < 0.28 ? C.riscoLight : C.risco;
        if (hash(x, y >> 2, 80) < 0.1) c = u > 0.66 ? C.matorralDark : C.riscoDark;
        else if ((y + (x >> 3) * 2) % 9 === 0 && hash(x >> 2, y, 79) < 0.6) c = u > 0.66 ? C.risco : C.riscoDark;
        else if (hash(x, y, 78) < 0.05) c = C.riscoLight;
      }
      g.set(x, y, c);
    }
  }
  g.outline(C.outline);
  // Las nubes tapan el pie de la peña.
  for (let x = 0; x < w; x++) {
    const top = h * 0.8 + 2.5 * Math.sin(x * 0.35) + 1.5 * Math.sin(x * 0.9 + 1);
    for (let y = Math.floor(top); y < h; y++) g.set(x, y, y > top + 3 && hash(x, y, 81) < 0.35 ? C.nubeSombra : C.nube);
  }
  g.toTexture(scene, key);
}

// Árbol torcido de la cima con el columpio colgando de su rama, sobre la orilla.
// Mide 56×64; en el mapa ocupa 3 casillas de base.
function swingTree(scene) {
  const g = pixelGrid(56, 64);
  foliage(g, [[10, 10, 7], [23, 6, 6], [35, 5, 5], [48, 6, 5], [54, 12, 3]], 82);
  stroke(g, [[14, 63], [17, 47], [12, 31], [18, 17]], 2.8, 1.8, C.trunk, C.wood);
  stroke(g, [[17, 17], [36, 14], [51, 11]], 1.6, 0.8, C.trunk, C.wood);
  stroke(g, [[29, 15], [32, 7]], 0.9, 0.6, C.trunk);
  stroke(g, [[13, 32], [5, 26]], 1, 0.6, C.trunk);
  for (const x of [36, 46]) for (let y = x === 36 ? 15 : 13; y < 40; y++) g.set(x, y, C.wood);
  g.rect(33, 40, 17, 2, C.wood);
  g.rect(33, 42, 17, 1, C.woodDark);
  g.outline(C.outline);
  g.toTexture(scene, 'columpio');
}

// Neblina que pasa sobre el mapa: manchas punteadas (se repite sin costura cada 64).
function mist(scene) {
  const S = 64;
  const g = pixelGrid(S, S);
  const f = (Math.PI * 2) / S;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const n = Math.sin(f * 2 * x + Math.sin(f * y) * 1.6) + Math.sin(f * 3 * y + f * x) * 0.8;
      if (n > 0.95 && (x + y) % 2 === 0) g.set(x, y, C.nube);
      else if (n > 1.35) g.set(x, y, C.nube);
    }
  g.toTexture(scene, 'niebla');
}

// ---------- Escena del columpio ----------

export const RAMA = { x: 82, y: 18 }; // de dónde cuelga el columpio en 'arbol-escena'

function seaOfClouds(scene) {
  const W = 96;
  const H = 70;
  const g = pixelGrid(W, H);
  const f = (Math.PI * 2) / W;
  for (let x = 0; x < W; x++) {
    const top = 8 + 3 * Math.sin(f * 2 * x) + 2 * Math.sin(f * 5 * x + 1) + Math.sin(f * 11 * x);
    const fold = 30 + 3 * Math.sin(f * 4 * x + 2) + 2 * Math.sin(f * 7 * x);
    for (let y = Math.floor(top); y < H; y++) {
      let c = C.nube;
      const fold2 = 46 + 2 * Math.sin(f * 3 * x + 4) + 2 * Math.sin(f * 8 * x);
      if (Math.abs(y - fold) < 1 || Math.abs(y - fold2) < 1) c = C.nubeSombra;
      else if ((y > fold && y < fold + 4) || (y > fold2 && y < fold2 + 3)) c = hash(x, y, 83) < 0.5 ? C.nubeSombra : C.nube;
      else if (y > 58 && hash(x, y, 84) < 0.35) c = C.nubeSombra;
      g.set(x, y, c);
    }
  }
  g.toTexture(scene, 'mar-nubes');
}

function sceneTree(scene) {
  const g = pixelGrid(100, 120);
  foliage(g, [[8, 14, 11], [26, 8, 9], [46, 5, 8], [64, 8, 8], [84, 8, 7], [97, 14, 4]], 84);
  stroke(g, [[6, 119], [12, 84], [5, 52], [14, 26]], 5, 3.4, C.trunk, C.wood);
  stroke(g, [[13, 25], [50, 20], [99, 15]], 2.4, 1.2, C.trunk, C.wood);
  stroke(g, [[40, 21], [52, 5]], 1.3, 0.8, C.trunk);
  stroke(g, [[8, 60], [0, 50]], 1.6, 1, C.trunk);
  g.outline(C.outline);
  g.toTexture(scene, 'arbol-escena');
}

// La orilla de pasto donde él se queda mirando.
function ledge(scene) {
  const W = 76;
  const H = 44;
  const g = pixelGrid(W, H);
  for (let x = 0; x < W; x++) {
    const top = Math.round(6 + Math.sin(x * 0.4) + Math.max(0, x - 50) * 1.4);
    for (let y = top; y < H; y++) {
      let c = y === top ? C.serranoLight : hash(x, y, 85) < 0.12 ? C.serranoDark : C.serrano;
      if (x > 46 && y > top + 3) c = x % 5 === 0 ? C.riscoDark : C.risco;
      g.set(x, y, c);
    }
  }
  g.outline(C.outline);
  g.toTexture(scene, 'ladera');
}

export function makeSierraTextures(scene) {
  pena(scene, 56, 40, 'pena');
  pena(scene, 76, 62, 'pena-grande');
  swingTree(scene);
  mist(scene);
  seaOfClouds(scene);
  sceneTree(scene);
  ledge(scene);
}
