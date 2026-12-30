// Música y efectos del juego. Las canciones de canciones/ se cargan solas.
//   playMusic('titulo')  la pone a repetirse (si ya está sonando, no la reinicia)
//   playMusic('museo', 'museo-v2.wav')  lo mismo, pero con un archivo de musica-local/ si existe
//   stopMusic(ms)        la apaga poco a poco
//   playSfx('pieza')     un efecto (ver efectos.js); con { baja: segundos } la música se hace a un lado
// Los navegadores no dejan sonar nada hasta que se toca la pantalla o una tecla: mientras tanto,
// la canción pedida queda esperando.
import { porPasos } from './sintetizador.js';
import { EFECTOS, hacerEfecto } from './efectos.js';

const files = import.meta.glob('./canciones/*.js', { eager: true, import: 'default' });
const CANCIONES = Object.fromEntries(Object.values(files).map((c) => [c.id, c]));
const KEY = 'nuestro-viaje:silencio';
const VOLUMEN = 0.45;
const VOLUMEN_EFECTOS = 0.55;

let ctx = null;
let master = null; // silencio general
let musicBus = null;
let sfxBus = null;
let wanted = null; // la canción que debería estar sonando
let playing = null; // { id, source, gain }
let muted = false;

try {
  muted = localStorage.getItem(KEY) === '1';
} catch {
  // sin almacenamiento: empieza con sonido
}

/** true cuando el navegador ya dejó sonar. */
export const musicReady = () => ctx?.state === 'running';

function toBuffer({ samples, rate }) {
  const buffer = ctx.createBuffer(1, samples.length, rate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

// ---------- Preparar las canciones ----------
// Hacer una tarda unas décimas de segundo, así que se van armando en pedacitos, primero la que se pidió.

const listas = {}; // id → { samples, rate }, y luego su AudioBuffer
const armando = {}; // id → el generador a medias
let tareas = null;

function avanzar(id, ms) {
  const pasos = (armando[id] ??= porPasos(CANCIONES[id]));
  const end = performance.now() + ms;
  do {
    const { done, value } = pasos.next();
    if (done) {
      listas[id] = value;
      delete armando[id];
      return;
    }
  } while (performance.now() < end);
}

function preparar() {
  if (tareas) return;
  const seguir = () => {
    const faltan = Object.keys(CANCIONES).filter((id) => !listas[id]);
    if (!faltan.length) return (tareas = null);
    const id = faltan.includes(wanted) ? wanted : (faltan.find((f) => armando[f]) ?? faltan[0]);
    avanzar(id, 5);
    if (listas[id] && id === wanted) sync();
    tareas = setTimeout(seguir, 12);
  };
  tareas = setTimeout(seguir, 0);
}

// ---------- Música ----------

function fadeOut(p, ms) {
  const end = ctx.currentTime + ms / 1000;
  p.gain.gain.cancelScheduledValues(ctx.currentTime);
  p.gain.gain.setValueAtTime(p.gain.gain.value, ctx.currentTime);
  p.gain.gain.linearRampToValueAtTime(0, end);
  p.source.stop(end + 0.05);
}

function sync() {
  if (!musicReady() || playing?.id === wanted) return;
  if (playing) fadeOut(playing, 400);
  playing = null;
  if (!wanted || !listas[wanted]) return; // si todavía no está lista, preparar() vuelve a llamar aquí
  if (listas[wanted].samples) listas[wanted] = toBuffer(listas[wanted]);
  const source = ctx.createBufferSource();
  source.buffer = listas[wanted];
  source.loop = true;
  const gain = ctx.createGain();
  source.connect(gain).connect(musicBus);
  source.start();
  playing = { id: wanted, source, gain };
}

// Archivos de audio propios (carpeta musica-local/). Solo suenan con "npm run dev", en esta computadora:
// no entran en git ni en lo que arma "npm run build", para no repartir música ajena con el juego.
const archivos = {}; // nombre → true (cargando o listo) o false (no está)

async function cargarArchivo(nombre) {
  try {
    const res = await fetch(`/musica-local/${nombre}`);
    if (!res.ok || !res.headers.get('content-type')?.startsWith('audio')) return null;
    return await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await res.arrayBuffer());
  } catch {
    return null;
  }
}

// Devuelve lo que hay que tocar: el archivo, o la canción de siempre si no está.
function conArchivo(id, nombre) {
  const clave = `archivo:${nombre}`;
  if (archivos[nombre] === undefined) {
    archivos[nombre] = true;
    cargarArchivo(nombre).then((buffer) => {
      if (buffer) listas[clave] = buffer;
      else archivos[nombre] = false;
      if (wanted !== clave) return;
      if (!buffer) wanted = id;
      sync();
    });
  }
  return archivos[nombre] ? clave : id;
}

export function playMusic(id, archivo) {
  if (!CANCIONES[id]) return console.error(`no existe la canción "${id}"`);
  wanted = import.meta.env.DEV && archivo ? conArchivo(id, archivo) : id;
  preparar();
  sync();
}

export function stopMusic(ms = 800) {
  wanted = null;
  if (playing && ctx) fadeOut(playing, ms);
  playing = null;
}

// ---------- Efectos ----------

const efectos = {};

export function playSfx(id, { baja = 0 } = {}) {
  if (!EFECTOS[id]) return console.error(`no existe el efecto "${id}"`);
  if (!musicReady() || muted) return;
  const source = ctx.createBufferSource();
  source.buffer = efectos[id] ??= toBuffer(hacerEfecto(id));
  source.connect(sfxBus);
  source.start();
  if (!baja) return;
  const g = musicBus.gain;
  g.cancelScheduledValues(ctx.currentTime);
  g.setTargetAtTime(0.12, ctx.currentTime, 0.05);
  g.setTargetAtTime(1, ctx.currentTime + baja, 0.4);
}

// ---------- Permiso del navegador y botón de silencio ----------

async function unlock() {
  if (musicReady() || document.hidden) return;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext ?? window.webkitAudioContext)();
      const bus = (value, to) => {
        const g = ctx.createGain();
        g.gain.value = value;
        g.connect(to);
        return g;
      };
      master = bus(muted ? 0 : 1, ctx.destination);
      musicBus = bus(1, bus(VOLUMEN, master));
      sfxBus = bus(VOLUMEN_EFECTOS, master);
    }
    await ctx.resume();
    sync();
  } catch {
    // el navegador no deja (o no puede) sonar: el juego sigue en silencio
  }
}

export function initMusic(button) {
  // al tocar la pantalla, el permiso para sonar llega hasta que se levanta el dedo
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx?.suspend();
    else if (ctx) unlock();
  });

  const show = () => {
    button?.classList.toggle('apagado', muted);
    button?.setAttribute('aria-pressed', String(muted));
  };
  const toggle = () => {
    muted = !muted;
    master?.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03);
    try {
      localStorage.setItem(KEY, muted ? '1' : '0');
    } catch {
      // no se pudo guardar la preferencia
    }
    show();
  };
  button?.addEventListener('click', toggle);
  window.addEventListener('keydown', (e) => e.code === 'KeyM' && !e.repeat && toggle());
  show();
  preparar();
}
