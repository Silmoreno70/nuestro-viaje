// Carga automáticamente todos los lugares de esta carpeta.
// Para agregar uno nuevo basta con crear otro archivo .json aquí.
import { LEGEND, TILE_NAMES } from '../art/textures.js';

const files = import.meta.glob('./*.json', { eager: true, import: 'default' });

export const PLACES = Object.fromEntries(Object.values(files).map((p) => [p.id, p]));

export const START_PLACE = 'jardin-guerrero';


// Revisión rápida de errores comunes al editar mapas a mano.
for (const place of Object.values(PLACES)) {
  const width = place.mapa[0].length;
  const legend = { ...LEGEND, ...(place.leyenda ?? {}) };
  for (const [ch, tile] of Object.entries(place.leyenda ?? {}))
    if (!TILE_NAMES.includes(tile)) console.error(`[${place.id}] la leyenda dice "${ch}" = "${tile}", y esa casilla no existe`);
  place.mapa.forEach((row, y) => {
    if (row.length !== width)
      console.error(`[${place.id}] la fila ${y} mide ${row.length} y debería medir ${width}`);
    for (const ch of row)
      if (!legend[ch]) console.error(`[${place.id}] letra desconocida "${ch}" en la fila ${y}`);
  });
  for (const s of place.salidas ?? [])
    if (!PLACES[s.a]) console.warn(`[${place.id}] la salida lleva a "${s.a}", que todavía no existe`);
}
