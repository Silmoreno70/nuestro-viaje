// Personajes dibujados en texto: cada letra es un color, cada fila mide 16.
//   o contorno · h cabello · s piel · e ojos · c ropa · p pantalón/falda · b zapatos · . transparente
// Más adelante se pueden reemplazar por sprites dibujados a mano (PNG) sin tocar el resto del juego.

export const PERSONAJES = {
  ella: {
    cabello: '#5a3424',
    piel: '#f3c6a0',
    ropa: '#e8678a',
    pantalon: '#b84a6e',
    zapatos: '#4a2e2e',
    cabelloLargo: true,
  },
  el: {
    cabello: '#2b1f1a',
    piel: '#e7b48c',
    ropa: '#4a7bd0',
    pantalon: '#3b3f5c',
    zapatos: '#2a2a33',
    cabelloLargo: false,
  },
};

const BODY_FRONT = [
  '...occcccccco...',
  '..osccccccccso..',
  '..osccccccccso..',
  '...occcccccco...',
  '...oppppppppo...',
];

const HEAD = {
  down: [
    '....oooooooo....',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhsssshho...',
    '...ohssssssho...',
    '...ohsessesho...',
    '...ohssssssho...',
    '....osssssso....',
    ...BODY_FRONT,
  ],
  up: [
    '....oooooooo....',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '...ohhhhhhhho...',
    '....ohhhhhho....',
    ...BODY_FRONT,
  ],
  side: [
    '.....ooooooo....',
    '....ohhhhhhho...',
    '...ohhhhhhhhho..',
    '...ohhhhhsssso..',
    '...ohhhhssssso..',
    '...ohhhhssesso..',
    '...ohhhhssssso..',
    '....ohhhsssso...',
    '....occcccco....',
    '....occsccco....',
    '....occsccco....',
    '....occcccco....',
    '....oppppppo....',
  ],
};

// 0 = parado, 1 = paso con un pie, 2 = paso con el otro
const LEGS_FRONT = [
  ['...opppoopppo...', '....opo..opo....', '....obb..bbo....'],
  ['...opppoopppo...', '....opo..ooo....', '....obb.........'],
  ['...opppoopppo...', '....ooo..opo....', '.........bbo....'],
];

const LEGS = {
  down: LEGS_FRONT,
  up: LEGS_FRONT,
  side: [
    ['....oppppppo....', '.....opoopo.....', '.....obbobb.....'],
    ['....oppppppo....', '....opo..opo....', '...obb...obb....'],
    ['....oppppppo....', '.....oppo.......', '.....obbo.......'],
  ],
};

function addLongHair(rows, view) {
  const set = (x, y, ch) => {
    rows[y][x] = ch;
  };
  if (view === 'down') {
    for (let y = 4; y <= 8; y++) {
      set(3, y, 'h');
      set(12, y, 'h');
      set(2, y, 'o');
      set(13, y, 'o');
    }
  } else if (view === 'up') {
    for (let y = 7; y <= 10; y++) for (let x = 4; x <= 11; x++) set(x, y, 'h');
  } else {
    for (let y = 7; y <= 10; y++) for (let x = 4; x <= 6; x++) set(x, y, 'h');
  }
}

export const VIEWS = ['down', 'up', 'side'];

/** Filas (arreglo de arreglos de letras) para una vista y un paso. */
export function characterRows(view, step, longHair) {
  const rows = [...HEAD[view], ...LEGS[view][step]].map((r) => r.split(''));
  if (longHair) addLongHair(rows, view);
  return rows;
}

export function characterPalette(p) {
  return {
    o: '#1b1b2f',
    e: '#1b1b2f',
    h: p.cabello,
    s: p.piel,
    c: p.ropa,
    p: p.pantalon,
    b: p.zapatos,
  };
}

/** Revisa que todos los dibujos midan 16×16 (avisa en la consola si no). */
export function validateCharacterArt() {
  for (const view of VIEWS) {
    for (let step = 0; step < 3; step++) {
      const rows = characterRows(view, step, false);
      const bad = rows.length !== 16 || rows.some((r) => r.length !== 16);
      if (bad) console.error(`Sprite mal formado: ${view}${step}`, rows.map((r) => r.join('')));
    }
  }
}
