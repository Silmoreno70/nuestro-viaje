// La lista de destinos de la taquilla: ↑ ↓ eligen, A viaja y B se queda.
// Los boletos están en src/data/boletos.json; no sale el del lugar donde ya están.
// data: { aqui: id del lugar actual, onDone(boleto) } (sin boleto si se quedaron)
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playSfx } from '../music/index.js';
import { FONT } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';
import BOLETOS from '../data/boletos.json';

const W = 160;
const H = 144;
const TOP = 20;
const ROW = 15;

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class BoletosScene extends Phaser.Scene {
  constructor() {
    super('Boletos');
  }

  init(data) {
    this.aqui = data.aqui;
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    this.closing = false;
    this.selected = 0;
    this.options = BOLETOS.boletos.filter((b) => b.lugar !== this.aqui);

    this.add.rectangle(0, 0, W, H, hex(C.titleBg)).setOrigin(0);
    this.add.rectangle(0, 0, W, 15, hex(C.titleBand)).setOrigin(0);
    const text = (x, y, str, color) => this.add.text(x, y, str, { fontFamily: FONT, fontSize: '8px', color });
    text(W / 2, 4, BOLETOS.titulo, C.gold).setOrigin(0.5, 0);
    this.rows = this.options.map((b, i) => {
      const img = this.add.image(6, TOP + i * ROW, 'boleto').setOrigin(0);
      text(23, TOP + 3 + i * ROW, b.nombre, C.outline);
      return img;
    });
    this.cursor = this.add.graphics().fillStyle(hex(C.outline)).fillTriangle(0, 0, 0, 6, 4, 3);
    text(W / 2, 132, 'A viajar  B salir', C.white).setOrigin(0.5, 0);
    this.select(0);
    this.cameras.main.fadeIn(200, 0, 0, 0);
  }

  select(i) {
    this.selected = (i + this.options.length) % this.options.length;
    this.rows.forEach((r, k) => r.setTexture(k === this.selected ? 'boleto-elegido' : 'boleto'));
    this.cursor.setPosition(10, TOP + 3 + this.selected * ROW);
  }

  close(boleto) {
    this.closing = true;
    playSfx(boleto ? 'aceptar' : 'salir');
    this.cameras.main.fade(250, 0, 0, 0, true); // true: aunque siga el fundido de entrada
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      clearPresses();
      this.scene.resume('World');
      this.scene.stop();
      done?.(boleto);
    });
  }

  update() {
    if (this.closing) return;
    const step = (consume('down') ? 1 : 0) - (consume('up') ? 1 : 0);
    consume('left');
    consume('right');
    if (step) {
      playSfx('mover');
      this.select(this.selected + step);
    }
    if (consume('a')) this.close(this.options[this.selected]);
    else if (consume('b')) this.close(null);
  }
}
