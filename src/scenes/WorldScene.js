import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { LEGEND, SOLID, TILE, tileIndex } from '../art/textures.js';
import { PLACES } from '../places/index.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, currentDirection, clearPresses } from '../systems/controls.js';
import { state, saveGame, normDir } from '../systems/state.js';
import TEXTOS from '../data/textos.json';
import PIEZAS from '../data/piezas.json';
import TRANSPORTES from '../data/transportes.json';
import BOLETOS from '../data/boletos.json';
import { buildEstrella } from './estrella.js';
import { playMusic, playSfx, stopMusic } from '../music/index.js';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const STEP_MS = 200;
const SPRITE_Y = -4; // los personajes se dibujan un poco arriba para que "pisen" su casilla

// Tipos de objeto que se pueden poner en "objetos" de cada lugar.
// x, y es la casilla de arriba a la izquierda; el dibujo puede ser más alto que w × h.
const TIPOS = {
  fuente: { w: 3, h: 3, solido: true, sprite: 'fuente' },
  fuentecita: { w: 1, h: 1, solido: true, sprite: 'fuentecita' },
  estatua: { w: 2, h: 2, solido: true, sprite: 'estatua' },
  portada: { w: 6, h: 1, solido: false, sprite: 'portada' }, // va sobre una fila de muro con el hueco del arco
  'fuente-patio': { w: 2, h: 2, solido: true, sprite: 'fuente-patio' },
  mesa: { w: 1, h: 1, solido: true, sprite: 'mesa' },
  cipres: { w: 1, h: 1, solido: true, sprite: 'cipres' },
  arbol: { w: 2, h: 2, solido: true, sprite: 'arbol' }, // árbol grande de patio
  taza: { w: 1, h: 1, solido: true, sprite: 'taza' }, // abre la escena de la taza (ver TazaScene)
  letrero: { w: 1, h: 1, solido: true, sprite: 'placa' },
  recuerdo: { w: 1, h: 1, solido: false, sprite: 'brillo' },
  van: { w: 1, h: 2, solido: true, sprite: 'van-arriba' }, // aparece estacionada cuando su viaje ya se desbloqueó
  pena: { w: 3, h: 2, solido: true, sprite: 'pena' }, // la peña entre las nubes (Sierra)
  columpio: { w: 3, h: 1, solido: true, sprite: 'columpio' }, // árbol torcido con columpio; abre ColumpioScene
  motoneta: { w: 1, h: 1, solido: true, sprite: 'motoneta' }, // abre el juego de la motoneta (MotonetaScene)
  carrusel: { w: 3, h: 3, solido: true, sprite: 'carrusel-0' }, // abre CarruselScene
  estrella: { w: 6, h: 2, solido: true, sprite: null }, // la base de la Estrella de Puebla (ver placeEstrella)
  taquilla: { w: 2, h: 1, solido: true, sprite: 'taquilla' }, // boletos a todos los lugares; aparece al terminar el juego
  pieza: { w: 1, h: 1, solido: false, sprite: null }, // pieza de la rueda escondida; se encuentra revisando esa casilla
  nota: { w: 1, h: 1, solido: true, sprite: null },
};

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;
const viewOf = (dir) => (dir === 'left' || dir === 'right' ? 'side' : dir);

export default class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  create() {
    clearPresses();
    this.busy = false;

    const place = PLACES[state.lugar];
    this.place = place;
    this.legend = { ...LEGEND, ...(place.leyenda ?? {}) }; // un lugar puede darle otro significado a sus letras
    state.piezas ??= [];
    this.letters = place.mapa.map((row) => [...row]);
    this.mapW = this.letters[0].length;
    this.mapH = this.letters.length;

