// Efectos de sonido. Cada uno es una lista de partes:
//   ['pulso' | 'triangulo', Hz al empezar, Hz al terminar, cuándo empieza (s), cuánto dura (s), volumen]
//   ['ruido', suavidad (0 = áspero, 0.95 = sordo), 0, cuándo empieza, cuánto dura, volumen]
import { RATE, midi } from './sintetizador.js';

const hz = (nota) => 440 * 2 ** ((midi(nota) - 69) / 12);
const n = (nota, t, d, vol = 0.22, onda = 'pulso') => [onda, hz(nota), hz(nota), t, d, vol];

export const EFECTOS = {
  letra: [['pulso', 560, 560, 0, 0.018, 0.07]], // el diálogo escribiéndose
  mover: [['pulso', 520, 520, 0, 0.04, 0.14]],
  aceptar: [['pulso', 620, 830, 0, 0.07, 0.16]],
  salir: [['pulso', 460, 230, 0, 0.14, 0.14]], // pasar de un lugar a otro
  bocina: [['pulso', 370, 370, 0, 0.16, 0.13], ['pulso', 466, 466, 0, 0.16, 0.13], ['pulso', 370, 370, 0.24, 0.3, 0.13], ['pulso', 466, 466, 0.24, 0.3, 0.13]],
  silbato: [622, 740, 932].flatMap((f) => [['pulso', f * 0.97, f, 0, 0.35, 0.08], ['pulso', f * 0.97, f, 0.5, 0.9, 0.08]]), // el tren
  concha: [n('C6', 0, 0.06, 0.14), n('E6', 0.06, 0.06, 0.14), n('G6', 0.12, 0.16, 0.14)],
  golpe: [['ruido', 0.6, 0, 0, 0.22, 0.4], ['triangulo', 170, 55, 0, 0.22, 0.4]],
  cuenta: [['pulso', 440, 440, 0, 0.12, 0.18]],
  ya: [['pulso', 880, 880, 0, 0.4, 0.18]],
  perder: [n('E5', 0, 0.18), n('D5', 0.2, 0.18), n('Bb4', 0.4, 0.18), ['pulso', hz('A4'), hz('A4') * 0.94, 0.6, 0.6, 0.22]],
  ganar: [n('G5', 0, 0.1), n('C6', 0.12, 0.1), n('E6', 0.24, 0.1), n('D6', 0.36, 0.1), n('G6', 0.48, 0.5)],
  agua: [['ruido', 0.8, 0, 0, 0.4, 0.5]],
  burbuja: [['pulso', 330, 760, 0, 0.08, 0.12], ['pulso', 420, 980, 0.1, 0.08, 0.1]],
  pincel: [['pulso', 700, 980, 0, 0.06, 0.13]],
  impulso: [['ruido', 0.88, 0, 0, 0.5, 0.45]], // el columpio
  cohete: [['ruido', 0.9, 0, 0, 0.7, 0.42]], // fuegos artificiales
  pieza: [n('D5', 0, 0.1), n('G5', 0.11, 0.1), n('A5', 0.22, 0.1), n('D6', 0.33, 0.7), n('B5', 0.33, 0.7, 0.12), n('G3', 0.33, 0.7, 0.3, 'triangulo')],
  // la rueda completa: el principio de la melodía del título, en grande
  completa: [
    n('G4', 0, 0.16), n('B4', 0.18, 0.16), n('D5', 0.36, 0.16), n('G5', 0.54, 0.4), n('F#5', 0.96, 0.18), n('G5', 1.16, 0.18), n('B5', 1.36, 1.5),
    ...['D5', 'G5'].map((x) => n(x, 1.36, 1.5, 0.12)), n('G3', 0.54, 0.4, 0.3, 'triangulo'), n('D3', 0.96, 0.36, 0.3, 'triangulo'), n('G3', 1.36, 1.5, 0.3, 'triangulo'),
  ],
};

export function hacerEfecto(id) {
  const partes = EFECTOS[id];
  const total = Math.ceil((Math.max(...partes.map((p) => p[3] + p[4])) + 0.05) * RATE);
  const samples = new Float32Array(total);
  let semilla = 7;
  for (const [onda, a, b, t, d, vol] of partes) {
    const inicio = Math.round(t * RATE);
    const largo = Math.round(d * RATE);
    let fase = 0;
    let suave = 0;
    for (let i = 0; i < largo; i++) {
      const p = i / largo;
      let x;
      if (onda === 'ruido') {
        semilla = (semilla * 16807) % 2147483647;
        suave = suave * a + ((semilla / 2147483647) * 2 - 1) * (1 - a);
        x = (suave / Math.sqrt(1 - a)) * (1 - p) ** 2;
      } else {
        x = onda === 'pulso' ? (fase < 0.5 ? 1 : -1) : 4 * Math.abs(((fase + 0.25) % 1) - 0.5) - 1;
        x *= Math.min(1, (1 - p) * 3);
        fase = (fase + (a + (b - a) * p) / RATE) % 1;
      }
      samples[inicio + i] += x * vol * Math.min(1, i / 40);
    }
  }
  return { samples, rate: RATE };
}
