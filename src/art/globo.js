// Arte del viaje en globo: el acueducto, el globo de cuadros de colores (como el de la taza),
// las aves del minijuego, los campos vistos desde arriba, la lancha, las ballenas y la isla.
import { C } from './palette.js';
import { pixelGrid } from './textures.js';
import { PERSONAJES } from './characters.js';

const W = 160;

function hash(x, y, s = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

// Acueducto de cantera con arcos (se repite cada 20 px; los huecos de los arcos son transparentes).
function aqueduct(scene) {
  const H = 40;
  const g = pixelGrid(W, H);
  const open = (x, y) => {
    const lx = (x % 20) - 13;
    return Math.abs(lx) < 7 && (y > 21 || (y >= 14 && Math.hypot(lx + 0.5, y + 0.5 - 21) < 7));
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (open(x, y)) continue;
      let c = y === 0 ? C.cream : y < 5 ? C.path : y === 5 ? C.baseboard : C.path;
      if (y > 5 && (y - 6) % 6 === 5 && hash(x >> 3, y, 130) < 0.7) c = C.pathDark;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => y + dy >= 0 && y + dy < H && open((x + dx + W) % W, y + dy))) c = C.baseboard;
      g.set(x, y, c);
    }
  g.toTexture(scene, 'acueducto');
}

// Globo aerostático de lona de cuadros de colores, con la canastilla y los dos adentro.
const LONA = () => [C.red, C.flowerB, C.tileBlue, C.palma, C.flowerA, C.white];

function balloon(scene, key, w, h, people) {
  const g = pixelGrid(w, h);
  const cx = w / 2;
  const R = w / 2 - 2;
  const cy = R + 1;
  const mouth = Math.round(h * 0.7);
  const basketTop = Math.round(h * 0.84);
  const pal = LONA();
  const band = Math.max(3, Math.round(R / 2.4));
  for (let y = 1; y < mouth; y++) {
    const hw = y <= cy ? Math.sqrt(Math.max(0, R * R - (cy - y) ** 2)) : R - (R - Math.max(2, R / 4)) * Math.sin((((y - cy) / (mouth - cy)) * Math.PI) / 2);
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - cx;
      if (Math.abs(dx) > hw) continue;
      const panel = Math.floor((dx / (hw + 0.01)) * 3 + 3);
      let c = pal[(panel + Math.floor(y / band)) % pal.length];
      if (dx > hw * 0.6 && c !== C.white) c = { [C.red]: C.redDark, [C.flowerB]: C.planterDark, [C.tileBlue]: C.talavera, [C.palma]: C.palmaDark, [C.flowerA]: C.redDark }[c] ?? c;
      g.set(x, y, c);
    }
  }
  // brillo
  for (let k = 0; k < Math.max(2, R / 4); k++) g.set(Math.round(cx - R * 0.55), Math.round(cy - R * 0.4) + k, C.white);
  const mw = Math.max(2, Math.round(R / 3));
  g.rect(Math.round(cx - mw), mouth, mw * 2, 1, C.woodDark);
  // cuerdas
  for (let y = mouth + 1; y < basketTop; y++) {
    const t = (y - mouth) / (basketTop - mouth);
    g.set(Math.round(cx - mw - t * 1.5), y, C.woodDark);
    g.set(Math.round(cx + mw - 1 + t * 1.5), y, C.woodDark);
  }
  // los dos asomados
  const bw = Math.round(R * (people ? 0.9 : 0.6));
  if (people) {
    const ella = PERSONAJES.ella;
    const el = PERSONAJES.el;
    g.rect(Math.round(cx - 6), basketTop - 5, 5, 5, ella.cabello);
    g.rect(Math.round(cx - 5), basketTop - 4, 3, 3, ella.piel);
    g.rect(Math.round(cx + 1), basketTop - 6, 5, 6, el.cabello);
    g.rect(Math.round(cx + 2), basketTop - 4, 3, 3, el.piel);
  } else {
    g.rect(Math.round(cx - 3), basketTop - 2, 2, 2, PERSONAJES.ella.cabello);
    g.rect(Math.round(cx + 1), basketTop - 2, 2, 2, PERSONAJES.el.cabello);
  }
  // canastilla tejida
  for (let y = basketTop; y < h - 1; y++)
    for (let x = Math.round(cx - bw); x < Math.round(cx + bw); x++) g.set(x, y, y === basketTop ? C.woodDark : (x + y) % 3 === 0 ? C.trunk : C.wood);
  g.outline(C.outline);
  g.toTexture(scene, key);
}

function flame(scene) {
  const g = pixelGrid(5, 7);
  ['..y..', '.yoy.', '.yoy.', 'yoooy', 'yoroy', '.oro.', '..o..'].forEach((row, y) =>
    [...row].forEach((ch, x) => ch !== '.' && g.set(x, y, { y: C.flowerB, o: C.flowerCenter, r: C.red }[ch])),
  );
  g.toTexture(scene, 'fuego');
}

// Ave de lado que vuela hacia la izquierda, con las alas arriba y abajo.
function birds(scene) {
  for (const f of [0, 1]) {
    const g = pixelGrid(13, 9);
    g.rect(3, 4, 7, 3, C.ave);
    g.rect(1, 4, 3, 2, C.ave); // cabeza
    g.set(0, 5, C.flowerCenter); // pico
    g.rect(9, 4, 3, 1, C.ave); // cola
    g.rect(10, 3, 2, 1, C.ave);
    g.rect(4, 6, 5, 1, C.aveLight);
    if (f) for (let i = 0; i < 4; i++) g.set(5 + i, 3 - i, C.aveLight), g.set(4 + i, 3 - i, C.ave);
    else for (let i = 0; i < 2; i++) g.rect(4 + i, 7 + i, 4, 1, C.ave);
    g.set(2, 4, C.white);
    g.outline(C.outline);
    g.toTexture(scene, `ave-${f}`);
  }
}

