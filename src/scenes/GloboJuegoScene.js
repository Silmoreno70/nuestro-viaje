// Minijuego del globo rumbo a Nayarit: el paisaje avanza solo; mantener A (o ↑) calienta el aire
// y el globo sube, al soltarlo baja poco a poco. Hay que esquivar las aves y llegar hasta Nayarit.
// Con 3 golpes se pierde y se puede intentar otra vez. Si el nivel trae "pieza", se gana al llegar.
//
// data: { cfg, parent, onDone(gano) }
//   cfg: { pieza, intro, gana, pierde } (ver "juego" en globo-nayarit, src/data/transportes.json)
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playMusic, playSfx } from '../music/index.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, isHeld, clearPresses } from '../systems/controls.js';
import { state, saveGame } from '../systems/state.js';
import PIEZAS from '../data/piezas.json';

const W = 160;
const H = 144;
const LENGTH = 3200; // distancia hasta Nayarit
const LIVES = 3;
const X = 44; // el globo no se mueve a los lados
const TOP_Y = 26; // hasta dónde puede subir y bajar el globo (su centro)
const BOTTOM_Y = 96;
const BALLOON = { w: 10, h: 14 }; // lo que cuenta como golpe: un poco menos que el dibujo, para perdonar los roces
const BIRD = { w: 8, h: 4 };

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;
const overlap = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

export default class GloboJuegoScene extends Phaser.Scene {
  constructor() {
    super('GloboJuego');
  }

  init(data) {
    this.data_ = data;
    this.cfg = data.cfg ?? {};
    this.parent = data.parent ?? 'World';
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    playMusic('viaje');
    this.mode = 'intro';
    this.speed = 1.2;
    this.dist = 0;
    this.vy = 0;
    this.lives = LIVES;
    this.safeUntil = 0;
    this.birds = [];
    this.nextBird = 120;
    this.flap = 0;
    this.flapAcc = 0;

    [['#7fb3e3', 0, 40], ['#99c6ec', 40, 40], ['#b7d8f2', 80, 64]].forEach(([c, y, h]) => this.add.rectangle(0, y, W, h, hex(c)).setOrigin(0));
    this.add.image(132, 30, 'sol');
    this.layers = [
      [this.add.tileSprite(0, 16, W, 70, 'nubecitas').setOrigin(0), 0.2],
      [this.add.tileSprite(0, 78, W, 34, 'fondo-montes').setOrigin(0), 0.35],
      [this.add.tileSprite(0, 108, W, 36, 'campos').setOrigin(0), 1],
    ];
    this.coast = this.add.image(W + 40, 108, 'fondo-playa').setOrigin(0, 0.35).setDepth(1).setVisible(false);
    this.balloon = this.add.image(X, 70, 'globo-chico').setDepth(5);
    this.fire = this.add.image(X, 70, 'fuego').setDepth(6).setVisible(false);

    this.makeHud();
    this.dialog = new Dialog(this);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.time.delayedCall(500, () =>
      this.say(this.cfg.intro ?? ['Mantén A para subir y suéltalo para bajar.', 'Esquiva las aves... ¡y llega hasta Nayarit!'], () => this.countdown()),
    );
  }

  makeHud() {
    const bar = this.add.graphics().setDepth(50);
    bar.fillStyle(hex(C.outline)).fillRect(0, 0, W, 13);
    bar.fillStyle(hex(C.white)).fillRect(0, 0, W, 12);
    this.hearts = [0, 1, 2].map((i) => this.add.image(3 + i * 10, 2, 'corazon').setOrigin(0).setDepth(51));
    this.add.text(35, 3, 'Nayarit', { fontFamily: FONT, fontSize: '8px', color: C.outline }).setDepth(51);
    bar.fillStyle(hex(C.outline)).fillRect(98, 3, 52, 6);
    bar.fillStyle(hex(C.stone)).fillRect(99, 4, 50, 4);
    this.progress = this.add.rectangle(99, 4, 0, 4, hex(C.gold)).setOrigin(0).setDepth(51);
    this.add.image(151, 1, 'meta').setOrigin(0).setCrop(0, 0, 8, 8).setDepth(51);
    this.updateHud();
  }

