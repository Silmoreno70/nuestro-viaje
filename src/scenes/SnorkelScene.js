// El snorkel en la Isla del Coral: vista de lado bajo el agua. Ella nada (él la sigue);
// ↓ se sumerge, al soltar flota hacia arriba, ← → nada. Hay que salir a respirar de vez en
// cuando. En la arena hay brillos: al acercarse abajo y presionar A se busca ahí. En uno de ellos
// están los asientos de la rueda (la "pieza" del nivel).
//
// data: { cfg, parent, onDone(encontro) }
//   cfg: { pieza, intro, hallazgos: { concha, cangrejo, chancla, estrella }, gana }
//   (ver "snorkel" en globo-nayarit, src/data/transportes.json)
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playMusic, playSfx } from '../music/index.js';
import { SURFACE_Y, FLOOR_Y } from '../art/snorkel.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, currentDirection, clearPresses } from '../systems/controls.js';
import { state, saveGame } from '../systems/state.js';
import PIEZAS from '../data/piezas.json';

const W = 160;
const H = 144;
const WORLD = 480; // ancho del fondo marino
const TOP = SURFACE_Y + 4; // nadando en la superficie
const BOTTOM = FLOOR_Y - 6;
const BREATH = 100;

// Dónde se puede buscar y qué hay (los asientos, en el último que se suele revisar).
const SPOTS = [
  { x: 74, item: 'concha' },
  { x: 156, item: 'cangrejo' },
  { x: 250, item: 'chancla' },
  { x: 330, item: 'estrella' },
  { x: 430, item: 'pieza' },
];
const ITEM_TEX = { concha: 'concha', cangrejo: 'cangrejo', chancla: 'chancla', estrella: 'estrella-mar', pieza: 'asientos' };

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class SnorkelScene extends Phaser.Scene {
  constructor() {
    super('Snorkel');
  }

  init(data) {
    this.cfg = data.cfg ?? {};
    this.parent = data.parent ?? 'World';
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    playMusic('snorkel');
    this.mode = 'intro';
    this.vx = 0;
    this.vy = 0;
    this.breath = BREATH;
    this.trail = [];
    this.kickAcc = 0;
    this.kick = 0;
    this.found = false;

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD, H);
    this.add.image(0, 0, 'agua-fondo').setOrigin(0).setScrollFactor(0);
    this.rays = this.add.tileSprite(0, SURFACE_Y, W, 70, 'rayos').setOrigin(0).setScrollFactor(0);
    this.surface = this.add.tileSprite(0, SURFACE_Y - 3, WORLD, 6, 'superficie').setOrigin(0).setDepth(8);
    this.add.tileSprite(0, FLOOR_Y, WORLD, H - FLOOR_Y, 'arena-fondo').setOrigin(0).setDepth(1);

    // corales, rocas y algas
    const deco = [
      ['alga', 18], ['coral-0', 40], ['roca-mar', 110], ['coral-1', 128], ['alga', 140], ['coral-2', 196],
      ['alga', 210], ['coral-0', 226], ['roca-mar', 286], ['coral-1', 300], ['alga', 352], ['coral-2', 372],
      ['coral-0', 396], ['alga', 404], ['roca-mar', 456], ['coral-1', 470],
    ];
    this.weeds = [];
    for (const [key, x] of deco) {
      const img = this.add.image(x, FLOOR_Y + 3, key).setOrigin(0.5, 1).setDepth(2);
      if (key === 'alga') this.weeds.push(img);
    }

    // peces que van y vienen
    this.fish = Array.from({ length: 8 }, (_, i) => {
      const img = this.add.image(Phaser.Math.Between(20, WORLD - 20), Phaser.Math.Between(TOP + 10, FLOOR_Y - 10), `pez-${i % 3}`).setDepth(3);
      const vx = (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.4);
      img.setFlipX(vx < 0);
      return { img, vx, base: img.y, ph: Math.random() * 6 };
    });

    // lugares para buscar
    this.spots = SPOTS.map((s) => {
      const mound = this.add.image(s.x, FLOOR_Y + 4, 'monticulo').setOrigin(0.5, 1).setDepth(2);
      const glint = this.add.sprite(s.x, FLOOR_Y - 6, 'brillo').setDepth(3).play('brillo');
      return { ...s, mound, glint, done: false };
    });

    this.him = this.add.image(14, TOP + 3, 'buceo-el-0').setDepth(5);
    this.her = this.add.image(30, TOP, 'buceo-ella-0').setDepth(6);
    cam.startFollow(this.her, true, 0.1, 0.1);

    this.makeHud();
    this.dialog = new Dialog(this);
    cam.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(600, () =>
      this.say(
        this.cfg.intro ?? [
          'Nos pusimos el visor y el snórkel...',
          'Flechas para nadar; ↓ para sumergirte.',
          'Si ves un brillo en la arena, acércate y presiona A para buscar.',
        ],
        () => (this.mode = 'swim'),
      ),
    );
    // burbujas
    this.time.addEvent({ delay: 700, loop: true, callback: () => this.her.y > TOP + 6 && this.bubble(this.her.x + 8, this.her.y - 4) });
  }

  makeHud() {
    const g = this.add.graphics().setScrollFactor(0).setDepth(50);
    g.fillStyle(hex(C.outline)).fillRect(W - 52, 2, 50, 7);
    g.fillStyle(hex(C.marDark)).fillRect(W - 51, 3, 48, 5);
    this.add.image(W - 58, 5, 'burbuja').setScrollFactor(0).setDepth(51);
    this.breathBar = this.add.rectangle(W - 51, 3, 48, 5, hex(C.white)).setOrigin(0).setScrollFactor(0).setDepth(51);
    this.hint = this.add
      .text(4, 2, '', { fontFamily: FONT, fontSize: '8px', color: C.white, stroke: C.outline, strokeThickness: 2 })
      .setScrollFactor(0)
      .setDepth(51);
  }

  bubble(x, y) {
    const b = this.add.image(x, y, 'burbuja').setDepth(7);
    this.tweens.add({ targets: b, y: SURFACE_Y, x: x + Phaser.Math.Between(-4, 4), duration: (y - SURFACE_Y) * 30, onComplete: () => b.destroy() });
  }

  nearSpot() {
    if (this.her.y < BOTTOM - 10) return null;
    return this.spots.find((s) => !s.done && Math.abs(s.x - (this.her.x + 6)) < 14) ?? null;
  }

  // Busca en la arena: sale una nubecita de arena y aparece lo que había.
  search(spot) {
    spot.done = true;
    playSfx('burbuja');
    this.mode = 'found';
    this.vx = 0;
    this.vy = 0;
    spot.glint.destroy();
    for (let k = 0; k < 8; k++) {
      const p = this.add.rectangle(spot.x, FLOOR_Y, 2, 2, hex(C.arena)).setDepth(4);
      this.tweens.add({ targets: p, x: spot.x + Phaser.Math.Between(-12, 12), y: FLOOR_Y - Phaser.Math.Between(4, 14), alpha: 0, duration: 600, onComplete: () => p.destroy() });
    }
    const item = this.add.image(spot.x, FLOOR_Y, ITEM_TEX[spot.item]).setDepth(4);
    this.tweens.add({ targets: item, y: FLOOR_Y - 14, duration: 500, ease: 'Sine.easeOut' });
    if (spot.item === 'cangrejo') this.tweens.add({ targets: item, x: spot.x + 70, y: FLOOR_Y - 2, duration: 1400, delay: 900, onComplete: () => item.destroy() });

    if (spot.item === 'pieza') return this.time.delayedCall(700, () => this.foundPiece(item));
    const H_ = this.cfg.hallazgos ?? {};
    const lines = H_[spot.item] ?? { concha: ['Una concha... pero no es la pieza.'], cangrejo: ['¡Un cangrejo!'], chancla: ['¿Una chancla?'], estrella: ['Una estrella de mar.'] }[spot.item];
    this.time.delayedCall(700, () =>
      this.say(lines, () => {
        if (spot.item !== 'cangrejo') this.tweens.add({ targets: item, alpha: 0, duration: 400, onComplete: () => item.destroy() });
        this.mode = 'swim';
      }),
    );
  }

  foundPiece(item) {
    this.found = true;
    playSfx('ganar', { baja: 1 });
    this.tweens.add({ targets: item, y: FLOOR_Y - 24, scale: 1.4, duration: 800, ease: 'Sine.easeOut' });
    for (let k = 0; k < 10; k++) this.time.delayedCall(k * 60, () => this.bubble(item.x + Phaser.Math.Between(-8, 8), item.y));
    const pieza = this.cfg.pieza;
    const nueva = pieza && !state.piezas?.includes(pieza);
    if (nueva) {
      state.piezas.push(pieza);
      saveGame();
    }
    const info = PIEZAS.find((p) => p.id === pieza);
    this.time.delayedCall(900, () =>
      this.say([`¡Encontraste ${info?.nombre ?? 'una pieza de la rueda'}!`, ...((nueva && this.cfg.gana) || [])], () => this.finish()),
    );
  }

  finish() {
    this.mode = 'done';
    this.cameras.main.fade(600, 0, 0, 0, true);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      clearPresses();
      this.scene.resume(this.parent);
      this.scene.stop();
      done?.(this.found);
    });
  }

  say(lines, onClose) {
    this.dialog.open(lines, onClose);
  }

  update(time, delta) {
    const k = delta / (1000 / 60);

    if (this.dialog.active) {
      if (consume('a') || consume('b')) this.dialog.advance();
    }

    const swimming = this.mode === 'swim' && !this.dialog.active;
    const dir = swimming ? currentDirection() : null;
    if (swimming) {
      const spot = this.nearSpot();
      this.hint.setText(spot ? 'A: buscar' : '');
      if (consume('a') && spot) this.search(spot);
      consume('b');
    } else this.hint.setText('');

    // sin aire, sube sola a respirar
    const outOfAir = swimming && this.breath <= 0;
    const ax = dir === 'left' ? -0.12 : dir === 'right' ? 0.12 : 0;
    // flota hacia arriba poco a poco (mientras se lee un diálogo se queda quieta)
    const ay = outOfAir || dir === 'up' ? -0.12 : dir === 'down' ? 0.1 : swimming ? -0.03 : 0;
    this.vx = Phaser.Math.Clamp((this.vx + ax * k) * 0.94, -1.3, 1.3);
    this.vy = Phaser.Math.Clamp((this.vy + ay * k) * 0.94, -1, 1);
    this.her.x = Phaser.Math.Clamp(this.her.x + this.vx * k, 10, WORLD - 14);
    this.her.y = Phaser.Math.Clamp(this.her.y + this.vy * k, TOP, BOTTOM);
    if (Math.abs(this.vx) > 0.05) this.her.setFlipX(this.vx < 0);
    this.her.setAngle(Phaser.Math.Clamp(this.vy * 25, -25, 25) * (this.her.flipX ? -1 : 1));

    // aire: solo se gasta nadando; mientras se lee un texto o se busca en la arena se queda igual
    const under = this.her.y > TOP + 6;
    if (swimming || !under) this.breath = Phaser.Math.Clamp(this.breath + (under ? -0.16 : 1.6) * k, 0, BREATH);
    this.breathBar.width = (this.breath / BREATH) * 48;
    this.breathBar.fillColor = this.breath < 25 ? hex(C.red) : hex(C.white);

    // patadas
    const moving = Math.abs(this.vx) + Math.abs(this.vy) > 0.15;
    this.kickAcc += delta;
    if (this.kickAcc > (moving ? 160 : 400)) {
      this.kickAcc = 0;
      this.kick ^= 1;
      this.her.setTexture(`buceo-ella-${this.kick}`);
      this.him.setTexture(`buceo-el-${this.kick ^ 1}`);
    }

    // él la sigue un poquito atrás
    this.trail.push({ x: this.her.x, y: this.her.y, f: this.her.flipX });
    if (this.trail.length > 22) {
      const p = this.trail.shift();
      this.him.setPosition(p.x + (p.f ? 10 : -10), p.y + 4).setFlipX(p.f);
    }

    // el mar se mueve
    this.surface.tilePositionX = Math.sin(time / 800) * 6;
    this.rays.tilePositionX = this.cameras.main.scrollX * 0.3 + Math.sin(time / 1500) * 4;
    this.weeds.forEach((w, i) => w.setAngle(Math.sin(time / 600 + i) * 8));
    for (const f of this.fish) {
      f.img.x += f.vx * k;
      f.img.y = f.base + Math.sin(time / 700 + f.ph) * 3;
      if (f.img.x < 8 || f.img.x > WORLD - 8) {
        f.vx = -f.vx;
        f.img.setFlipX(f.vx < 0);
      }
    }
  }
}
