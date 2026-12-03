// Estado de la partida + guardado automático en el navegador (localStorage).
import { PLACES, START_PLACE } from '../places/index.js';

const KEY = 'nuestro-viaje:partida:v1';

/** Estado vivo de la partida. Se guarda tal cual. */
export const state = {};

const DIR_ALIAS = { arriba: 'up', abajo: 'down', izquierda: 'left', derecha: 'right' };

export function normDir(dir) {
  if (DIR_ALIAS[dir]) return DIR_ALIAS[dir];
  return ['up', 'down', 'left', 'right'].includes(dir) ? dir : 'down';
}

export function loadSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && PLACES[saved.lugar] ? saved : null;
  } catch {
    return null;
  }
}

export function saveGame() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Navegación privada o almacenamiento lleno: el juego sigue sin guardar.
  }
}

function reset(values) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, { vistos: [], piezas: [] }, values);
}

export function newGame() {
  const start = PLACES[START_PLACE].inicio;
  reset({ lugar: START_PLACE, x: start.x, y: start.y, dir: normDir(start.dir) });
  saveGame();
}

export function continueGame() {
  reset(loadSave());
}
