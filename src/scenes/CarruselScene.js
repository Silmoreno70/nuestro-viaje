// El carrusel junto a la Estrella de Puebla: los dos dan vueltas en los caballitos.
// data: { cfg: el objeto "carrusel" del lugar (dialogo), parent, onDone }
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playMusic } from '../music/index.js';
import Dialog from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';

const W = 160;
const CX = 80;
const RX = 56; // radio de la vuelta (de lado se ve como elipse)
const TOP = 44; // donde termina el techo
const HORSE_Y = 70;
const RIDE_MS = 7000;
const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class CarruselScene extends Phaser.Scene {
  constructor() {
    super('Carrusel');
  }

  init(data) {
    this.cfg = data.cfg ?? {};
    this.parent = data.parent ?? 'World';
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    playMusic('carrusel');
    this.done = false;
    this.theta = 0;
    this.spin = 0;
    this.add.rectangle(0, 0, W, 144, hex(C.tarde5)).setOrigin(0);
    this.add.rectangle(0, 0, W, 40, hex(C.tarde6)).setOrigin(0);
    this.add.rectangle(0, 96, W, 48, hex(C.grassDark)).setOrigin(0);
    this.add.image(CX, 94, 'carrusel-piso').setOrigin(0.5, 0).setDepth(1);
    this.add.rectangle(CX, TOP, 6, 52, hex(C.rosa)).setOrigin(0.5, 0).setDepth(5).setStrokeStyle(1, hex(C.outline));
    this.add.image(CX, 6, 'carrusel-techo').setOrigin(0.5, 0).setDepth(20);

    const keys = ['caballito-ella', 'caballito-el', 'caballito', 'caballito', 'caballito', 'caballito'];
    this.horses = keys.map((key, k) => ({
      img: this.add.image(0, 0, key).setOrigin(0.5, 1),
      pole: this.add.rectangle(0, TOP, 1, 10, hex(C.gold)).setOrigin(0.5, 0),
      ph: (k * Math.PI * 2) / keys.length,
    }));
    this.placeHorses(0);

    this.dialog = new Dialog(this);
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.tweens.add({ targets: this, spin: 0.0016, duration: 1500, ease: 'Sine.easeIn' });
    this.time.delayedCall(RIDE_MS - 1500, () => this.tweens.add({ targets: this, spin: 0, duration: 1500, ease: 'Sine.easeOut' }));
    this.time.delayedCall(RIDE_MS + 200, () =>
      this.dialog.open(this.cfg.dialogo ?? ['¡Vueltas y vueltas en el carrusel!'], () => this.finish()),
    );
  }

  placeHorses(time) {
    for (const h of this.horses) {
      const a = this.theta + h.ph;
      const front = Math.sin(a) > 0;
      const x = CX + Math.cos(a) * RX;
      const y = HORSE_Y + Math.sin(a) * 6 + Math.sin(time / 260 + h.ph * 2) * 3 * Math.min(1, this.spin / 0.0016);
      h.img.setPosition(Math.round(x), Math.round(y + 12)).setDepth(front ? 10 : 3).setFlipX(!front); // los de enfrente van hacia la derecha
      h.img.setTint(front ? 0xffffff : 0xb0a0b8);
      h.pole.setPosition(Math.round(x), TOP).setDepth(front ? 9 : 2);
      h.pole.height = 98 + Math.sin(a) * 4 - TOP; // el tubo va del techo al piso, atravesando el caballito
    }
  }

  finish() {
    this.done = true;
    this.cameras.main.fade(500, 0, 0, 0, true);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      clearPresses();
      this.scene.resume(this.parent);
      this.scene.stop();
      done?.();
    });
  }

  update(time, delta) {
    this.theta -= this.spin * delta;
    this.placeHorses(time);
    if (this.done) return;
    if (this.dialog.active) {
      if (consume('a') || consume('b')) this.dialog.advance();
    } else {
      consume('a');
      consume('b');
    }
  }
}
