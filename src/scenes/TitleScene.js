import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { FONT } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';
import { loadSave, newGame, continueGame } from '../systems/state.js';
import { musicReady, playMusic, playSfx } from '../music/index.js';

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    clearPresses();
    this.starting = false;
    const W = this.scale.width;

    this.add.rectangle(0, 0, W, 144, hex(C.titleBg)).setOrigin(0);
    this.add.rectangle(0, 52, W, 50, hex(C.titleBand)).setOrigin(0);
    this.add.tileSprite(0, 112, W, 32, 'pasto').setOrigin(0);

    const title = (y, str) => {
      this.add.text(W / 2 + 1, y + 1, str, { fontFamily: FONT, fontSize: '16px', color: C.outline }).setOrigin(0.5, 0);
      this.add.text(W / 2, y, str, { fontFamily: FONT, fontSize: '16px', color: C.gold }).setOrigin(0.5, 0);
    };
    title(14, 'Nuestro');
    title(34, 'viaje');

    // Los dos, de frente, con un corazón en medio.
    this.add.sprite(W / 2 - 20, 64, 'ella', 'down0').setOrigin(0);
    this.add.sprite(W / 2 + 4, 64, 'el', 'down0').setOrigin(0);
    const heart = this.add.image(W / 2 - 4, 56, 'corazon').setOrigin(0);
    this.tweens.add({ targets: heart, y: 53, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.options = loadSave() ? ['Continuar', 'Nuevo viaje'] : ['Comenzar'];
    this.selected = 0;
    this.optionTexts = this.options.map((label, i) =>
      this.add.text(W / 2 - 36, 88 + i * 11, label, { fontFamily: FONT, fontSize: '8px', color: C.white }),
    );
    this.cursor = this.add.graphics().fillStyle(hex(C.gold)).fillTriangle(0, 0, 0, 6, 4, 3);
    this.placeCursor();

    // La primera pulsación solo despierta la música (el navegador no la deja sonar antes) y muestra el menú.
    playMusic('titulo');
    this.waiting = !musicReady();
    if (this.waiting) {
      [...this.optionTexts, this.cursor].forEach((o) => o.setVisible(false));
      this.prompt = this.add.text(W / 2, 91, 'Presiona A', { fontFamily: FONT, fontSize: '8px', color: C.white }).setOrigin(0.5, 0);
      this.tweens.add({ targets: this.prompt, alpha: 0, duration: 600, yoyo: true, repeat: -1, ease: 'Stepped' });
    }

    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  placeCursor() {
    const t = this.optionTexts[this.selected];
    this.cursor.setPosition(t.x - 8, t.y + 1);
  }

  update() {
    if (this.starting) return;
    if (this.waiting) {
      if (!['a', 'b', 'up', 'down', 'left', 'right'].filter((b) => consume(b)).length) return;
      this.waiting = false;
      this.prompt.destroy();
      [...this.optionTexts, this.cursor].forEach((o) => o.setVisible(true));
      return;
    }
    if (consume('up') || consume('down')) {
      this.selected = (this.selected + 1) % this.options.length;
      this.placeCursor();
      if (this.options.length > 1) playSfx('mover');
    }
    consume('left');
    consume('right');
    consume('b');
    if (!consume('a')) return;

    this.starting = true;
    if (this.options[this.selected] === 'Continuar') continueGame();
    else newGame();
    playSfx('aceptar');
    this.cameras.main.fade(300, 0, 0, 0, true); // true: aunque siga el fundido de entrada
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('World'));
  }
}
