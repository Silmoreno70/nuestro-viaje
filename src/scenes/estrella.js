// La Estrella de Puebla armada con sus partes: patas, aro que gira y cabinas que cuelgan
// siempre derechitas. La usan el mapa de Puebla (WorldScene) y la escena final (EstrellaScene).
import { ESTRELLA } from '../art/puebla.js';

/**
 * (x, y) es el eje de la rueda. depth: profundidad de las patas (el aro y las cabinas van detrás).
 * Devuelve { wheel, legs, ring, cabins, nuestra, turn(radianes) }.
 */
export function buildEstrella(scene, x, y, depth, { nuestra = false } = {}) {
  const legs = scene.add.image(x, y, 'estrella-patas').setOrigin(48 / 96, 4 / 72).setDepth(depth);
  const ring = scene.add.image(0, 0, 'estrella-aro');
  const cabins = Array.from({ length: ESTRELLA.CABINAS }, (_, k) =>
    scene.add.image(0, 0, nuestra && k === 0 ? 'cabina-nos' : 'cabina').setOrigin(0.5, 0),
  );
  const wheel = scene.add.container(x, y, [ring, ...cabins]).setDepth(depth - 1);
  let angle = 0;
  const turn = (da = 0) => {
    angle += da;
    ring.setRotation(angle);
    cabins.forEach((c, k) => {
      const a = angle + Math.PI / 2 + (k * Math.PI * 2) / ESTRELLA.CABINAS; // la 0 empieza abajo
      c.setPosition(Math.round(Math.cos(a) * ESTRELLA.R), Math.round(Math.sin(a) * ESTRELLA.R));
    });
    return angle;
  };
  turn(0);
  return { wheel, legs, ring, cabins, nuestra: cabins[0], turn, get angle() { return angle; } };
}
