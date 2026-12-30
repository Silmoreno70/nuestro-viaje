// "npm run musica": revisa las canciones de src/music/canciones y hace un .wav de cada una en musica-wav/.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { acorde, leer, sintetizar } from '../src/music/sintetizador.js';

const carpeta = new URL('../src/music/canciones/', import.meta.url);
const salida = new URL('../musica-wav/', import.meta.url);
mkdirSync(salida, { recursive: true });

for (const archivo of readdirSync(carpeta).filter((f) => f.endsWith('.js'))) {
  const cancion = (await import(new URL(archivo, carpeta))).default;
  const { notas, acordes, tiempos } = leer(cancion);
  // las notas largas en tiempo fuerte deberían ser parte del acorde
  for (const n of notas)
    if (n.t % cancion.compas === 0 && n.d >= 2 && !acorde(acordes[n.compas]).clases.includes(n.m % 12))
      console.warn(`[${cancion.id}] compás ${n.compas + 1}: la nota larga no está en ${acordes[n.compas]}`);

  const { samples, rate } = sintetizar(cancion);
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples.length * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((x, i) => wav.writeInt16LE(Math.round(x * 32767), 44 + i * 2));
  const destino = new URL(`${cancion.id}.wav`, salida);
  writeFileSync(destino, wav);
  let suma = 0;
  for (const x of samples) suma += x * x;
  console.log(
    `${cancion.id}: ${tiempos / cancion.compas} compases, ${(samples.length / rate).toFixed(1)} s, ` +
      `volumen medio ${Math.sqrt(suma / samples.length).toFixed(3)}, salto al repetir ${Math.abs(samples[0] - samples.at(-1)).toFixed(3)} → ${fileURLToPath(destino)}`,
  );
}
