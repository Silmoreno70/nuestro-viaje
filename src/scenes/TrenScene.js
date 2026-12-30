// El tren a Puebla (los textos vienen de "tren-puebla" en src/data/transportes.json):
// sale de Querétaro entre campos, pasan los volcanes (Popocatépetl e Iztaccíhuatl) y llega a Puebla.
// Reutiliza las herramientas del viaje a Oaxaca (capas de paisaje, diálogos, fundidos).
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playMusic, playSfx } from '../music/index.js';
import OaxacaScene from './OaxacaScene.js';

const TRAIN_Y = 64; // las ruedas pisan los rieles (y 92)
const LOCO_X = 100;

export default class TrenScene extends OaxacaScene {
  constructor() {
    super('Tren');
  }

  // En vez del autobús de Oaxaca, el tren.
  busLeg() {
    playMusic('viaje');
    playSfx('silbato');
    this.sky([[C.sky, 0, 92], [C.waterLight, 0, 12]]);
    this.keep(this.add.image(130, 16, 'sol'));
    this.strip(8, 20, 'nubecitas', 0.05);
    this.volcanes = this.strip(36, 46, 'volcanes', 0.04, 0);
    this.strip(48, 34, 'fondo-montes', 0.15);
    this.puebla = this.strip(56, 30, 'fondo-puebla', 0.3, 0);
    this.strip(82, 10, 'pasto-frente', 0.7);
    this.strip(90, 10, 'vias', 1);
    this.strip(100, 44, 'pasto-frente', 1.4);

    const parts = [
      this.add.image(0, 0, 'tren-vagon').setOrigin(0),
      this.add.image(48, 0, 'tren-vagon-nos').setOrigin(0),
      this.add.image(96, 0, 'tren-loco').setOrigin(0),
    ];
    this.train = this.keep(this.add.container(LOCO_X - 96, TRAIN_Y, parts).setDepth(3));
    this.tweens.add({ targets: this.train, y: TRAIN_Y + 1, duration: 180, yoyo: true, repeat: -1, ease: 'Stepped' });

    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.tweens.add({ targets: this, speed: 3, duration: 2000, ease: 'Sine.easeIn' });
    this.time.addEvent({ delay: 260, loop: true, callback: () => this.puff() });
    this.time.delayedCall(1500, () => this.say(this.t.tren ?? ['¡Rumbo a Puebla!'], () => this.toVolcanoes()));
  }

  // Humo de la chimenea, que se queda atrás.
  puff() {
    const p = this.keep(this.add.circle(this.train.x + 106, this.train.y - 2, 2, Phaser.Display.Color.HexStringToColor(C.white).color).setDepth(4));
    this.tweens.add({ targets: p, x: p.x - 30 - this.speed * 10, y: p.y - 18, scale: 2.5, alpha: 0, duration: 1100, onComplete: () => p.destroy() });
  }

  toVolcanoes() {
    this.tweens.add({ targets: this.volcanes, alpha: 1, duration: 2500 });
    this.time.delayedCall(3000, () => this.say(this.t.volcanes ?? ['¡Los volcanes!'], () => this.arrive()));
  }

  arrive() {
    this.tweens.add({ targets: this.puebla, alpha: 1, duration: 2000 });
    this.time.delayedCall(1500, () => this.tweens.add({ targets: this, speed: 0, duration: 2200, ease: 'Sine.easeOut' }));
    this.time.delayedCall(3800, () => {
      this.showBanner(this.t.destino?.nombre ?? 'Puebla');
      this.time.delayedCall(800, () => this.say(this.t.llegada ?? ['¡Llegamos a Puebla!'], () => this.finish()));
    });
  }
}
