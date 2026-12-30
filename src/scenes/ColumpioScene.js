// El columpio de la cima de la Sierra: ella se columpia colgada de la rama del árbol torcido,
// arriba del mar de nubes, con la peña al fondo; él la mira desde la orilla.
// A = impulsarse, B = bajarse. Los textos vienen del objeto "columpio" del lugar.
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playSfx } from '../music/index.js';
import { RAMA } from '../art/sierra.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';

const W = 160;
const ROPE = 56; // largo de las cuerdas
const PERIOD = 2400; // ms de una ida y vuelta
const MAX_AMP = 32; // grados
const PUSHES_FOR_MEMORY = 3;
const CREAK_AMP = 9; // grados: si se mece menos que esto, las cuerdas ya no rechinan

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class ColumpioScene extends Phaser.Scene {
  constructor() {
    super('Columpio');
  }

  init(data) {
    this.obj = data.obj ?? {};
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    this.closing = false;
    this.mode = 'intro';
    this.amp = 4;
    this.phase = 0;
    this.pushes = 0;
    this.lastPush = -Infinity;
    this.toldMemory = false;

    // Cielo de la mañana, en franjas.
    [['#7fb3e3', 0, 26], ['#99c6ec', 26, 18], ['#b7d8f2', 44, 14], ['#d6eaf7', 58, 30]].forEach(([c, y, h]) =>
      this.add.rectangle(0, y, W, h, hex(c)).setOrigin(0),
    );
    this.add.tileSprite(0, 50, W, 34, 'fondo-montes').setOrigin(0).setTilePosition(40, 0);
    this.add.image(122, 104, 'pena-grande').setOrigin(0.5, 1);
    this.clouds = this.add.tileSprite(0, 76, W, 70, 'mar-nubes').setOrigin(0);
    this.cloudsFront = this.add.tileSprite(0, 112, W, 70, 'mar-nubes').setOrigin(0).setTilePosition(37, 0).setAlpha(0.9);

    this.add.image(0, 104, 'ladera').setOrigin(0).setDepth(3);
    this.el = this.add.sprite(36, 92, 'el', 'side0').setOrigin(0).setDepth(4);
    this.add.image(0, 0, 'arbol-escena').setOrigin(0).setDepth(6);

    // El columpio: cuerdas, tabla y ella sentada, girando desde la rama.
    const ropes = this.add.graphics();
    ropes.fillStyle(hex(C.outline)).fillRect(-7, 0, 3, ROPE).fillRect(4, 0, 3, ROPE);
    ropes.fillStyle(hex(C.wood)).fillRect(-6, 0, 1, ROPE).fillRect(5, 0, 1, ROPE);
    const seat = this.add.graphics();
    seat.fillStyle(hex(C.outline)).fillRect(-9, ROPE - 1, 18, 5);
    seat.fillStyle(hex(C.wood)).fillRect(-8, ROPE, 16, 2);
    seat.fillStyle(hex(C.woodDark)).fillRect(-8, ROPE + 2, 16, 1);
    const ella = this.add.sprite(-8, ROPE - 13, 'ella', 'side0').setOrigin(0);
    this.swingArm = this.add.container(RAMA.x, RAMA.y, [ropes, ella, seat]).setDepth(5);

    this.hint = this.makeLabel('A impulsa  B baja').setAlpha(0);
    this.dialog = new Dialog(this);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.time.delayedCall(700, () =>
      this.say(this.obj.antes ?? ['¡Un columpio en la cima!'], () => {
        this.mode = 'swing';
        this.tweens.add({ targets: this.hint, alpha: 1, duration: 300 });
      }),
    );
  }

  makeLabel(text) {
    const t = this.add.text(0, 0, text, { fontFamily: FONT, fontSize: '8px', color: C.outline });
    const w = t.width + 10;
    const x = Math.round((W - w) / 2);
    t.setPosition(x + 5, 3);
    const box = this.add.graphics();
    box.fillStyle(hex(C.outline)).fillRect(x - 1, -1, w + 2, 15);
    box.fillStyle(hex(C.white)).fillRect(x, 0, w, 13);
    return this.add.container(0, 0, [box, t]).setDepth(20);
  }

  push() {
    this.amp = Math.min(MAX_AMP, this.amp + 7);
    this.pushes++;
    this.lastPush = this.time.now;
    playSfx('rechinido');
    if (this.pushes === PUSHES_FOR_MEMORY && !this.toldMemory && this.obj.dialogo?.length) {
      this.toldMemory = true;
      this.time.delayedCall(1400, () => this.say(this.obj.dialogo));
    }
  }

  finish() {
    this.closing = true;
    this.cameras.main.fade(500, 0, 0, 0, true);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      clearPresses();
      this.scene.resume('World');
      this.scene.stop();
      done?.();
    });
  }

  say(lines, onClose) {
    this.dialog.open(lines, onClose);
  }

  update(_time, delta) {
    // El columpio sigue meciéndose aunque haya un diálogo; poco a poco pierde impulso.
    const half = Math.floor(this.phase / Math.PI);
    this.phase += (delta / PERIOD) * Math.PI * 2;
    // en cada ida y cada vuelta rechina, más bajito que al impulsarse
    if (Math.floor(this.phase / Math.PI) !== half && this.amp > CREAK_AMP && !this.closing && this.time.now - this.lastPush > 700)
      playSfx(half % 2 ? 'rechinaIda' : 'rechinaVuelta');
    this.amp = Math.max(3, this.amp * (1 - delta * 0.00012));
    this.swingArm.setAngle(this.amp * Math.sin(this.phase));
    this.clouds.tilePositionX += delta * 0.004;
    this.cloudsFront.tilePositionX += delta * 0.007;

    if (this.closing) return;
    if (this.dialog.active) {
      if (consume('a') || consume('b')) this.dialog.advance();
      return;
    }
    const a = consume('a');
    const b = consume('b');
    if (this.mode !== 'swing') return;
    if (a) this.push();
    else if (b) this.finish();
  }
}