    const data = this.letters.map((row, y) => row.map((ch, x) => tileIndex(this.autoTile(x, y))));
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tiles = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0);
    map.createLayer(0, tiles, 0, 0).setDepth(-1);

    this.objects = (place.objetos ?? []).map((o) => this.createObject(o));

    // Si el mapa cambió y la partida guardada quedó dentro de algo sólido, volver al inicio del lugar.
    if (this.isBlocked(state.x, state.y) && place.inicio) {
      Object.assign(state, { x: place.inicio.x, y: place.inicio.y, dir: normDir(place.inicio.dir ?? 'down') });
    }

    this.player = this.createCharacter('ella', state.x, state.y, state.dir);
    const spot = this.followerSpot(state.x, state.y, state.dir);
    this.follower = this.createCharacter('el', spot.x, spot.y, state.dir);
    this.follower.setVisible(spot.x !== state.x || spot.y !== state.y);

    this.setupCamera();
    if (place.niebla) this.addMist();
    this.dialog = new Dialog(this);
    // La música del lugar; al volver de otra escena (un viaje, un juego) se vuelve a poner.
    this.placeMusic();
    const back = () => setTimeout(() => this.scene.isActive() && this.placeMusic(), 0);
    this.events.on(Phaser.Scenes.Events.RESUME, back);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, back));
    this.showBanner(place.nombre);
    this.showCounters();
    this.checkUnlocks();
    this.announceBooth();
    this.cameras.main.fadeIn(250, 0, 0, 0);
  }

  // state.lugar y no this.place: si al volver de un viaje se cambia de lugar, ya suena la del nuevo.
  placeMusic() {
    const { musica, musicaLocal } = PLACES[state.lugar];
    if (musica) playMusic(musica, musicaLocal);
    else stopMusic();
  }

  // ---------- Construcción ----------

  setupCamera() {
    const cam = this.cameras.main;
    const { width: SW, height: SH } = this.scale;
    const W = this.mapW * TILE;
    const H = this.mapH * TILE;
    const bx = W < SW ? (W - SW) / 2 : 0;
    const by = H < SH ? (H - SH) / 2 : 0;
    cam.setBounds(bx, by, Math.max(W, SW), Math.max(H, SH));
    this.followPlayer();
  }

  // La cámara sigue a la jugadora; smooth = regresar deslizándose (después de seguir a otra cosa).
  followPlayer(smooth = false) {
    const cam = this.cameras.main;
    cam.startFollow(this.player, true, smooth ? 0.1 : 1, smooth ? 0.1 : 1, -TILE / 2, -(TILE / 2 - SPRITE_Y));
    if (smooth) this.time.delayedCall(900, () => cam.setLerp(1, 1));
  }

  // Algunas casillas cambian según sus vecinas: el seto muestra troncos donde termina.
  autoTile(x, y) {
    const name = this.tileAt(x, y);
    const below = this.tileAt(x, y + 1);
    if (name === 'hedge' && below && below !== 'hedge') return 'hedgeEdge';
    if (name === 'roof' && below === 'roof') return 'roofInner';
    if (name === 'tableH' && this.tileAt(x, y - 1) === 'chair') return 'tableHSeat';
    if (name === 'tableV') {
      if (this.tileAt(x + 1, y) === 'tableV') return 'tableVL';
      if (this.tileAt(x - 1, y) === 'tableV') return 'tableVR';
    }
    return name;
  }

  createObject(raw) {
    const base = TIPOS[raw.tipo] ?? TIPOS.nota;
    const obj = { ...base, ...raw, id: raw.id ?? `${this.place.id}:${raw.x},${raw.y}` };
    if (obj.tipo === 'taza' && state.vistos.includes(obj.id)) obj.sprite = 'taza-pintada';
    if (obj.sprite) {
      const flat = obj.tipo === 'recuerdo';
      obj.image = this.add
        .sprite((obj.x + obj.w / 2) * TILE, (obj.y + obj.h) * TILE, obj.sprite)
        .setOrigin(0.5, 1) // centrado sobre su base: un dibujo puede ser más ancho que sus casillas
        .setDepth(flat ? 0 : (obj.y + obj.h) * TILE);
      if (flat) {
        obj.image.play('brillo');
        if (state.vistos.includes(obj.id)) obj.image.setAlpha(0.45);
      }
    }
    if (obj.tipo === 'pieza' && !state.piezas.includes(obj.pieza)) obj.glint = this.addGlint(obj.x, obj.y);
    if (obj.tipo === 'van') this.parkVan(obj);
    if (obj.tipo === 'taquilla') this.setBooth(obj, state.vistos.includes('final') && state.vistos.includes('taquilla:aviso'));
    if (obj.tipo === 'carrusel') {
      let f = 0;
      this.time.addEvent({ delay: 380, loop: true, callback: () => obj.image.active && obj.image.setTexture(`carrusel-${(f ^= 1)}`) });
    }
    if (obj.tipo === 'estrella') this.buildEstrellaBase(obj);
    return obj;
  }

  // La van solo está (se ve y estorba) si ya llegó; con "siempre" está desde el principio.
  // Con "seVaCon" se va (deja de verse) cuando llega el transporte con ese id.
  parkVan(obj) {
    const gone = obj.seVaCon && state.vistos.includes(`${obj.seVaCon}:llego`);
    const here = !gone && (Boolean(obj.siempre) || state.vistos.includes(`${obj.transporte}:llego`));
    obj.image
      ?.setOrigin(0.5)
      .setPosition((obj.x + obj.w / 2) * TILE, (obj.y + obj.h / 2) * TILE)
      .setAngle(obj.angulo ?? 180) // el dibujo mira hacia arriba; 180 = estacionada mirando hacia abajo
      .setDepth((obj.y + obj.h) * TILE)
      .setVisible(here);
    obj.solido = here;
  }

  setBooth(obj, open) {
    obj.image.setVisible(open);
    obj.solido = open;
  }

  // La primera vez después del final, la taquilla aparece y él cuenta para qué sirve.
  announceBooth() {
    const booth = this.objects.find((o) => o.tipo === 'taquilla');
    if (!booth || !state.vistos.includes('final') || state.vistos.includes('taquilla:aviso')) return;
    this.busy = true;
    const cam = this.cameras.main;
    this.time.delayedCall(700, () => {
      cam.stopFollow();
      cam.pan(booth.image.x, booth.image.y - 4, 900, 'Sine.easeInOut');
      this.time.delayedCall(1000, () => {
        state.vistos.push('taquilla:aviso');
        saveGame();
        this.setBooth(booth, true);
        playSfx('pieza', { baja: 1.1 });
        booth.image.setScale(1, 0);
        this.tweens.add({ targets: booth.image, scaleY: 1, duration: 500, ease: 'Back.easeOut' });
        this.time.delayedCall(800, () =>
          this.say(BOLETOS.aparece, () => {
            this.followPlayer(true);
            this.busy = false;
          }),
        );
      });
    });
  }

  // La van llega manejando por la "ruta" del objeto (casillas por las que pasa) y se estaciona.
  playVanArrival(t, obj) {
    this.busy = true;
    // el que estaba estacionado en su lugar se va
    for (const old of this.objects.filter((o) => o.tipo === 'van' && o.seVaCon === t.id && o.image?.visible)) {
      old.solido = false;
      this.tweens.add({ targets: old.image, alpha: 0, duration: 500, onComplete: () => old.image.setVisible(false).setAlpha(1) });
    }
    const img = obj.image;
    const pts = (obj.ruta ?? [[obj.x, obj.y + 0.5]]).map(([x, y]) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }));
    const heading = (a, b) => Phaser.Math.RadToDeg(Math.atan2(b.y - a.y, b.x - a.x)) + 90;
    img.setOrigin(0.5).setPosition(pts[0].x, pts[0].y).setVisible(true).setDepth(5000);
    if (pts.length > 1) img.setAngle(heading(pts[0], pts[1]));
    this.cameras.main.startFollow(img, true, 0.08, 0.08);

    let i = 1;
    const nextLeg = () => {
      if (i >= pts.length) return arrived();
      const a = pts[i - 1];
      const b = pts[i];
      const last = i === pts.length - 1;
      i++;
      const turn = Phaser.Math.Angle.ShortestBetween(img.angle, heading(a, b));
      this.tweens.add({
        targets: img,
        angle: img.angle + turn,
        duration: Math.abs(turn) > 1 ? 350 : 0,
        onComplete: () =>
          this.tweens.add({
            targets: img,
            x: b.x,
            y: b.y,
            duration: (Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) / 80) * 1000,
            ease: last ? 'Sine.easeOut' : 'Linear',
            onComplete: nextLeg,
          }),
      });
    };
    const arrived = () => {
      state.vistos.push(`${t.id}:llego`);
      playSfx('bocina');
      saveGame();
      this.parkVan(obj);
      this.time.delayedCall(400, () =>
        this.say(t.llegada ?? ['¡Llegó la van!'], () => {
          this.followPlayer(true);
          this.busy = false;
        }),
      );
    };
    this.time.delayedCall(600, nextLeg);
  }

  // Neblina que pasa despacio sobre el mapa (lugares con "niebla": true).
  addMist() {
    const { width: W, height: H } = this.scale;
    this.mist = this.add.tileSprite(0, 0, W, H, 'niebla').setOrigin(0).setScrollFactor(0).setAlpha(0.2).setDepth(8000);
  }

  // Un destello que aparece de vez en cuando: la única pista de que ahí hay algo.
  addGlint(x, y) {
    const g = this.add.image(x * TILE + 11, y * TILE + 5, 'destello').setDepth(9000).setAlpha(0);
    this.tweens.add({
      targets: g,
      alpha: 1,
      duration: 180,
      yoyo: true,
      repeat: -1,
      delay: Phaser.Math.Between(500, 3000),
      repeatDelay: Phaser.Math.Between(3500, 6000),
    });
    return g;
  }

  createCharacter(key, tx, ty, dir) {
    const c = this.add.sprite(tx * TILE, ty * TILE + SPRITE_Y, key).setOrigin(0);
    c.tx = tx;
    c.ty = ty;
    c.foot = false;
    this.face(c, dir);
    this.updateDepth(c);
    return c;
  }

  followerSpot(x, y, dir) {
    const prefer = [OPPOSITE[dir], 'down', 'up', 'left', 'right'];
    for (const d of prefer) {
      const [dx, dy] = DIRS[d];
      if (!this.isBlocked(x + dx, y + dy)) return { x: x + dx, y: y + dy };
    }
    return { x, y };
  }

  showBanner(name) {
    if (!name) return;
    const text = this.add.text(8, 7, name, {
      fontFamily: FONT,
      fontSize: '8px',
      color: C.outline,
      lineSpacing: 3,
      wordWrap: { width: this.scale.width - 58 }, // deja lugar al contador de arriba a la derecha
    });
    const box = this.add.graphics();
    box.fillStyle(hex(C.outline)).fillRect(3, 2, text.width + 10, text.height + 10);
    box.fillStyle(hex(C.white)).fillRect(4, 3, text.width + 8, text.height + 8);
    const banner = this.add.container(0, 0, [box, text]).setScrollFactor(0).setDepth(9000);
    this.tweens.add({ targets: banner, alpha: 0, delay: 1800, duration: 400 });
  }

  // Cuadro blanco con borde, como el del nombre del lugar.
  textBox(x, y, children, w, h) {
    const box = this.add.graphics();
    box.fillStyle(hex(C.outline)).fillRect(x - 1, y - 1, w + 2, h + 2);
    box.fillStyle(hex(C.white)).fillRect(x, y, w, h);
    return [box, ...children];
  }

  // Contadores de piezas, siempre a la vista: arriba a la derecha el total (ruedita)
  // y abajo a la derecha los de este lugar (pin). El número se pone dorado al completarlos.
  showCounters() {
    this.counters?.destroy();
    const { width: W, height: H } = this.scale;
    const found = state.piezas;
    const parts = [];
    const badge = (y, iconKey, n, of) => {
      const text = this.add.text(0, 0, `${n}/${of}`, {
        fontFamily: FONT,
        fontSize: '8px',
        color: n === of ? C.goldDark : C.outline,
      });
      const w = text.width + 19;
      const x = W - w - 2;
      text.setPosition(x + 16, y + 3);
      const icon = this.add.image(x + 1, y, iconKey).setOrigin(0);
      parts.push(...this.textBox(x, y, [icon, text], w, 13));
    };
    badge(2, 'rueda-mini', found.length, PIEZAS.length);
    const ids = (this.place.objetos ?? []).filter((o) => o.tipo === 'pieza').map((o) => o.pieza);
    if (ids.length) badge(H - 15, 'pin-zona', ids.filter((id) => found.includes(id)).length, ids.length);
    this.counters = this.add.container(0, 0, parts).setScrollFactor(0).setDepth(9000);
  }

  // ---------- Consultas del mapa ----------

  tileAt(x, y) {
    return this.legend[this.letters[y]?.[x]];
  }

  objectAt(x, y, filter = () => true) {
    return this.objects.find(
      (o) => filter(o) && x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h,
    );
  }

  isBlocked(x, y) {
    if (x < 0 || y < 0 || x >= this.mapW || y >= this.mapH) return true;
    if (SOLID.has(this.tileAt(x, y))) return true;
    return Boolean(this.objectAt(x, y, (o) => o.solido));
  }

  // ---------- Personajes ----------

  face(c, dir) {
    c.dir = dir;
    c.setFrame(`${viewOf(dir)}0`);
    c.setFlipX(dir === 'left');
  }

  updateDepth(c) {
    c.setDepth(c.y - SPRITE_Y + TILE);
  }

  moveCharacter(c, nx, ny, dir, onComplete) {
    this.face(c, dir);
    c.tx = nx;
    c.ty = ny;
    c.foot = !c.foot;
    c.setFrame(`${viewOf(dir)}${c.foot ? 1 : 2}`);
    this.time.delayedCall(STEP_MS / 2, () => c.setFrame(`${viewOf(c.dir)}0`));
    this.tweens.add({
      targets: c,
      x: nx * TILE,
      y: ny * TILE + SPRITE_Y,
      duration: STEP_MS,
      onUpdate: () => this.updateDepth(c),
      onComplete,
    });
  }

  // ---------- Bucle ----------

  update(time, delta) {
    if (this.estrella?.wheel.visible) this.estrella.turn(delta * 0.00012); // la Estrella gira despacito
    if (this.mist) {
      const cam = this.cameras.main;
      this.mist.tilePositionX = cam.scrollX * 0.6 + time * 0.004;
      this.mist.tilePositionY = cam.scrollY * 0.6;
    }
    if (this.dialog.active) {
      if (consume('up')) this.dialog.moveChoice(-1);
      if (consume('down')) this.dialog.moveChoice(1);
      if (consume('a')) this.dialog.advance();
      else if (consume('b')) this.dialog.cancel();
      return;
    }
    if (this.busy) return;
    if (consume('a')) return this.interact();
    if (consume('b')) return this.openWheel();
    // Si se mantiene presionada, camina; si fue un toque rápido, da un solo paso.
    const tapped = Object.keys(DIRS).find((d) => consume(d));
    const dir = currentDirection() ?? tapped;
    if (dir) this.step(dir);
  }

  step(dir) {
    consume(dir);
    const p = this.player;
    this.face(p, dir);
    const [dx, dy] = DIRS[dir];
    const nx = p.tx + dx;
    const ny = p.ty + dy;
    if (this.isBlocked(nx, ny)) return;

    this.busy = true;
    const ox = p.tx;
    const oy = p.ty;
    this.moveCharacter(p, nx, ny, dir, () => this.afterStep());

    const f = this.follower;
    if (f.tx !== ox || f.ty !== oy) {
      const fdir = f.tx < ox ? 'right' : f.tx > ox ? 'left' : f.ty < oy ? 'down' : 'up';
      this.moveCharacter(f, ox, oy, fdir);
    } else {
      f.setVisible(true);
      this.face(f, dir);
    }
  }

  afterStep() {
    const p = this.player;
    Object.assign(state, { x: p.tx, y: p.ty, dir: p.dir });
    saveGame();

    const exit = (this.place.salidas ?? []).find((s) => s.x === p.tx && s.y === p.ty);
    if (exit) return this.warp(exit);

    this.busy = false;
    const dir = currentDirection();
    if (dir) this.step(dir); // seguir caminando sin pausa
  }

  warp(exit) {
    if (!PLACES[exit.a]) {
      this.busy = false;
      return this.say(TEXTOS.caminoCerrado);
    }
    this.busy = true;
    playSfx('salir');
    Object.assign(state, {
      lugar: exit.a,
      x: exit.llegada.x,
      y: exit.llegada.y,
      dir: normDir(exit.llegada.dir ?? this.player.dir),
    });
    saveGame();
    this.cameras.main.fade(250, 0, 0, 0, true); // true: aunque siga el fundido de entrada
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart());
  }

  // ---------- Interacción ----------

  interact() {
    const p = this.player;
    const [dx, dy] = DIRS[p.dir];
    const fx = p.tx + dx;
    const fy = p.ty + dy;

    const f = this.follower;
    if (f.visible && f.tx === fx && f.ty === fy) {
      this.face(f, OPPOSITE[p.dir]);
      const despues = this.place.companeroDespues;
      if (despues && state.vistos.includes(despues.tras)) return this.say(despues.dialogo);
      return this.say(this.place.companero ?? TEXTOS.companero);
    }

    const present = (o) => !['van', 'taquilla'].includes(o.tipo) || o.solido; // lo que todavía no llega no se ve ni se le habla
    const obj = this.objectAt(fx, fy, present) ?? this.objectAt(p.tx, p.ty, (o) => o.tipo === 'recuerdo');
    if (obj) return this.readObject(obj);

    const desc = this.place.descripciones?.[this.letters[fy]?.[fx]];
    if (desc) this.say(desc);
  }

  readObject(obj) {
    if (obj.tipo === 'taza') return this.readMug(obj);
    if (obj.tipo === 'pieza') return this.findPiece(obj);
    if (obj.tipo === 'columpio') return this.swing(obj);
    if (obj.tipo === 'estrella') return this.readEstrella(obj);
    if (obj.tipo === 'carrusel')
      return this.say(obj.subir ?? ['¿Nos subimos al carrusel?'], (picked) => picked === 0 && this.carousel(obj), { choices: ['Sí', 'No'] });
    if (obj.tipo === 'taquilla') return this.buyTicket();
    if (obj.tipo === 'motoneta') return this.say(obj.subir ?? ['¿Nos subimos a la motoneta?'], (picked) => picked === 0 && this.ride(obj), { choices: ['Sí', 'No'] });
    if (obj.tipo === 'van') {
      const t = TRANSPORTES.find((x) => x.id === obj.transporte);
      if (t)
        return this.say(t.subir ?? ['¿Subimos?'], (picked) => picked === 0 && this.startTrip(t), { choices: ['Sí', 'No'] });
    }
    this.say(obj.dialogo ?? ['...'], () => {
      if (obj.tipo !== 'recuerdo' || state.vistos.includes(obj.id)) return;
      state.vistos.push(obj.id);
      saveGame();
      obj.image?.setAlpha(0.45);
    });
  }

  // La taza: la primera vez abre la escena para pintarla; después solo se mira.
  readMug(obj) {
    if (state.vistos.includes(obj.id)) return this.say(obj.despues ?? ['...']);
    this.say(obj.antes ?? ['...'], () => {
      this.scene.launch('Taza', {
        obj,
        onDone: () => {
          state.vistos.push(obj.id);
          saveGame();
          obj.image?.setTexture('taza-pintada');
          clearPresses();
        },
      });
      this.scene.pause();
    });
  }

  // El columpio de la cima: abre la escena donde ella se columpia sobre el mar de nubes.
  swing(obj) {
    this.scene.launch('Columpio', {
      obj,
      onDone: () => {
        if (!state.vistos.includes(obj.id)) state.vistos.push(obj.id);
        saveGame();
        clearPresses();
      },
    });
    this.scene.pause();
  }

  // La taquilla: ir directo a un lugar, o repetir un viaje desde su mejor parte (ver boletos.json).
  buyTicket() {
    this.scene.launch('Boletos', {
      aqui: state.lugar,
      onDone: (boleto) => {
        if (!boleto) return;
        const go = (a) => this.warp({ a, llegada: PLACES[a].inicio });
        if (boleto.lugar) return go(boleto.lugar);
        const t = TRANSPORTES.find((x) => x.id === boleto.viaje);
        this.scene.launch(t.escena, { t, desde: boleto.desde, repetir: true, onDone: () => go(boleto.regreso) });
        this.scene.pause();
      },
    });
    this.scene.pause();
  }

  // ---------- Puebla: el carrusel y la Estrella ----------

  carousel(obj) {
    this.scene.launch('Carrusel', {
      cfg: obj,
      parent: 'World',
      onDone: () => {
        if (!state.vistos.includes(obj.id)) state.vistos.push(obj.id);
        saveGame();
      },
    });
    this.scene.pause();
  }

  // La base de la Estrella: las patas siempre; el aro y las cabinas cuando ya se colocó la rueda.
  buildEstrellaBase(obj) {
    const depth = (obj.y + obj.h) * TILE;
    const ax = (obj.x + obj.w / 2) * TILE;
    const ay = depth - 68; // el eje (ver estrella-patas)
    obj.estrella = buildEstrella(this, ax, ay, depth);
    obj.axle = { x: ax, y: ay };
    const placed = state.vistos.includes('estrella:puesta');
    obj.estrella.wheel.setVisible(placed);
    if (!placed) obj.glint = this.addGlint(obj.x + obj.w / 2 - 0.5, obj.y);
    this.estrella = obj.estrella;
  }

  readEstrella(obj) {
    if (state.vistos.includes('estrella:puesta'))
      return this.say(obj.subir ?? ['¿Nos subimos a la Estrella?'], (picked) => picked === 0 && this.rideEstrella(obj), { choices: ['Sí', 'No'] });
    if (!PIEZAS.every((p) => state.piezas.includes(p.id))) return this.say(obj.falta ?? ['Aquí falta algo...']);
    this.say(obj.colocar ?? ['¿Colocamos la rueda?'], (picked) => picked === 0 && this.placeEstrella(obj), { choices: ['Sí', 'No'] });
  }

  // La ruedita armada (las seis piezas) sube a su lugar, brilla y crece hasta ser la Estrella.
  placeEstrella(obj) {
    this.busy = true;
    obj.glint?.destroy();
    const { x, y } = obj.axle;
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(x, y + 20, 900, 'Sine.easeInOut');
    const layer = (id) => (id === 'base' ? 0 : id === 'asientos' ? 2 : 1);
    const pieces = [...PIEZAS].sort((a, b) => layer(a.id) - layer(b.id)).map((p) => this.add.image(0, 0, `pieza-${p.id}`).setOrigin(44 / 88, 40 / 88));
    const small = this.add.container(x, y + 50, pieces).setScale(0.25).setAlpha(0).setDepth(9500);
    this.time.delayedCall(1000, () =>
      this.tweens.add({
        targets: small,
        y,
        alpha: 1,
        scale: 0.45,
        duration: 1400,
        ease: 'Sine.easeOut',
        onComplete: () => {
          this.tweens.add({ targets: small, angle: 360, duration: 900, ease: 'Sine.easeIn' });
          this.time.delayedCall(800, () => this.growEstrella(obj, small));
        },
      }),
    );
  }

  growEstrella(obj, small) {
    const { width: SW, height: SH } = this.scale;
    const flash = this.add.rectangle(0, 0, SW, SH, hex(C.white)).setOrigin(0).setScrollFactor(0).setDepth(9600).setAlpha(0);
    this.tweens.add({
      targets: flash,
      alpha: 1,
      duration: 250,
      yoyo: true,
      hold: 150,
      onYoyo: () => {
        small.destroy();
        playSfx('completa', { baja: 3 });
        const { wheel } = obj.estrella;
        wheel.setVisible(true).setScale(0.45);
        this.tweens.add({ targets: wheel, scale: 1, duration: 1100, ease: 'Back.easeOut' });
        this.cameras.main.shake(500, 0.01);
        for (let k = 0; k < 14; k++)
          this.time.delayedCall(k * 90, () => {
            const a = Math.random() * Math.PI * 2;
            const r = Phaser.Math.Between(20, 56);
            const s = this.add.image(obj.axle.x + Math.cos(a) * r, obj.axle.y + Math.sin(a) * r, 'destello').setDepth(9500);
            this.tweens.add({ targets: s, alpha: 0, scale: 1.8, duration: 700, onComplete: () => s.destroy() });
          });
      },
      onComplete: () => flash.destroy(),
    });
    this.time.delayedCall(2300, () => {
      state.vistos.push('estrella:puesta');
      saveGame();
      this.say(obj.puesta ?? ['¡La Estrella de Puebla!'], () =>
        this.say(obj.subir ?? ['¿Nos subimos a la Estrella?'], (picked) => {
          this.followPlayer(true);
          this.busy = false;
          if (picked === 0) this.rideEstrella(obj);
        }, { choices: ['Sí', 'No'] }),
      );
    });
  }

  // El final: arriba de la Estrella, con fuegos artificiales y el mensaje.
  rideEstrella(obj) {
    this.scene.launch('Estrella', {
      cfg: obj.final,
      parent: 'World',
      onDone: () => {
        if (!state.vistos.includes('final')) state.vistos.push('final');
        saveGame();
        this.announceBooth();
      },
    });
    this.scene.pause();
  }

  // El juego de la motoneta; si al ganar sale una pieza nueva, se muestra la rueda.
  ride(cfg) {
    const before = [...state.piezas];
    this.scene.launch('Motoneta', { cfg, parent: 'World', onDone: () => this.showNewPiece(before) });
    this.scene.pause();
  }

  showNewPiece(before) {
    const nueva = state.piezas.find((p) => !before.includes(p));
    if (nueva) this.time.delayedCall(300, () => this.openWheel(nueva));
  }

  findPiece(obj) {
    if (state.piezas.includes(obj.pieza)) {
      const desc = this.place.descripciones?.[this.letters[obj.y]?.[obj.x]];
      return this.say(obj.despues ?? desc ?? ['Aquí ya no hay nada.']);
    }
    const info = PIEZAS.find((p) => p.id === obj.pieza);
    this.say([...(obj.dialogo ?? []), `¡Encontraste ${info?.nombre ?? 'una pieza'}!`], () => {
      state.piezas.push(obj.pieza);
      saveGame();
      obj.glint?.destroy();
      this.openWheel(obj.pieza);
    });
  }

  // Pantalla de la rueda (botón B, o sola al encontrar una pieza).
  openWheel(nueva) {
    if (nueva)
      this.events.once(Phaser.Scenes.Events.RESUME, () => {
        this.showCounters();
        this.checkUnlocks();
      });
    this.scene.launch('Piezas', { nueva });
    this.scene.pause();
  }

  // Si ya se juntaron las piezas que pide un transporte y todavía no se ha visto su viaje, empieza solo.
  // Cuando ya se juntaron las piezas que pide un transporte, la van llega. Si no estamos en el lugar
  // donde se estaciona, solo se oye el claxon y la llegada se ve al entrar ahí.
  checkUnlocks() {
    for (const t of TRANSPORTES) {
      if (t.regreso) continue; // las vans de regreso ya están estacionadas
      // "auto": el viaje empieza solo (sin van que llegue), p. ej. el tren a Puebla al completar la rueda
      if (t.auto) {
        if (!t.requiere.every((id) => state.piezas.includes(id)) || state.vistos.includes(t.id)) continue;
        return this.time.delayedCall(500, () => this.say(t.aviso ?? ['¡Vámonos!'], () => this.startTrip(t)));
      }
      if (!t.requiere.every((id) => state.piezas.includes(id)) || state.vistos.includes(`${t.id}:llego`)) continue;
      const van = this.objects.find((o) => o.tipo === 'van' && o.transporte === t.id);
      if (van) return this.time.delayedCall(500, () => this.playVanArrival(t, van));
      if (!state.vistos.includes(`${t.id}:aviso`)) {
        state.vistos.push(`${t.id}:aviso`);
        saveGame();
        return this.time.delayedCall(400, () => {
          playSfx('bocina');
          this.say(t.aviso ?? ['¿Oíste ese claxon allá afuera?']);
        });
      }
    }
  }

  startTrip(t) {
    const escena = t.escena ?? 'Viaje';
    if (this.scene.isActive(escena)) return;
    const before = [...state.piezas];
    this.scene.launch(escena, {
      t,
      onDone: () => {
        this.showNewPiece(before); // p. ej. la del juego de la motoneta en Zicatela
        if (!state.vistos.includes(t.id)) state.vistos.push(t.id);
        saveGame();
        this.objects.filter((o) => o.tipo === 'van').forEach((o) => this.parkVan(o));
        const dest = t.destino;
        if (dest && PLACES[dest.a]) this.warp({ a: dest.a, llegada: dest.llegada });
      },
    });
    this.scene.pause();
  }

  say(lines, onClose, options) {
    this.dialog.open(lines, onClose, options);
  }
}
