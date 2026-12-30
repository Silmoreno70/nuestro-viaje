// El museo, donde se casaron: una balada original, lenta y solemne, que va creciendo.
// intensidad: un número por compás (1 = casi solita, 2 = con más bajo y golpe suave, 3 = completa).
export default {
  id: 'museo',
  nombre: 'Los jardines',
  bpm: 80,
  compas: 4,
  patron: 'balada',
  melodia: [
    // tranquila
    'F#4:1.5 G4:0.5 A4:2 | D5:1.5 C#5:0.5 B4:2 | B4:1 A4:0.5 G4:0.5 B4:2 | A4:3 -:1',
    'F#4:1.5 G4:0.5 A4:1 D5:1 | C#5:2 A4:2 | B4:1 D5:1 G4:1 B4:1 | E5:3 -:1',
    // se va levantando
    'F#5:1.5 E5:0.5 D5:2 | D5:1 F#5:0.5 E5:0.5 D5:1 B4:1 | B4:1 D5:1 E5:1 D5:1 | C#5:2 E5:1 -:1',
    'A4:1 D5:1 F#5:2 | E5:0.5 F#5:0.5 A5:1 F#5:1 C#5:1 | D5:1.5 E5:0.5 G5:1 F#5:1 | E5:2 A5:2',
    // arriba, completa
    'B5:2 A5:0.5 G5:0.5 D5:1 | C#6:1.5 B5:0.5 A5:2 | D6:1.5 C#6:0.5 B5:1 F#5:1 | A5:3 F#5:1',
    'G5:1 B5:1 D6:1.5 B5:0.5 | A5:2 F#5:1 D5:1 | G5:1 F#5:0.5 E5:0.5 B4:1 E5:1 | C#5:1.5 B4:0.5 A4:1 G4:1',
  ],
  acordes: ['D Bm G A', 'D F#m G A', 'D Bm G A', 'D F#m G A', 'G A Bm F#m', 'G D Em A7'],
  intensidad: '1111 1111 2222 2222 3333 3332',
};
