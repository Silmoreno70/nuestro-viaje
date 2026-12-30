// Pantalla de la rueda: muestra las piezas encontradas encimadas y las que faltan como sombra.
// Se abre con B desde el mundo, o sola cuando se encuentra una pieza nueva (data.nueva).
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playSfx } from '../music/index.js';
import { WHEEL_SIZE } from '../art/rueda.js';

const CX = 44; // centro de la rueda dentro de cada pieza (ver art/rueda.js)
const CY = 40;
import { FONT } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';
import { state } from '../systems/state.js';
import PIEZAS from '../data/piezas.json';

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;
const layer = (id) => (id === 'base' ? 0 : id === 'asientos' ? 2 : 1);

export default class PiezasScene extends Phaser.Scene {
  constructor() {
    super('Piezas');
  }

  init(data) {
    this.nueva = data.nueva ?? null;
  }

  create() {
    clearPresses();
    // Phaser reutiliza la misma escena cada vez que se abre: hay que reiniciar su estado.
    this.closing = false;
    const { width: W, height: H } = this.scale;
    this.add.rectangle(0, 0, W, H, hex(C.titleBg)).setOrigin(0);
    this.add.rectangle(0, 0, W, 15, hex(C.titleBand)).setOrigin(0);
    this.add.text(W / 2, 4, 'La rueda', { fontFamily: FONT, fontSize: '8px', color: C.gold }).setOrigin(0.5, 0);

    const found = state.piezas ?? [];
    const x = Math.round((W - WHEEL_SIZE) / 2);
    this.imgs = [];
    for (const p of [...PIEZAS].sort((a, b) => layer(a.id) - layer(b.id))) {
      const img = this.add.image(x + CX, 18 + CY, `pieza-${p.id}`).setOrigin(CX / WHEEL_SIZE, CY / WHEEL_SIZE);
      if (p.id !== 'base') this.imgs.push(img);
      if (!found.includes(p.id)) img.setTintFill(hex(C.titleBand));
      else if (p.id === this.nueva) this.reveal(img);
    }

    const style = { fontFamily: FONT, fontSize: '8px', color: C.white };
    const count = this.add.text(W / 2, 112, `${found.length} de ${PIEZAS.length} piezas`, style).setOrigin(0.5, 0);
    const nueva = PIEZAS.find((p) => p.id === this.nueva);
    const complete = nueva && found.length === PIEZAS.length;
    let label = null;
    if (nueva)
      label =
      this.add
        .text(W / 2, 124, `¡Nueva: ${nueva.corto}!`, { ...style, color: C.gold, align: 'center', lineSpacing: 2, wordWrap: { width: W - 8 } })
        .setOrigin(0.5, 0);

    this.ready = false;
    this.time.delayedCall(complete ? 4200 : this.nueva ? 1200 : 250, () => (this.ready = true));
    if (complete) this.celebrate(W, count, label);
    this.cameras.main.fadeIn(250, 0, 0, 0);
  }

  // ¡La rueda completa! Da una vuelta, brilla y salen destellos.
  celebrate(W, count, label) {
    this.time.delayedCall(1200, () => {
      this.tweens.add({ targets: this.imgs, angle: 360, duration: 1600, ease: 'Cubic.easeInOut' });
      const cx = W / 2;
      const cy = 18 + CY;
      for (let k = 0; k < 24; k++)
        this.time.delayedCall(k * 110, () => {
          const a = Math.random() * Math.PI * 2;
          const r = Phaser.Math.Between(30, 48);
          const s = this.add.image(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 'destello');
          this.tweens.add({ targets: s, alpha: 0, scale: 1.8, duration: 600, onComplete: () => s.destroy() });
        });
    });
    this.time.delayedCall(2900, () => {
      const flash = this.add.rectangle(0, 0, W, this.scale.height, hex(C.white)).setOrigin(0).setAlpha(0);
      this.tweens.add({ targets: flash, alpha: 0.9, duration: 150, yoyo: true, onComplete: () => flash.destroy() });
      playSfx('completa', { baja: 3 });
      count.setText('¡Al fin!').setColor(C.gold);
      label?.setText('¡Completaste la rueda!');
      this.tweens.add({ targets: count, scale: 1.25, duration: 200, yoyo: true, repeat: 2 });
    });
  }

  // La pieza nueva empieza como sombra y aparece con un parpadeo.
  reveal(img) {
    img.setTintFill(hex(C.titleBand));
    this.time.delayedCall(500, () => {
      playSfx('pieza', { baja: 1.1 });
      img.setTintFill(hex(C.white));
      this.time.delayedCall(120, () => {
        img.clearTint();
        this.tweens.add({ targets: img, alpha: 0.4, duration: 120, yoyo: true, repeat: 2 });
      });
    });
  }

  update() {
    if (this.closing) return;
    const pressed = consume('a') || consume('b');
    if (!pressed || !this.ready) return;
    this.closing = true;
    this.cameras.main.fade(250, 0, 0, 0, true); // true: aunque siga el fundido de entrada
    this.cameras.main.once('camerafadeoutcomplete', () => {
      clearPresses();
      this.scene.resume('World');
      this.scene.stop();
    });
  }
}
