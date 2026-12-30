// Juego de la motoneta en Zicatela: la carretera avanza sola y hay que esquivar los coches
// (los dos carriles de la izquierda vienen de frente). Se gana juntando las conchas que pide
// el nivel o llegando a la meta; con 3 choques se pierde y se puede intentar otra vez.
// Si se gana y el nivel trae "pieza", esa pieza de la rueda se agrega a la partida.
//
// data: { cfg, parent, onDone(gano) }
//   cfg: { conchas, pieza, intro, gana, pierde } (ver "motoneta" en src/data/transportes.json)
//   parent: escena que se pausó para jugar ('World' u 'Oaxaca'); se reanuda al terminar.
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playMusic, playSfx } from '../music/index.js';
import { ROAD, CAR_KEYS } from '../art/motoneta.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, currentDirection, clearPresses } from '../systems/controls.js';
import { state, saveGame } from '../systems/state.js';
import PIEZAS from '../data/piezas.json';

const W = 160;
const H = 144;
const LENGTH = 5200; // distancia hasta la meta
const LIVES = 3;
const TOP_Y = 64; // hasta dónde puede subir la motoneta
const BOTTOM_Y = 128;

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;
const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

export default class MotonetaScene extends Phaser.Scene {
  constructor() {
    super('Motoneta');
  }

  init(data) {
    this.data_ = data;
    this.cfg = data.cfg ?? {};
    this.parent = data.parent ?? 'World';
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    playMusic('motoneta');
    this.mode = 'intro';
    this.goal = this.cfg.conchas ?? 10;
    this.speed = 0;
    this.dist = 0;
    this.coins = 0;
    this.lives = LIVES;
    this.safeUntil = 0;
    this.cars = [];
    this.items = [];
    this.palms = [];
    this.nextCar = 60;
    this.nextCoin = 30;
    this.nextPalm = 0;
    this.lastLane = -1;
    this.finishShown = false;

    this.road = this.add.tileSprite(0, 0, W, H, 'camino-playa').setOrigin(0);
    for (let y = -10; y < H; y += 46) this.addPalm(y);
    this.rider = this.add.image(W / 2 + 13, BOTTOM_Y - 8, 'motoneta').setDepth(5);

    this.makeHud();
    this.dialog = new Dialog(this);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.time.delayedCall(500, () =>
      this.say(this.cfg.intro ?? [`Esquiva los coches y junta ${this.goal} conchas... o llega hasta la meta.`], () => this.countdown()),
    );
  }

  // ---------- Pantalla ----------

  makeHud() {
    const bar = this.add.graphics().setDepth(50);
    bar.fillStyle(hex(C.outline)).fillRect(0, 0, W, 13);
    bar.fillStyle(hex(C.white)).fillRect(0, 0, W, 12);
    this.add.image(2, 0, 'concha').setOrigin(0).setDepth(51);
    this.coinText = this.add.text(14, 3, '', { fontFamily: FONT, fontSize: '8px', color: C.outline }).setDepth(51);
    this.hearts = [0, 1, 2].map((i) => this.add.image(66 + i * 10, 2, 'corazon').setOrigin(0).setDepth(51));
    // avance hasta la meta
    bar.fillStyle(hex(C.outline)).fillRect(104, 3, 46, 6);
    bar.fillStyle(hex(C.stone)).fillRect(105, 4, 44, 4);
    this.progress = this.add.rectangle(105, 4, 0, 4, hex(C.gold)).setOrigin(0).setDepth(51);
    this.add.image(151, 1, 'meta').setOrigin(0).setCrop(0, 0, 8, 8).setDepth(51);
    this.updateHud();
  }

  updateHud() {
    this.coinText.setText(`${this.coins}/${this.goal}`).setColor(this.coins >= this.goal ? C.goldDark : C.outline);
    this.hearts.forEach((h, i) => h.setAlpha(i < this.lives ? 1 : 0.2));
    this.progress.width = Math.min(44, (this.dist / LENGTH) * 44);
  }

