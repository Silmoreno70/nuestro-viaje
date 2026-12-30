// El final: de noche, arriba de la Estrella de Puebla. La rueda gira, hay fuegos artificiales
// de fondo, sale el mensaje (cada frase en su cuadro; si no cabe, sigue en el siguiente) y al final "Continuará...".
// data: { cfg: "final" del objeto estrella en src/places/puebla.json, parent, onDone }
//   cfg: { subir: [...], mensaje: [...], continuara: 'Continuará...' }
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playMusic, playSfx } from '../music/index.js';
import { buildEstrella } from './estrella.js';
import Dialog, { FONT, paginate, parpadear } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';

const W = 160;
const H = 144;
const AXLE_X = 80;
const AXLE_Y = 62;
const SPIN = 0.0001; // radianes por milisegundo: una vuelta en ~1 minuto; su cabina sube mientras sale el mensaje
const COLORS = [C.gold, C.flowerB, C.tileBlueLight, C.red, C.palma, C.flowerA, C.flowerCenter];
const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class EstrellaScene extends Phaser.Scene {
  constructor() {
    super('Estrella');
  }

  init(data) {
    this.cfg = data.cfg ?? {};
    this.parent = data.parent ?? 'World';
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    playMusic('estrella');
    this.mode = 'intro';
    this.spin = 0;
    this.panel = null; // si se suben otra vez, el recuadro del mensaje se hace de nuevo
    this.endReady = false;
    this.pages = paginate(this.cfg.mensaje ?? ['Te amo.']); // hasta 3 renglones por cuadro

    // cielo de noche con estrellas y luna
    [['#141433', 0, 50], ['#1d1f4a', 50, 40], ['#2a2a5c', 90, 54]].forEach(([c, y, h]) => this.add.rectangle(0, y, W, h, hex(c)).setOrigin(0));
    this.stars = Array.from({ length: 30 }, () =>
      this.add.rectangle(Phaser.Math.Between(0, W), Phaser.Math.Between(0, 90), 1, 1, hex(C.white)).setAlpha(Math.random()),
    );
    this.add.circle(24, 18, 7, hex(C.cream));
    this.add.circle(27, 16, 6, hex('#141433'));
    this.add.image(0, H - 30, 'fondo-puebla').setOrigin(0).setTint(0x4a3f6b).setDepth(2);
    for (let k = 0; k < 18; k++) this.add.rectangle(Phaser.Math.Between(2, W - 2), Phaser.Math.Between(H - 20, H - 2), 1, 1, hex(C.gold)).setDepth(3);

    this.estrella = buildEstrella(this, AXLE_X, AXLE_Y, 6, { nuestra: true });

    this.dialog = new Dialog(this);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    this.time.delayedCall(1000, () =>
      this.dialog.open(this.cfg.subir ?? ['¡Nos subimos a la Estrella!'], () => {
        this.mode = 'ride';
        this.tweens.add({ targets: this, spin: SPIN, duration: 1500 });
        this.time.addEvent({ delay: 550, loop: true, callback: () => this.firework() });
        this.firework();
        // cuando la cabina va subiendo, el mensaje
        this.time.delayedCall(5500, () => this.showMessage(0));
      }),
    );
  }

  // Un cohete sube y truena en círculo de chispitas.
  firework() {
    const x = Phaser.Math.Between(12, W - 12);
    const y = Phaser.Math.Between(10, 56);
    const color = hex(Phaser.Utils.Array.GetRandom(COLORS));
    if (Math.random() < 0.4) playSfx('silbido');
    const rocket = this.add.rectangle(x, H - 30, 1, 3, color).setDepth(1);
    this.tweens.add({
      targets: rocket,
      y,
      duration: 700,
      ease: 'Sine.easeOut',
      onComplete: () => {
        rocket.destroy();
        playSfx(Math.random() < 0.5 ? 'cohete' : 'coheteLejos');
        const n = 20;
        const size = Phaser.Math.Between(18, 28);
        const inner = hex(Phaser.Utils.Array.GetRandom(COLORS));
        for (let k = 0; k < n; k++) {
          const a = (k * Math.PI * 2) / n;
          for (const [r, c, d] of [[size, color, 1300], [size * 0.55, inner, 1000]]) {
            const p = this.add.rectangle(x, y, 2, 2, c).setDepth(1);
            this.tweens.add({
              targets: p,
              x: x + Math.cos(a) * r,
              y: y + Math.sin(a) * r + r / 4, // abren y caen un poquito
              duration: d,
              ease: 'Cubic.easeOut',
              onComplete: () => p.destroy(),
            });
            this.tweens.add({ targets: p, alpha: 0, duration: d * 0.6, delay: d * 0.4 }); // y se apagan
          }
        }
        const flash = this.add.circle(x, y, 5, hex(C.white)).setDepth(1);
        this.tweens.add({ targets: flash, alpha: 0, scale: 2.5, duration: 300, onComplete: () => flash.destroy() });
      },
    });
  }

  // El mensaje, cuadro por cuadro, en un recuadro oscuro abajo (se ven la rueda y los fuegos).
  showMessage(i) {
    if (i >= this.pages.length) return this.showEnd();
    this.mode = 'message';
    this.msgIndex = i;
    if (!this.panel) {
      this.panel = this.add.graphics().setDepth(50);
      this.panel.fillStyle(hex(C.outline), 0.8).fillRect(4, 96, W - 8, 44);
      this.panel.lineStyle(1, hex(C.gold)).strokeRect(4.5, 96.5, W - 9, 43);
      this.msg = this.add
        .text(W / 2, 118, '', { fontFamily: FONT, fontSize: '8px', color: C.white, align: 'center', lineSpacing: 4 })
        .setOrigin(0.5)
        .setDepth(51);
      this.msgArrow = this.add.triangle(W - 11, 134, 0, 0, 6, 0, 3, 3, hex(C.gold)).setDepth(51);
      parpadear(this, this.msgArrow);
    }
    this.msg.setText(this.pages[i]).setAlpha(0);
    this.msgArrow.setVisible(false);
    this.msgReady = false;
    this.tweens.add({ targets: this.msg, alpha: 1, duration: 700 });
    this.time.delayedCall(1300, () => {
      this.msgReady = true;
      this.msgArrow.setVisible(true);
    });
  }

  showEnd() {
    this.mode = 'end';
    this.msgArrow.setVisible(false);
    this.tweens.add({ targets: this.msg, alpha: 0, duration: 500 });
    const end = this.add
      .text(W / 2, 118, this.cfg.continuara ?? 'Continuará...', { fontFamily: FONT, fontSize: '8px', color: C.gold })
      .setOrigin(0.5)
      .setDepth(51)
      .setAlpha(0);
    this.tweens.add({ targets: end, alpha: 1, duration: 1500, delay: 600 });
    this.time.delayedCall(3500, () => (this.endReady = true));
  }

  finish() {
    this.mode = 'done';
    this.cameras.main.fade(1200, 0, 0, 0, true);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      clearPresses();
      this.scene.resume(this.parent);
      this.scene.stop();
      done?.();
    });
  }

  update(time, delta) {
    this.estrella.turn(this.spin * delta);
    this.stars.forEach((s, i) => s.setAlpha(0.4 + 0.6 * Math.abs(Math.sin(time / 900 + i))));

    if (this.dialog.active) {
      if (consume('a') || consume('b')) this.dialog.advance();
      return;
    }
    const pressed = consume('a') || consume('b');
    if (!pressed) return;
    if (this.mode === 'message' && this.msgReady) this.showMessage(this.msgIndex + 1);
    else if (this.mode === 'end' && this.endReady) this.finish();
  }
}
