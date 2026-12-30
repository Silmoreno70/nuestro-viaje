# Nuestro viaje

Juego web estilo RPG retro (resolución de consola portátil de 8 bits, 160×144) que recorre los lugares que hemos visitado juntos. Hecho con [Phaser 3](https://phaser.io) y [Vite](https://vite.dev).

## Correrlo

```powershell
npm install
npm run dev
```

Abre http://localhost:5173. Como usa `--host`, también se puede abrir desde el celular en la misma red Wi‑Fi con la IP que muestra la terminal.

**Controles:** flechas o WASD para moverse · Z / Enter / Espacio = A · X / Esc = B. En el celular se usan la cruceta y los botones de la carcasa. Con B (fuera de un diálogo) se abre la rueda con las piezas encontradas.

La partida se guarda sola en el navegador en cada paso.

## Estructura

```
src/
  places/        ← un archivo .json por lugar (aquí se edita casi todo)
referencias/     fotos y vistas satelitales en las que se basa cada mapa
  data/textos.json  textos generales (lo que dice él, caminos cerrados)
  data/piezas.json  las piezas de la rueda y en qué lugar va cada una
  data/boletos.json los destinos de la taquilla que aparece al terminar
  art/           arte provisional dibujado con código + paleta de colores
  scenes/        pantalla de título, mundo, taza, rueda, viaje en van, columpio, viaje a Oaxaca (con la chancla, el atardecer y el regreso), motoneta, viaje en globo, su minijuego, el snorkel, el final y la taquilla
  music/         canciones, efectos de sonido, el sintetizador y el reproductor
  systems/       controles, diálogos y guardado
```

## Editar un lugar

Cada lugar es un archivo en `src/places/`. Los que existen se cargan solos.

```jsonc
{
  "id": "jardin-guerrero",        // nombre interno, sin espacios
  "nombre": "Jardín Guerrero",    // aparece al entrar
  "mapa": [ "TTTT...", ... ],     // una letra por casilla; todas las filas del mismo largo
  "inicio": { "x": 9, "y": 13, "dir": "arriba" },
  "descripciones": { "B": ["Una banca..."] },  // qué se lee al revisar ese tipo de casilla
  "objetos": [ ... ],
  "salidas": [ { "x": 9, "y": 1, "a": "museo-calendario", "llegada": { "x": 5, "y": 7, "dir": "arriba" } } ],
  "companero": ["..."]            // opcional: lo que él dice en este lugar
}
```

Las coordenadas empiezan en 0, arriba a la izquierda. `x` es la columna y `y` la fila.

### Letras del mapa

| Letra | Casilla | ¿Se puede pisar? |
| --- | --- | --- |
| `.` | pasto | sí |
| `*` | flores | sí |
| `P` | camino de cantera | sí |
| `S` | calle empedrada | sí |
| `T` | árbol | no |
| `B` | banca | no |
| `L` | farol | no |
| `R` | techo | no |
| `W` | pared | no |
| `V` | ventana | no |
| `D` | puerta | sí |
| `f` | piso de madera | sí |
| `r` | alfombra roja | sí |
| `w` | pared interior | no |
| `c` | pared con calendario | no |
| `k` | pared con cuadro | no |
| `x` | vitrina | no |
| `e` | tapete de salida | sí |
| `H` | seto de laureles (donde termina, se dibujan solos los troncos blancos) | no |
| `J` | jardinera amarilla | no |
| `A` | adoquín rojo | sí |
| `G` | franja de piedra gris | sí |
| `O` | círculo grabado en la cantera | sí |
| `m` | muro blanco encalado | no |
| `y` | muro con hiedra | no |
| `u` | piso bajo un arco (el hueco de la portada) | sí |
| `b` | piso de barro en diagonal | sí |
| `M` | arbusto redondo en maceta | no |
| `Q` | fachada crema | no |
| `K` | ventana con reja en fachada crema | no |
| `U` | portón del museo | sí |
| `Y` | muro grueso visto desde arriba (paredes entre cuartos y pasillos) | no |
| `F` | maceta con geranios | no |
| `Z` | helecho en maceta | no |
| `N` | mesa horizontal con mantel | no |
| `E` | mesa vertical con mantel (dos `E` juntas forman una mesa ancha) | no |
| `h` | silla | no |
| `q` | muro rosado (taller) | no |
| `v` | ventana con marco verde y cortinas | no |
| `X` | puerta verde del taller | sí |
| `n` | muro rosado con nichos de piezas blancas | no |
| `t` | piso de mosaico tipo talavera | sí |
| `o` | piso claro del taller | sí |
| `z` | muro azul pálido | no |
| `j` | muro azul con repisas | no |
| `I` | muro azul con perchero en zigzag | no |
| `C` | barra rosada | no |
| `d` | barra con vitrina | no |
| `a` | mesa con mantel de cuadritos verdes | no |
| `s` | silla de metal verde | no |
| `l` | mesa larga blanca | no |
| `i` | banco de madera | no |
| `p` | mesa de triplay | no |
| `g` | costilla de Adán en maceta | no |
| `(` `)` | arco rosado entre dos cuartos (siempre juntos: `()`) | sí |

### Letras propias de un lugar

Un lugar puede tener `"leyenda"` para darle otro significado a sus letras (las globales ya se acabaron). La Sierra de Querétaro usa:

| Letra | Casilla | ¿Se puede pisar? |
| --- | --- | --- |
| `.` | pasto de monte | sí |
| `t` | tierra roja | sí |
| `e` | escalones de lajas | sí |
| `m` | maguey | no |
| `b` | matorral | no |
| `h` | matorral que sí se atraviesa (camino escondido; solo se le asoma un poco de tierra abajo) | sí |
| `r` | piedra grande | no |
| `T` | encino | no |
| `n` | mar de nubes | no |
| `k` | orilla del mirador (piedras con nubes detrás) | no |

Con `"niebla": true` pasa neblina despacio sobre el mapa.

### Objetos

| `tipo` | Qué es |
| --- | --- |
| `recuerdo` | Brillo en el piso. Se lee parado encima o de frente. Al leerlo queda marcado como visto. |
| `letrero` | Placa dorada. |
| `fuente` | Fuente lobulada de 3×3 casillas. |
| `fuentecita` | Fuente redonda pequeña con esfera (1 casilla). |
| `estatua` | Estatua de bronce sobre pedestal (2×2 casillas; el dibujo sobresale hacia arriba). |
| `portada` | Portada blanca con remate y cruz, de 6 casillas de ancho. Se pone sobre una fila de muro `m` con dos `u` al centro para el arco. |
| `fuente-patio` | Fuente redonda con borde de talavera y estatua blanca (2×2). |
| `mesa` | Mesa de café con sombrilla. |
| `cipres` | Ciprés alto (1 casilla de base, se ve de 3 de alto). |
| `arbol` | Árbol grande de patio (2×2 de base; la copa es más ancha). |
| `taza` | La taza sobre la mesa del taller. La primera vez dice `antes` y abre la escena: ella pinta el globo aerostático (`pista` es el letrero de arriba), la taza gira y el gato muestra el letrero con `mensaje` (hasta 3 renglones de 8 letras). Luego dice `pregunta` y ella pinta la casilla Sí o No (`pistaRespuesta`); se dice `si` o `no` (con `no` se vuelve a preguntar). Después del sí, dice `despues`. El dibujo de la taza está en `src/art/taza.js`. |
| `pieza` | Pieza de la rueda escondida (`pieza`: id de `data/piezas.json`). No se ve: solo un destello de vez en cuando. Se encuentra revisando esa casilla con A; dice `dialogo` y luego "¡Encontraste…!" y muestra la rueda. Conviene ponerla sobre algo que se pueda revisar (una jardinera, una vitrina, una repisa). |
| `van` | La van estacionada (`transporte`: id de `data/transportes.json`; `ruta`: casillas por donde llega manejando). También sirve para el autobús (`"sprite": "autobus-arriba"`, `"h": 3`). Solo aparece cuando ya llegó (con `"siempre": true` está desde el principio; `angulo`: 0 mira hacia arriba, 180 hacia abajo). Al revisarla pregunta `subir` con Sí/No y, con Sí, empieza el viaje. |
| `columpio` | El árbol torcido de la cima con el columpio (3 casillas de base). Abre la escena: dice `antes`, ella se columpia sobre el mar de nubes (A impulsa, B baja) y después de impulsarse 3 veces dice `dialogo`. |
| `motoneta` | Abre el juego de la motoneta (pregunta `subir` con Sí/No). Lleva los mismos campos que `motoneta` en `transportes.json`. Para cuando exista Zicatela. |
| `pena` | La peña naranja saliendo de las nubes (3×2, solo de adorno). |
| `taquilla` | La taquilla de boletos (2×1 casillas; se le habla de frente). Aparece en todos los lugares después del final, para ir directo a cualquiera o repetir un viaje. Los destinos están en `data/boletos.json`. |
| `nota` | Invisible; sirve para poner texto en cualquier casilla. |

Un lugar puede tener `companeroDespues` (`tras`: id de un recuerdo o de la taza; `dialogo`): lo que dice él una vez que eso ya pasó.

`dialogo` es una lista: cada texto empieza un cuadro nuevo y, si no cabe, se parte solo.

Ella es la protagonista, pero todos los textos los dice él y le habla de tú ("Querías lavar tu chancla...").

## La música y los sonidos

Todo es original y se genera con código (`src/music/`); no hay archivos de audio.

- `canciones/`: una por archivo, escritas como texto. `E5:1.5` es la nota Mi de la quinta octava durante tiempo y medio, `-` es silencio y `|` separa los compases. `patron` elige el acompañamiento. Un archivo nuevo se carga solo.
- `sintetizador.js`: las convierte en sonido estilo consola de 8 bits.
- `efectos.js`: los sonidos cortos (diálogos, conchas, choques, piezas, fuegos artificiales...).
- `index.js`: `playMusic`, `stopMusic` y `playSfx`.

| Canción | Dónde suena |
| --- | --- |
| `titulo` | pantalla de título |
| `paseo` | Jardín Guerrero, taller y Puebla |
| `museo` | Museo del Calendario y el atardecer en motoneta |
| `viaje` | van, autobuses, avión, tren y el juego del globo |
| `sierra` | la Sierra, el columpio y el globo amarrado |
| `playa` | delfines, chancla, Nayarit y la lancha |
| `motoneta` | el juego de la motoneta |
| `snorkel` | bajo el agua |
| `carrusel` | el carrusel (la del título, más rápida) |
| `estrella` | el final (la del título, lenta y creciendo) |

Un lugar pone su música con `"musica": "paseo"` en su `.json`; las escenas la piden al empezar.

Un lugar también puede usar un archivo de audio tuyo: prepáralo con `node herramientas/archivo.mjs "C:/ruta/cancion.wav" museo-v2.wav 0.8` (el número es la velocidad, sin cambiar el tono), que lo deja en `musica-local/`, y agrega `"musicaLocal": "museo-v2.wav"` en su `.json`. Solo suena con `npm run dev`; no se guarda en git ni entra en `npm run build`, donde suena la canción de `musica`. Así no se reparte música ajena con el juego.

`npm run musica` revisa que los compases midan lo que deben y hace un `.wav` de cada canción en `musica-wav/`, para escucharlas sin abrir el juego.

El navegador no deja sonar nada hasta la primera pulsación; por eso el título empieza con "Presiona A". La nota musical de la carcasa (o la tecla M) silencia todo, y se acuerda para la próxima vez.

## Publicarlo

```powershell
npm run build
```

Sube la carpeta `dist/` a GitHub Pages o Netlify y comparte el link.

## Las piezas de la rueda

| Pieza | Dónde está |
| --- | --- |
| Base | Jardín Guerrero: en una jardinera amarilla del pasillo derecho. |
| Cuarto 1 | Museo del Calendario: en una vitrina del cuarto del frente a la derecha. |
| Cuarto 2 | Taller de cerámica: en las repisas del taller azul. |
| Cuarto 3 | Sierra de Querétaro: debajo de una piedra, entrando por los matorrales falsos a media subida. |
| Asientos | Isla del Coral: se encuentran haciendo snorkel, al final del viaje en globo. |
| Cuarto 4 | Zicatela: se gana en el juego de la motoneta al llegar (juntando 10 conchas o llegando a la meta). |

## Los transportes

`src/data/transportes.json` dice qué piezas pide cada transporte (`requiere`) y a dónde lleva (`destino`). Al juntarlas, la van llega manejando al Jardín Guerrero; si ella está en otro lugar, se oye el claxon (`aviso`) y la llegada se ve al entrar al jardín. Textos: `llegada`, `subir` (la pregunta Sí/No), `camino` (durante el viaje), `curvas` (en la carretera de la sierra), `descompuso` y `reparada` (a media sierra la van se detiene echando humo, la arreglan y sigue), `fin` y `finPendiente` (si el destino todavía no existe).

Un transporte con `"escena"` usa otra escena de viaje. El de Oaxaca (`avion-oaxaca`, `"escena": "Oaxaca"`) pide las piezas del centro y la de la Sierra: al encontrar la de la Sierra se avisa que hay que regresar a Querétaro, y en el jardín llega el autobús. El viaje: autobús al aeropuerto de la Ciudad de México (`autobus`), su primer vuelo con turbulencias ligeras (`avion`, `turbulencia`, `aterrizaje`) y el mar de Puerto Escondido con delfines (`delfines`), y un paseo por la playa donde una ola se lleva la chancla de ella (`chancla`, `chanclaMar`).

Al llegar a Zicatela, después de los delfines, se juega **el juego de la motoneta** (campo `motoneta` de `avion-oaxaca`) mientras falte su `pieza`: la carretera avanza sola, se esquivan los coches (los dos carriles de la izquierda vienen de frente) y se gana juntando `conchas` o llegando a la meta. Con 3 choques se pierde y pregunta si intentarlo otra vez. Textos: `intro`, `gana`, `pierde`.

Después (se gane, se pierda o ya se tenga la pieza) viene **el paseo en la motoneta por la costera al atardecer**, de lado: el sol se mete en el mar, palmeras a contraluz y gaviotas (`atardecer`). Luego **el regreso al avión**: llegan en la motoneta a la pista, se suben (`vuelta`) y el avión despega ya de noche; `fin` se dice volando, y el viaje termina de vuelta en el jardín (el `destino` de este transporte solo lleva `nombre`, para el letrero de llegada). El arte está en `src/art/atardecer.js`.

**El viaje en globo** (`globo-nayarit`, `"escena": "Globo"`) pide las cinco piezas de los cuartos y la base. Al juntarlas llega otro autobús al jardín y el de Oaxaca se va (el objeto van acepta `"seVaCon": "<id de transporte>"`: deja de verse cuando ese transporte llega). El viaje: autobús al acueducto (`autobus`), el globo amarrado que sube y baja (`globo`, `amarrado`) hasta que se suelta la cuerda, el minijuego de volar hasta Nayarit esquivando aves (`juego`: `intro`, `gana`, `pierde` y, si se quiere, `pieza`; se sube manteniendo A o ↑), el globo baja en la playa de Nayarit (`nayarit`), la lancha con ballenas (`lancha`, `ballenas`), la llegada a la Isla del Coral (`isla`) y **el snorkel** (`snorkel`), mientras falten los asientos: bajo el agua, con peces y corales, se nada con las flechas (↓ para sumergirse; hay que salir a respirar; mientras se lee un texto no se gasta el aire) y en los brillos de la arena se busca con A. Los textos de lo que hay en cada brillo están en `snorkel.hallazgos`; los asientos están en el último. Al final, `fin`. Escenas: `GloboScene` (reutiliza `OaxacaScene`), `GloboJuegoScene` y `SnorkelScene`; arte en `src/art/globo.js` y `src/art/snorkel.js`.

**El final** (`tren-puebla`, `"escena": "Tren"`, `"auto": true`). Al encontrar la sexta pieza, la pantalla de la rueda festeja: da una vuelta, salen destellos y dice "¡Al fin! ¡Completaste la rueda!". Al cerrarla sale `aviso` y el tren arranca solo, porque un transporte con `auto` no necesita van. El viaje: `tren` y `volcanes` (el Popocatépetl y el Iztaccíhuatl), y al llegar a Puebla, `llegada`. Ahí está el mapa `puebla` (`src/places/puebla.json`) con:
- **El carrusel** (objeto `carrusel`: `subir`, `dialogo`), que abre `CarruselScene`.
- **La base de la Estrella** (objeto `estrella`):
  - Sin las seis piezas dice `falta`.
  - Con ellas pregunta `colocar`: la ruedita armada sube, brilla y crece hasta ser la Estrella de Puebla (`puesta`).
  - Luego pregunta `subir` y abre el final (`EstrellaScene`): de noche, la rueda girando con su cabina roja subiendo y fuegos artificiales. Sale el mensaje (`final.mensaje`, un cuadro por frase, de hasta 3 renglones de 17 letras; si no cabe, sigue en el siguiente) y termina con `final.continuara`.
  - Después se puede seguir paseando por Puebla y volver a subirse.
- **La taquilla** aparece al terminar el mensaje, y desde entonces hay una en cada lugar. Con un boleto se va directo a otro lugar, o se repite Zicatela, el vuelo en globo o la Isla del Coral (con sus juegos); al terminar esos viajes se regresa al Jardín Guerrero. Los destinos y el aviso están en `src/data/boletos.json`; la lista es `BoletosScene` y el dibujo, `src/art/taquilla.js`.

Arte en `src/art/puebla.js`; la Estrella armada (patas, aro y cabinas) está en `src/scenes/estrella.js`.

Un transporte con `"regreso": true` (como `van-centro`, estacionada en la Sierra) no necesita piezas: el viaje va del bosque a la ciudad, sin curvas, y deja a los dos junto a la van del jardín.

## Pendiente

- Arte definitivo: tileset y sprites de nosotros dos (hoy son provisionales, dibujados con código).
- Los demás lugares del recorrido.