  bigText(text) {
    const t = this.add
      .text(W / 2, 60, text, { fontFamily: FONT, fontSize: '16px', color: C.white, stroke: C.outline, strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(60);
    this.tweens.add({ targets: t, scale: 1.3, alpha: 0, duration: 650, ease: 'Sine.easeIn', onComplete: () => t.destroy() });
  }

  countdown() {
    ['3', '2', '1', '¡Ya!'].forEach((s, i) =>
      this.time.delayedCall(i * 700, () => {
        this.bigText(s);
        playSfx(i === 3 ? 'ya' : 'cuenta');
        if (i === 3) this.mode = 'play';
      }),
    );
  }

  // ---------- Cosas en el camino ----------

  addPalm(y) {
    this.palmCount = (this.palmCount ?? 0) + 1;
    const left = this.palmCount % 2 === 0;
    const p = this.add.image(left ? 8 + Math.random() * 6 : W - 8 - Math.random() * 6, y, 'palma-arriba').setDepth(6);
    this.palms.push(p);
  }

  pickLane(avoid) {
    let lane;
    do lane = Phaser.Math.Between(0, ROAD.lanes.length - 1);
    while (lane === avoid);
    return lane;
  }

  spawnCar() {
    const lane = this.pickLane(this.lastLane);
    this.lastLane = lane;
    const oncoming = lane < 2; // los de la izquierda vienen de frente
    const img = this.add.image(ROAD.lanes[lane], -20, Phaser.Utils.Array.GetRandom(CAR_KEYS)).setDepth(4).setFlipY(oncoming);
    this.cars.push({ img, rel: oncoming ? 1.1 + Math.random() * 0.5 : -(0.5 + Math.random() * 0.6) });
  }

  spawnCoin() {
    const lane = this.pickLane(this.lastLane);
    const img = this.add.image(ROAD.lanes[lane], -10, 'concha').setDepth(3);
    this.tweens.add({ targets: img, angle: { from: -12, to: 12 }, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.items.push(img);
  }

  // ---------- Juego ----------

  crash() {
    this.lives--;
    playSfx('golpe');
    this.safeUntil = this.time.now + 1500;
    this.cameras.main.shake(180, 0.008);
    this.tweens.add({ targets: this.rider, alpha: 0.25, duration: 120, yoyo: true, repeat: 5, onComplete: () => this.rider.setAlpha(1) });
    this.updateHud();
    if (this.lives <= 0) this.lose();
  }

  win() {
    this.mode = 'end';
    playSfx('ganar', { baja: 1 });
    this.bigText(this.coins >= this.goal ? '¡Bien!' : '¡Meta!');
    this.tweens.add({ targets: this.rider, y: -30, duration: 1600, ease: 'Sine.easeIn', delay: 400 });
    const pieza = this.cfg.pieza;
    const nueva = pieza && !state.piezas?.includes(pieza);
    this.time.delayedCall(2000, () =>
      this.say(this.cfg.gana ?? ['¡Lo logramos!'], () => {
        if (!nueva) return this.finish(true);
        state.piezas.push(pieza);
        saveGame();
        const info = PIEZAS.find((p) => p.id === pieza);
        this.say([`¡Encontraste ${info?.nombre ?? 'una pieza de la rueda'}!`], () => this.finish(true));
      }),
    );
  }

  lose() {
    this.mode = 'end';
    playSfx('perder', { baja: 1.3 });
    this.tweens.add({ targets: this, speed: 0, duration: 800 });
    this.time.delayedCall(1000, () =>
      this.say(
        this.cfg.pierde ?? ['¡Ay! Chocamos demasiadas veces...', '¿Lo intentamos otra vez?'],
        (picked) => (picked === 0 ? this.scene.restart(this.data_) : this.finish(false)),
        { choices: ['Sí', 'No'] },
      ),
    );
  }

  finish(won) {
    this.mode = 'done';
    this.cameras.main.fade(500, 0, 0, 0, true);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      clearPresses();
      this.scene.resume(this.parent);
      this.scene.stop();
      done?.(won);
    });
  }

  say(lines, onClose, options) {
    this.dialog.open(lines, onClose, options);
  }

  update(_time, delta) {
    const k = delta / (1000 / 60);

    if (this.dialog.active) {
      if (consume('up')) this.dialog.moveChoice(-1);
      if (consume('down')) this.dialog.moveChoice(1);
      if (consume('a')) this.dialog.advance();
      else if (consume('b')) this.dialog.cancel();
    }

    if (this.mode === 'play') {
      const t = Math.min(1, this.dist / LENGTH);
      this.speed = 1.7 + 1.5 * t;
      this.dist += this.speed * k;

      // manejar: mantener presionado mueve, un toque da un empujoncito
      const dir = currentDirection();
      let dx = 0;
      let dy = 0;
      if (dir === 'left') dx = -1.8 * k;
      if (dir === 'right') dx = 1.8 * k;
      if (dir === 'up') dy = -1.2 * k;
      if (dir === 'down') dy = 1.2 * k;
      if (consume('left') && !dir) dx = -5;
      if (consume('right') && !dir) dx = 5;
      consume('up');
      consume('down');
      consume('a');
      consume('b');
      this.rider.x = Phaser.Math.Clamp(this.rider.x + dx, ROAD.left + 6, ROAD.right - 6);
      this.rider.y = Phaser.Math.Clamp(this.rider.y + dy, TOP_Y, BOTTOM_Y);
      this.rider.setAngle(dx < 0 ? -10 : dx > 0 ? 10 : 0);

      if (this.dist >= this.nextCar && this.dist < LENGTH - 200) {
        this.spawnCar();
        this.nextCar += Phaser.Math.Between(70, 130) * (1 - 0.4 * t);
      }
      if (this.dist >= this.nextCoin && this.dist < LENGTH - 100) {
        this.spawnCoin();
        this.nextCoin += Phaser.Math.Between(55, 100);
      }
      if (!this.finishShown && this.dist >= LENGTH - this.rider.y - 10) {
        this.finishShown = true;
        this.finishLine = this.add.image(ROAD.left, -8, 'meta').setOrigin(0).setDepth(2);
      }
    } else if (this.mode === 'end' && this.speed > 0 && this.rider.y < -20) {
      this.speed = 0;
    }

    // todo baja con el camino
    const s = this.speed * k;
    this.road.tilePositionY -= s;
    if (this.mode === 'play' || this.mode === 'end') {
      if (this.dist >= this.nextPalm) {
        this.nextPalm += 46;
        if (this.mode === 'play') this.addPalm(-14);
      }
      for (const p of this.palms) p.y += s;
      this.finishLine && (this.finishLine.y += s);
      for (const c of this.cars) c.img.y += (this.speed + c.rel) * k;
      for (const i of this.items) i.y += s;
    }

    if (this.mode === 'play') {
      const me = { x: this.rider.x, y: this.rider.y, w: 8, h: 18 };
      if (this.time.now > this.safeUntil)
        for (const c of this.cars)
          if (overlap(me, { x: c.img.x, y: c.img.y, w: 13, h: 23 })) {
            this.crash();
            break;
          }
      for (const i of this.items)
        if (i.active && overlap(me, { x: i.x, y: i.y, w: 10, h: 10 })) {
          i.destroy();
          this.coins++;
          playSfx('concha');
          this.updateHud();
          if (this.coins >= this.goal && this.mode === 'play') this.win();
        }
      this.updateHud();
      if (this.mode === 'play' && this.dist >= LENGTH) this.win();
    }

    // limpiar lo que ya salió de la pantalla
    this.cars = this.cars.filter((c) => (c.img.y > H + 30 ? (c.img.destroy(), false) : true));
    this.items = this.items.filter((i) => (!i.active || i.y > H + 20 ? (i.destroy(), false) : true));
    this.palms = this.palms.filter((p) => (p.y > H + 20 ? (p.destroy(), false) : true));
  }
}