  updateHud() {
    this.hearts.forEach((h, i) => h.setAlpha(i < this.lives ? 1 : 0.2));
    this.progress.width = Math.min(50, (this.dist / LENGTH) * 50);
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

  // Un ave (o una pareja, más adelante) entra por la derecha.
  spawnBirds(t) {
    const n = t > 0.45 && Math.random() < 0.35 ? 2 : 1;
    const y0 = Phaser.Math.Between(TOP_Y - 4, BOTTOM_Y - 4);
    for (let i = 0; i < n; i++) {
      const img = this.add.image(W + 10 + i * 14, Phaser.Math.Clamp(y0 + i * 12 * (y0 > 60 ? -1 : 1), 20, BOTTOM_Y), 'ave-0').setDepth(4);
      this.birds.push({ img, base: img.y, rel: 0.25 + Math.random() * 0.35 + t * 0.2, wave: Math.random() < 0.5 ? Phaser.Math.Between(3, 8) : 0, ph: Math.random() * 6 });
    }
  }

  crash() {
    this.lives--;
    playSfx('golpe');
    this.safeUntil = this.time.now + 1500;
    this.vy = 1;
    this.cameras.main.shake(180, 0.008);
    this.tweens.add({ targets: this.balloon, alpha: 0.25, duration: 120, yoyo: true, repeat: 5, onComplete: () => this.balloon.setAlpha(1) });
    this.updateHud();
    if (this.lives <= 0) this.lose();
  }

  win() {
    this.mode = 'end';
    playSfx('ganar', { baja: 1 });
    this.bigText('¡Nayarit!');
    this.birds.forEach((b) => this.tweens.add({ targets: b.img, y: -20, duration: 800 }));
    this.tweens.add({ targets: this, speed: 0.4, duration: 2000 });
    const pieza = this.cfg.pieza;
    const nueva = pieza && !state.piezas?.includes(pieza);
    this.time.delayedCall(2200, () =>
      this.say(this.cfg.gana ?? ['¡Ya se ve el mar!'], () => {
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
        this.cfg.pierde ?? ['¡Ay! Demasiadas aves...', '¿Lo intentamos otra vez?'],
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

  update(time, delta) {
    const k = delta / (1000 / 60);

    if (this.dialog.active) {
      if (consume('up')) this.dialog.moveChoice(-1);
      if (consume('down')) this.dialog.moveChoice(1);
      if (consume('a')) this.dialog.advance();
      else if (consume('b')) this.dialog.cancel();
    }

    const t = Math.min(1, this.dist / LENGTH);
    if (this.mode === 'play') {
      this.speed = 1.2 + 0.5 * t;
      this.dist += this.speed * k;

      // el quemador: mantener A (o ↑) sube; un toque da un empujoncito
      const burner = isHeld('a') || isHeld('up');
      if (consume('a') || consume('up')) this.vy -= 0.6;
      consume('b');
      consume('down');
      this.vy += (burner ? -0.11 : 0.05) * k;
      this.vy = Phaser.Math.Clamp(this.vy, -1.6, 1.1);
      this.fire.setVisible(burner && Math.floor(time / 80) % 3 !== 0);

      if (this.dist >= this.nextBird && this.dist < LENGTH - 260) {
        this.spawnBirds(t);
        this.nextBird += Phaser.Math.Between(125, 185) * (1 - 0.25 * t);
      }
      if (!this.coast.visible && this.dist > LENGTH - 400) this.coast.setVisible(true);
    } else {
      this.vy *= 0.9;
      this.fire.setVisible(false);
    }

    // el globo
    this.balloon.y = Phaser.Math.Clamp(this.balloon.y + this.vy * k, TOP_Y, BOTTOM_Y);
    if (this.balloon.y <= TOP_Y || this.balloon.y >= BOTTOM_Y) this.vy = 0;
    this.balloon.setAngle(Math.sin(time / 500) * 3);
    this.fire.setPosition(this.balloon.x, this.balloon.y + 5);

    // paisaje, costa y aves
    for (const [layer, f] of this.layers) layer.tilePositionX += this.speed * f * k;
    if (this.coast.visible && this.coast.x > W - 150) this.coast.x -= this.speed * k;
    this.flapAcc += delta;
    if (this.flapAcc > 160) {
      this.flapAcc = 0;
      this.flap ^= 1;
    }
    for (const b of this.birds) {
      b.img.x -= (this.speed + b.rel) * k;
      if (this.mode === 'play') b.img.y = b.base + Math.sin(time / 300 + b.ph) * b.wave;
      b.img.setTexture(`ave-${this.flap}`);
    }

    if (this.mode === 'play') {
      const me = { x: this.balloon.x, y: this.balloon.y - 3, ...BALLOON };
      if (this.time.now > this.safeUntil)
        for (const b of this.birds)
          if (overlap(me, { x: b.img.x, y: b.img.y + 1, ...BIRD })) {
            this.crash();
            break;
          }
      this.updateHud();
      if (this.mode === 'play' && this.dist >= LENGTH) this.win();
    }

    this.birds = this.birds.filter((b) => (b.img.x < -20 ? (b.img.destroy(), false) : true));
  }
}