// Campos vistos desde lo alto, abajo del globo (se repite a lo ancho).
function fields(scene) {
  const H = 36;
  const g = pixelGrid(W, H);
  const cols = [C.serrano, C.grass, C.arena, C.serranoLight, C.tierra, C.grassLight];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const row = y < 2 ? -1 : Math.floor((y - 2) / 8);
      if (row < 0) {
        g.set(x, y, C.monteLejos);
        continue;
      }
      const seg = Math.floor((x + row * 23) / 26);
      let c = cols[Math.floor(hash(seg, row, 131) * cols.length)];
      if ((y - 2) % 8 === 7 || (x + row * 23) % 26 === 0) c = C.serranoDark; // linderos
      if (c === C.tierra && x % 3 === 0) c = C.tierraDark; // surcos
      g.set(x, y, c);
    }
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(hash(i, 1, 132) * W);
    const y = 4 + Math.floor(hash(i, 2, 133) * (H - 6));
    g.rect(x, y, 3, 2, C.treeDark);
    g.set(x + 1, y - 1, C.tree);
  }
  g.toTexture(scene, 'campos');
}

// La lancha de lado (mira a la derecha) con los dos sentados.
function boat(scene) {
  const g = pixelGrid(50, 20);
  for (let y = 10; y < 18; y++)
    for (let x = 2; x < 48; x++) {
      const inset = Math.round((y - 10) * (x > 36 ? 1.4 : 0.4));
      if (x < 2 + inset * 0.5 || x > 47 - inset) continue;
      g.set(x, y, y === 13 ? C.tileBlue : y > 15 ? C.stone : C.white);
    }
  g.rect(0, 8, 4, 8, C.stoneDark); // motor
  g.rect(1, 16, 2, 3, C.metal);
  // ella y él
  const ella = PERSONAJES.ella;
  const el = PERSONAJES.el;
  g.rect(14, 2, 5, 3, el.cabello);
  g.rect(16, 4, 3, 3, el.piel);
  g.rect(14, 5, 2, 2, el.cabello);
  g.rect(14, 7, 5, 3, el.ropa);
  g.rect(24, 3, 5, 2, ella.cabello);
  g.rect(26, 5, 3, 2, ella.piel);
  g.rect(24, 5, 2, 4, ella.cabello);
  g.rect(25, 7, 4, 3, ella.ropa);
  g.rect(36, 4, 1, 6, C.woodDark); // parabrisas
  g.outline(C.outline);
  g.toTexture(scene, 'lancha');
}

// El lomo de la ballena saliendo del agua y su cola.
function whale(scene) {
  const g = pixelGrid(60, 18);
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 60; x++) {
      const dx = (x + 0.5 - 30) / 28;
      const top = 18 - 16 * Math.sqrt(Math.max(0, 1 - dx * dx));
      if (y < top || Math.abs(dx) > 1) continue;
      g.set(x, y, y < top + 2 ? C.ballenaLight : y > 12 ? C.ballenaDark : C.ballena);
    }
  for (let y = 0; y < 4; y++) g.rect(40 - y, 3 + y, 2 + y, 1, C.ballenaDark); // aleta del lomo
  g.outline(C.outline);
  g.toTexture(scene, 'ballena');

  const t = pixelGrid(30, 16);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 30; x++) {
      const dx = Math.abs(x + 0.5 - 15);
      const lobe = y < 7 && dx > 2 && dx < 14 && y >= Math.round((14 - dx) * 0.35) - 1 && y <= 4 + (dx - 2) * 0.2;
      const stem = y >= 5 && dx < 3 + (16 - y) * 0.05;
      if (lobe || stem) t.set(x, y, y < 2 ? C.ballenaLight : C.ballena);
    }
  t.rect(13, 4, 4, 2, C.ballena);
  t.outline(C.outline);
  t.toTexture(scene, 'cola-ballena');
}

// La Isla del Coral a lo lejos: arena, palmeras y coral en la orilla.
function island(scene) {
  const g = pixelGrid(80, 30);
  for (let y = 18; y < 30; y++)
    for (let x = 0; x < 80; x++) {
      const hw = 38 - (30 - y) * 1.4;
      if (Math.abs(x + 0.5 - 40) > hw) continue;
      g.set(x, y, y > 26 ? C.arenaDark : C.arena);
    }
  for (const [px, h] of [[26, 14], [44, 18], [56, 12]]) {
    for (let y = 18 - h; y < 20; y++) g.set(px + Math.round((20 - y) * 0.15), y, C.trunk);
    const tx = px + Math.round(h * 0.15);
    for (const [dx, dy] of [[-6, 3], [-4, -1], [0, -2], [4, -1], [6, 3]])
      for (let s = 0; s <= 6; s++) g.set(Math.round(tx + (dx * s) / 6), Math.round(18 - h + (dy * s) / 6 + (s / 6) ** 2 * 2), C.palma);
  }
  for (const x of [8, 14, 64, 70]) g.rect(x, 26, 3, 3, C.coral);
  g.toTexture(scene, 'isla');
}

export function makeBalloonTextures(scene) {
  aqueduct(scene);
  balloon(scene, 'globo', 36, 54, true);
  balloon(scene, 'globo-chico', 18, 24, false);
  flame(scene);
  birds(scene);
  fields(scene);
  boat(scene);
  whale(scene);
  island(scene);
}
