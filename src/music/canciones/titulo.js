// Melodía del título: un vals original que sube y baja, como la rueda.
// Cómo se escribe:
//   - Los compases van separados por "|". Cada nota es "Nota:tiempos" (E5:1.5) y "-" es silencio.
//   - acordes: uno por compás (ver "acorde" en ../sintetizador.js).
// "npm run musica" revisa que todos los compases midan lo mismo y hace un .wav para escucharla.
export default {
  id: 'titulo',
  nombre: 'La rueda',
  bpm: 126,
  compas: 3,
  patron: 'vals',
  melodia: [
    // A: la rueda empieza a subir
    'G4:1 B4:1 D5:1 | G5:2 F#5:1 | E5:2 D5:1 | A4:3',
    'B4:1 D5:1 G5:1 | B5:2 A5:1 | G5:1 E5:1 C5:1 | D5:2 -:1',
    // A otra vez, y ahora sí llega a casa
    'G4:1 B4:1 D5:1 | G5:2 F#5:1 | E5:2 D5:1 | C5:1 B4:1 A4:1',
    'B4:1 D5:1 G5:1 | B5:2 A5:1 | G5:1 E5:1 F#5:1 | G5:2 -:1',
    // B: hasta arriba
    'E5:1.5 G5:0.5 C6:1 | B5:1 A5:2 | D5:1.5 F#5:0.5 B5:1 | A5:1 G5:2',
    'E5:1 G5:1 E5:1 | C5:1 E5:1 A5:1 | F#5:2 E5:1 | D5:1 C5:1 A4:1',
    // A, con adornos, para cerrar la vuelta
    'G4:1 B4:1 D5:1 | G5:1.5 A5:0.5 F#5:1 | E5:2 D5:1 | A4:2 C5:1',
    'B4:1 D5:1 G5:1 | B5:1 D6:1 B5:1 | A5:1 G5:1 F#5:1 | G5:3',
  ],
  acordes: [
    'G Em C D', 'G Em C D',
    'G Em C D7', 'G Em D7 G',
    'C D Bm Em', 'C Am D D7',
    'G Em C D7', 'G Em D7 G',
  ],
};
