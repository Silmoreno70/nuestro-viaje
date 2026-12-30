// Sintetizador estilo consola portátil de 8 bits: convierte una canción (ver canciones/titulo.js) en audio.
// No usa archivos de sonido ni nada del navegador, así que el juego y "npm run musica" suenan igual.
// Voces: melodía (pulso) con un eco suave, arpegio de acompañamiento (pulso delgado),
// bajo (triángulo de 4 bits) y un platillo muy quedito (ruido).

export const RATE = 22050;

const SEMITONO = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'F#5' → número MIDI. */
export function midi(nota) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(nota);
  if (!m) throw new Error(`nota desconocida: "${nota}"`);
  return 12 * (Number(m[3]) + 1) + SEMITONO[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// 'Em', 'D7', 'C' → bajo y notas del acompañamiento.
export function acorde(nombre) {
  const m = /^([A-G][#b]?)(m?)(7?)$/.exec(nombre);
  if (!m) throw new Error(`acorde desconocido: "${nombre}"`);
  const raiz = midi(`${m[1]}3`);
  const tonos = [0, m[2] ? 3 : 4, 7, ...(m[3] ? [10] : [])];
  // el acompañamiento va entre Sol3 y Fa#4 para no estorbarle a la melodía
  const notas = tonos.map((t) => ((raiz + t - 55 + 120) % 12) + 55).sort((a, b) => a - b);
  const bajo = raiz - 12 < 40 ? raiz : raiz - 12;
  return { clases: tonos.map((t) => (raiz + t) % 12), bajo, quinta: bajo + 7, notas };
}

/** Lee la canción: lista de notas { t, d, m } en tiempos, y acordes por compás. Avisa si algo no cuadra. */
export function leer(cancion) {
  const compases = cancion.melodia.flatMap((renglon) => renglon.split('|').map((c) => c.trim().split(/\s+/)));
  const acordes = cancion.acordes.flatMap((r) => r.trim().split(/\s+/));
  if (compases.length !== acordes.length)
    throw new Error(`[${cancion.id}] hay ${compases.length} compases de melodía y ${acordes.length} acordes`);
  const notas = [];
  compases.forEach((compas, i) => {
    let t = 0;
    for (const pieza of compas) {
      const [nota, d] = pieza.split(':');
      const dur = Number(d);
      if (!(dur > 0)) throw new Error(`[${cancion.id}] compás ${i + 1}: no entiendo "${pieza}"`);
      if (nota !== '-') notas.push({ t: i * cancion.compas + t, d: dur, m: midi(nota), compas: i });
      t += dur;
    }
    if (Math.abs(t - cancion.compas) > 1e-6)
      throw new Error(`[${cancion.id}] el compás ${i + 1} mide ${t} tiempos y debería medir ${cancion.compas}`);
  });
  return { notas, acordes, tiempos: compases.length * cancion.compas };
}

// Suaviza los saltos de la onda cuadrada (PolyBLEP) para que las notas agudas no chillen.
function blep(p, dp) {
  if (p < dp) {
    const x = p / dp;
    return x + x - x * x - 1;
  }
  if (p > 1 - dp) {
    const x = (p - 1) / dp;
    return x * x + x + x + 1;
  }
  return 0;
}

/** Devuelve { samples: Float32Array, rate }: una vuelta completa, lista para repetirse sin corte. */
export function sintetizar(cancion) {
  const pasos = porPasos(cancion);
  for (;;) {
    const { done, value } = pasos.next();
    if (done) return value;
  }
}

/** Lo mismo, pero en pedacitos: el juego la va haciendo entre cuadro y cuadro para no trabarse. */
export function* porPasos(cancion) {
  const { notas, acordes, tiempos } = leer(cancion);
  const porTiempo = (60 / cancion.bpm) * RATE;
  const total = Math.round(tiempos * porTiempo);
  const out = new Float32Array(total);

  // Las colas que pasan del final caen al principio: por eso la repetición no se nota.
  const voz = (t, d, freq, vol, { onda, ciclo = 0.5, ataque = 0.004, cae = 0, suelta = 0.05, vibrato = 0 }) => {
    const inicio = Math.round(t * porTiempo);
    const cuerpo = Math.round(d * porTiempo);
    const cola = Math.round(suelta * RATE);
    let fase = 0;
    for (let i = 0; i < cuerpo + cola; i++) {
      const s = i / RATE;
      const vib = vibrato && s > 0.22 ? 1 + vibrato * Math.sin((s - 0.22) * 2 * Math.PI * 5.5) : 1;
      const dp = (freq * vib) / RATE;
      let x;
      if (onda === 'triangulo') {
        x = Math.round((4 * Math.abs(fase - 0.5) - 1) * 7.5) / 7.5; // 16 escalones, como la consola
      } else {
        x = (fase < ciclo ? 1 : -1) + blep(fase, dp) - blep((fase - ciclo + 1) % 1, dp) - (2 * ciclo - 1);
      }
      let env = Math.min(1, s / ataque) * (cae ? Math.max(0.35, Math.exp(-s * cae)) : 1);
      if (i > cuerpo) env *= 1 - (i - cuerpo) / cola;
      out[(inicio + i) % total] += x * env * vol;
      fase = (fase + dp) % 1;
    }
  };

  const eco = cancion.eco ?? 0.045;
  const melodia = { onda: 'pulso', ciclo: cancion.brillo ? 0.25 : 0.5, cae: 1.1, suelta: 0.08, vibrato: 0.005 };
  for (const n of notas) {
    voz(n.t, n.d * 0.92, hz(n.m), 0.2, melodia);
    voz(n.t + 0.75, n.d * 0.8, hz(n.m), eco, { ...melodia, ciclo: 0.25 }); // eco
    if (cancion.eco) voz(n.t + 1.5, n.d * 0.7, hz(n.m), eco * 0.5, { ...melodia, ciclo: 0.25 });
    yield;
  }

  // golpe grave: un triángulo que cae rápido de tono
  const golpe = (t, vol) => {
    const inicio = Math.round(t * porTiempo);
    const largo = RATE * 0.16;
    let fase = 0;
    for (let i = 0; i < largo; i++) {
      out[(inicio + i) % total] += (4 * Math.abs(((fase + 0.25) % 1) - 0.5) - 1) * vol * (1 - i / largo);
      fase = (fase + (50 + 110 * Math.exp(-i / (RATE * 0.025))) / RATE) % 1;
    }
  };

  let semilla = 1;
  const platillo = (t, vol) => {
    const inicio = Math.round(t * porTiempo);
    let previo = 0;
    for (let i = 0; i < RATE * 0.04; i++) {
      semilla = (semilla * 16807) % 2147483647;
      const r = (semilla / 2147483647) * 2 - 1;
      out[(inicio + i) % total] += (r - previo) * 0.5 * vol * (1 - i / (RATE * 0.04));
      previo = r;
    }
  };

  // tarola: ruido más largo y grueso que el platillo
  const tarola = (t, vol) => {
    const inicio = Math.round(t * porTiempo);
    const largo = RATE * 0.11;
    let suave = 0;
    for (let i = 0; i < largo; i++) {
      semilla = (semilla * 16807) % 2147483647;
      suave = suave * 0.35 + ((semilla / 2147483647) * 2 - 1) * 0.65;
      out[(inicio + i) % total] += suave * vol * (1 - i / largo) ** 2;
    }
  };

  // Acompañamientos ("patron" de la canción). Cada uno toca un compás que empieza en el tiempo t.
  const bajoDe = (t, d, m, vol) => voz(t, d, hz(m), vol, { onda: 'triangulo', suelta: 0.07 });
  const pulso = (t, d, m, vol, cae = 5) => voz(t, d, hz(m), vol, { onda: 'pulso', ciclo: 0.25, cae, suelta: 0.06 });
  const colchon = (t, d, a, vol) => a.notas.forEach((m) => voz(t, d, hz(m), vol, { onda: 'pulso', ciclo: 0.5, ataque: 0.15, suelta: 0.2 }));
  const PATRONES = {
    // pum – chas – chas
    vals(t, a, i, f, nombre) {
      bajoDe(t, 1.7, i % 2 && !nombre.endsWith('7') ? a.quinta : a.bajo, 0.26);
      [0, 1, 2, 1].forEach((n, k) => pulso(t + 1 + k * 0.5, 0.4, a.notas[n], 0.06));
      platillo(t + 1, 0.035);
      platillo(t + 2, 0.025);
    },
    // el vals del final: empieza solito y termina con todo
    final(t, a, i, f) {
      bajoDe(t, f === 1 ? 2.8 : 1.8, a.bajo, 0.24);
      [0, 1, 2, 0, 1, 2].forEach((n, k) => pulso(t + k * 0.5, 0.45, a.notas[n] + (k > 2 ? 12 : 0), 0.035 + f * 0.007, 3.5));
      if (f > 1) {
        bajoDe(t + 2, 0.9, a.quinta, 0.2);
        colchon(t, 2.9, a, 0.012 + f * 0.004);
      }
      if (f > 2) {
        golpe(t, 0.17);
        platillo(t + 1, 0.05);
        platillo(t + 2, 0.05);
      }
    },
    balada(t, a, i, f) {
      const [x, y, z] = a.notas;
      [x, y, z, y, x, y, z, y].forEach((m, k) => pulso(t + k * 0.5, 0.42, m + (f === 3 && k % 4 === 2 ? 12 : 0), 0.045 + f * 0.007, 4));
      if (f === 1) return bajoDe(t, 3.7, a.bajo, 0.2);
      bajoDe(t, 1.9, a.bajo, 0.24);
      bajoDe(t + 2, 1.4, a.quinta, 0.22);
      bajoDe(t + 3.5, 0.45, a.bajo, 0.2);
      golpe(t, 0.16);
      if (f < 3) return;
      colchon(t, 3.8, a, 0.022);
      golpe(t + 2, 0.13);
      platillo(t + 1, 0.05);
      platillo(t + 3, 0.05);
    },
    paseo(t, a) {
      bajoDe(t, 1.4, a.bajo, 0.23);
      bajoDe(t + 2, 1.4, a.quinta, 0.21);
      for (const b of [1, 3]) a.notas.slice(0, 3).forEach((m) => pulso(t + b, 0.4, m, 0.03));
      pulso(t + 1.5, 0.35, a.notas[1], 0.035);
      pulso(t + 3.5, 0.35, a.notas[2], 0.035);
      for (const b of [1, 3]) platillo(t + b, 0.025);
    },
    marcha(t, a) {
      [a.bajo, a.bajo + 12, a.quinta, a.bajo + 12].forEach((m, k) => bajoDe(t + k, 0.7, m, 0.23));
      for (let k = 0; k < 4; k++) a.notas.slice(0, 3).forEach((m) => pulso(t + k + 0.5, 0.3, m, 0.028, 7));
      golpe(t, 0.15);
      golpe(t + 2, 0.15);
      for (let k = 0; k < 8; k++) platillo(t + k * 0.5, k % 4 === 2 ? 0.07 : 0.022);
    },
    // bajo al galope y batería sin descanso; sube de fuerza con "intensidad"
    carrera(t, a, i, f) {
      for (let k = 0; k < 4; k++) {
        bajoDe(t + k, 0.4, a.bajo, 0.25);
        bajoDe(t + k + 0.5, 0.2, a.bajo, 0.21);
        bajoDe(t + k + 0.75, 0.2, k === 3 ? a.quinta : a.bajo + 12, 0.21);
        golpe(t + k, 0.17);
        platillo(t + k + 0.5, 0.06);
        if (f > 1) [0.25, 0.75].forEach((x) => platillo(t + k + x, 0.025));
      }
      tarola(t + 1, 0.16);
      tarola(t + 3, 0.16);
      // acordes a contratiempo; al final, arpegio en dieciseisavos
      for (const b of [0, 1.5, 2.5]) a.notas.slice(0, 3).forEach((m) => pulso(t + b, 0.3, m, 0.026, 8));
      if (f > 2) for (let k = 0; k < 16; k++) pulso(t + k / 4, 0.2, a.notas[k % 3] + 12, 0.02, 9);
      // cada ocho compases, un redoble que empuja a la parte que sigue
      if (i % 8 === 7) for (let k = 0; k < 4; k++) tarola(t + 3 + k / 4, 0.09 + k * 0.03);
    },
    tropical(t, a) {
      // bajo sincopado: 1, el "y" del 2, y el 4
      [[0, 1.2, a.bajo], [1.5, 0.8, a.quinta], [3, 0.8, a.bajo + 12]].forEach(([b, d, m]) => bajoDe(t + b, d, m, 0.25));
      for (const b of [0.5, 1, 2.5, 3]) a.notas.slice(0, 3).forEach((m) => pulso(t + b, 0.22, m, b % 1 ? 0.034 : 0.024, 8));
      golpe(t, 0.14);
      golpe(t + 2.5, 0.1);
      for (let k = 0; k < 8; k++) platillo(t + k * 0.5, k % 2 ? 0.045 : 0.02); // maracas
    },
    amanecer(t, a) {
      bajoDe(t, 3.8, a.bajo, 0.18);
      colchon(t, 3.9, a, 0.018);
      [0, 1, 2, 1].forEach((n, k) => pulso(t + k + 0.5, 0.9, a.notas[n] + 12, 0.035, 2.5));
    },
    agua(t, a) {
      bajoDe(t, 3.6, a.bajo, 0.18);
      // gotas en tresillos que suben y bajan
      [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1].forEach((n, k) => pulso(t + k / 3, 0.3, n === 3 ? a.notas[0] + 24 : a.notas[n] + 12, 0.032, 6));
    },
  };
  const patron = PATRONES[cancion.patron];
  if (!patron) throw new Error(`[${cancion.id}] no existe el patrón "${cancion.patron}"`);
  const fuerza = cancion.intensidad?.replace(/\s/g, '');
  if (fuerza && fuerza.length !== acordes.length) throw new Error(`[${cancion.id}] "intensidad" debe tener ${acordes.length} números`);
  for (const [i, nombre] of acordes.entries()) {
    patron(i * cancion.compas, acorde(nombre), i, Number(fuerza?.[i] ?? 1), nombre);
    yield;
  }

  // volumen parejo entre canciones, sin saturar
  let pico = 0;
  let suma = 0;
  for (const x of out) {
    pico = Math.max(pico, Math.abs(x));
    suma += x * x;
  }
  const ganancia = Math.min(0.85 / pico, 0.2 / Math.sqrt(suma / total));
  for (let i = 0; i < total; i++) out[i] *= ganancia;
  return { samples: out, rate: RATE };
}
