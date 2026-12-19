// Controles unificados: teclado y botones táctiles de la carcasa alimentan el mismo estado.
const DIRECTIONS = ['up', 'down', 'left', 'right'];

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyZ: 'a',
  Enter: 'a',
  Space: 'a',
  KeyX: 'b',
  Escape: 'b',
  Backspace: 'b',
};

const held = new Set();
const order = []; // la última dirección presionada gana
const pressed = new Set(); // pulsaciones pendientes de leer

export function press(name) {
  if (DIRECTIONS.includes(name)) {
    if (held.has(name)) return;
    order.push(name);
  }
  held.add(name);
  pressed.add(name);
}

/** true mientras ese botón (o dirección) siga presionado. */
export function isHeld(name) {
  return held.has(name);
}

export function release(name) {
  held.delete(name);
  const i = order.indexOf(name);
  if (i >= 0) order.splice(i, 1);
}

export function releaseAll() {
  [...held].forEach(release);
}

/** Dirección que se está manteniendo presionada ahora (o null). */
export function currentDirection() {
  return order[order.length - 1] ?? null;
}

/** true una sola vez por cada pulsación de ese botón. */
export function consume(name) {
  return pressed.delete(name);
}

export function clearPresses() {
  pressed.clear();
}

function vibrate() {
  navigator.vibrate?.(8);
}

export function initControls(root) {
  window.addEventListener('keydown', (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    e.preventDefault();
    if (!e.repeat) press(name);
  });
  window.addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name) release(name);
  });
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });

  if (!root) return;
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  // Cruceta: se puede deslizar el dedo de una dirección a otra sin levantarlo.
  const pad = root.querySelector('.cruceta');
  let padDir = null;
  const setPad = (dir) => {
    if (dir === padDir) return;
    if (padDir) {
      release(padDir);
      pad.classList.remove(`activo-${padDir}`);
    }
    padDir = dir;
    if (dir) {
      press(dir);
      pad.classList.add(`activo-${dir}`);
      vibrate();
    }
  };
  const dirFromEvent = (e) => {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const dead = r.width * 0.1;
    if (Math.abs(dx) < dead && Math.abs(dy) < dead) return null;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    setPad(dirFromEvent(e));
  });
  pad.addEventListener('pointermove', (e) => {
    if (pad.hasPointerCapture(e.pointerId)) setPad(dirFromEvent(e));
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(type, () => setPad(null));
  }

  root.querySelectorAll('[data-boton]').forEach((btn) => {
    const name = btn.dataset.boton;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      press(name);
      btn.classList.add('activo');
      vibrate();
    });
    const up = () => {
      release(name);
      btn.classList.remove('activo');
    };
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(type, up);
  });
}
