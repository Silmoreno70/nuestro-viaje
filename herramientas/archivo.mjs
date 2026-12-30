// Prepara un .wav tuyo para musica-local/: le quita el silencio de las orillas, lo pone al volumen de las
// demás canciones y, si se quiere, cambia la velocidad sin cambiar el tono.
//   node herramientas/archivo.mjs "C:/ruta/cancion.wav" museo-v2.wav 0.8
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [origen, nombre, vel = '1'] = process.argv.slice(2);
const velocidad = Number(vel);
if (!origen || !nombre || !(velocidad >= 0.5 && velocidad <= 2)) {
  console.error('Uso: node herramientas/archivo.mjs <origen.wav> <nombre.wav> [velocidad de 0.5 a 2]');
  process.exit(1);
}

// ---------- Leer (PCM de 16 bits) y juntar los canales ----------
const buf = readFileSync(origen);
let fmt = null;
let datos = null;
for (let p = 12; p + 8 <= buf.length && !datos; ) {
  const id = buf.toString('latin1', p, p + 4);
  const largo = buf.readUInt32LE(p + 4);
  if (id === 'fmt ') fmt = { tipo: buf.readUInt16LE(p + 8), canales: buf.readUInt16LE(p + 10), rate: buf.readUInt32LE(p + 12), bits: buf.readUInt16LE(p + 22) };
  if (id === 'data') datos = buf.subarray(p + 8, p + 8 + largo);
  p += 8 + largo + (largo % 2);
}
if (!fmt || !datos || fmt.bits !== 16) throw new Error('Se necesita un .wav de 16 bits');
const { canales, rate } = fmt;
let x = new Float32Array(Math.floor(datos.length / 2 / canales));
for (let i = 0; i < x.length; i++) for (let c = 0; c < canales; c++) x[i] += datos.readInt16LE((i * canales + c) * 2) / 32768 / canales;

// ---------- Quitar el silencio de las orillas ----------
let ini = 0;
let fin = x.length - 1;
while (ini < fin && Math.abs(x[ini]) < 0.01) ini++;
while (fin > ini && Math.abs(x[fin]) < 0.01) fin--;
x = x.slice(Math.max(0, ini - Math.round(rate * 0.01)), fin + Math.round(rate * 0.6));

// ---------- Cambiar la velocidad (WSOLA) ----------
// Se corta en pedacitos de 40 ms y se vuelven a pegar más separados (o más juntos); cada uno se busca
// cerca de donde tocaría, en el punto que mejor continúa la onda, para que no se oigan las uniones.
function estirar(x, v) {
  if (v === 1) return x;
  const N = Math.round(rate * 0.02) * 2;
  const H = N / 2;
  const S = Math.round(rate * 0.012);
  const cuadros = Math.floor((x.length - N - S - H) / (H * v));
  const out = new Float32Array((cuadros + 1) * H);
  const ventana = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const parecido = (a, b, paso) => {
    let s = 0;
    let e = 1e-9;
    for (let i = 0; i < H; i += paso) {
      s += x[a + i] * x[b + i];
      e += x[b + i] ** 2;
    }
    return s / Math.sqrt(e);
  };
  let previo = 0;
  for (let k = 0; k < cuadros; k++) {
    const centro = Math.round(k * H * v);
    let mejor = centro;
    if (k > 0) {
      const sigue = previo + H;
      const buscar = (desde, hasta, salto, paso) => {
        let top = -Infinity;
        for (let c = Math.max(0, desde); c <= hasta; c += salto) {
          const s = parecido(sigue, c, paso);
          if (s > top) [top, mejor] = [s, c];
        }
      };
      buscar(centro - S, centro + S, 4, 4);
      buscar(mejor - 4, mejor + 4, 1, 1);
    }
    for (let i = 0; i < N && k * H + i < out.length; i++) out[k * H + i] += x[mejor + i] * (k === 0 && i < H ? 1 : ventana[i]);
    previo = mejor;
  }
  return out;
}
const y = estirar(x, velocidad);

// ---------- Volumen y guardar ----------
let pico = 0;
let suma = 0;
for (const s of y) {
  pico = Math.max(pico, Math.abs(s));
  suma += s * s;
}
const g = Math.min(0.85 / pico, 0.2 / Math.sqrt(suma / y.length));
const orilla = Math.round(rate * 0.02);
const wav = Buffer.alloc(44 + y.length * 2);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + y.length * 2, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(y.length * 2, 40);
for (let i = 0; i < y.length; i++) wav.writeInt16LE(Math.round(y[i] * g * Math.min(1, (y.length - 1 - i) / orilla) * 32767), 44 + i * 2);
const carpeta = new URL('../musica-local/', import.meta.url);
mkdirSync(carpeta, { recursive: true });
writeFileSync(new URL(nombre, carpeta), wav);
const seg = (n) => `${(n / rate).toFixed(1)} s`;
console.log(`musica-local/${nombre}: ${seg(x.length)} → ${seg(y.length)} (velocidad ${velocidad}), volumen medio ${(g * Math.sqrt(suma / y.length)).toFixed(3)}`);
