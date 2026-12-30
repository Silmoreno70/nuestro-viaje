// Escena de la taza (Taller de cerámica):
// 1. Ella pinta los cuadros del globo aerostático y la canasta.
// 2. La taza gira y aparece el gato con el letrero; el mensaje se escribe letra por letra.
// 3. Responde pintando la casilla de "Sí" o la de "No".
// Los textos vienen del objeto "taza" en taller-ceramica.json.
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playSfx } from '../music/index.js';
import { MUG_W, PATCHES, SIGN, makeMugTextures } from '../art/taza.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';

const MUG_X = 12; // esquina de la taza grande en pantalla
const MUG_Y = 8;
const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class TazaScene extends Phaser.Scene {
  constructor() {
    super('Taza');
  }

  init(data) {
    this.obj = data.obj ?? {};
    this.onDone = data.onDone;
  }

  create() {
    makeMugTextures(this);
    clearPresses();
    this.mode = 'paint';

    this.drawBackground();
    // La taza gira sobre su centro, así que el contenedor está en el centro y todo se corre medio ancho.
    this.mug = this.add.container(MUG_X + MUG_W / 2, MUG_Y);
    this.base = this.add.image(-MUG_W / 2, 0, 'taza-globo').setOrigin(0);
    this.mug.add(this.base);

    this.patches = PATCHES.map((p) => ({ ...p, img: null }));
    this.cursor = this.patches[0];

    // El pincel va dentro de un contenedor: el contenedor se mueve y el dibujo de adentro rebota.
    const brushImg = this.add.image(0, 0, 'pincel').setOrigin(0);
    this.brush = this.add.container(0, 0, [brushImg]).setDepth(10);
    this.tweens.add({ targets: brushImg, y: -2, duration: 300, yoyo: true, repeat: -1, ease: 'Stepped' });
    this.pointBrush(this.cursor.cx, this.cursor.cy);

    this.hint = this.makeLabel(this.obj.pista ?? 'Pinta tu taza');
    this.dialog = new Dialog(this);
    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  // ---------- Dibujo ----------

  drawBackground() {
    const g = this.add.graphics();
    const { width: W, height: H } = this.scale;
    g.fillStyle(hex(C.rosa)).fillRect(0, 0, W, H);
    g.fillStyle(hex(C.rosaLight)).fillRect(0, 0, W, 6);
    // mantel de cuadritos
    const top = 88;
    for (let y = top; y < H; y += 4)
      for (let x = 0; x < W; x += 4) {
        const band = ((x >> 2) % 2) + (((y - top) >> 2) % 2);
        g.fillStyle(hex(band === 2 ? C.ginghamDark : band === 1 ? C.gingham : C.white)).fillRect(x, y, 4, 4);
      }
    g.fillStyle(hex(C.ginghamDark)).fillRect(0, top, W, 1);
    g.fillStyle(hex(C.ginghamDark)).fillEllipse(MUG_X + MUG_W / 2, MUG_Y + 88, 104, 8);
  }

  makeLabel(text) {
    const t = this.add.text(0, 0, text, { fontFamily: FONT, fontSize: '8px', color: C.outline });
    const w = t.width + 10;
    const x = Math.round((this.scale.width - w) / 2);
    t.setPosition(x + 5, 3);
    const box = this.add.graphics();
    box.fillStyle(hex(C.outline)).fillRect(x - 1, -1, w + 2, 15);
    box.fillStyle(hex(C.white)).fillRect(x, 0, w, 13);
    return this.add.container(0, 0, [box, t]).setDepth(20);
  }

  /** Pone la punta del pincel en un punto de la taza. */
  pointBrush(x, y) {
    this.brush.setPosition(MUG_X + x - 2, MUG_Y + y - 12);
  }

  // ---------- Bucle ----------

  update() {
    if (this.mode === 'paint') return this.updatePaint();
    if (this.mode === 'ask') return this.updateAsk();
    if (this.mode === 'talk' && this.dialog.active && (consume('a') || consume('b'))) this.dialog.advance();
  }

  // ---------- 1. Pintar el globo ----------

  updatePaint() {
    const dir = Object.keys(DIRS).find((d) => consume(d));
    if (dir) this.moveCursor(dir);
    consume('b');
    if (consume('a')) this.paint(this.cursor);
  }

  // Salta al cuadro más cercano en esa dirección.
  moveCursor(dir) {
    const [dx, dy] = DIRS[dir];
    const from = this.cursor;
    let best = null;
    let bestScore = Infinity;
    for (const p of this.patches) {
      const along = (p.cx - from.cx) * dx + (p.cy - from.cy) * dy;
      if (along <= 2) continue;
      const across = Math.abs((p.cx - from.cx) * dy) + Math.abs((p.cy - from.cy) * dx);
      const score = along + across * 2;
      if (score < bestScore) {
        best = p;
        bestScore = score;
      }
    }
    if (!best) return;
    this.cursor = best;
    this.pointBrush(best.cx, best.cy);
  }

  paint(p) {
    if (p.img) return;
    playSfx('pincel');
    p.img = this.add.image(p.x0 - MUG_W / 2, p.y0, p.id).setOrigin(0);
    this.mug.add(p.img);
    this.tweens.add({ targets: p.img, y: p.y0 - 1, duration: 70, yoyo: true });
    const left = this.patches.filter((q) => !q.img);
    if (!left.length) return this.turnMug();
    // el pincel pasa al siguiente cuadro sin pintar
    const i = this.patches.indexOf(p);
    this.cursor = this.patches.slice(i + 1).find((q) => !q.img) ?? left[0];
    this.pointBrush(this.cursor.cx, this.cursor.cy);
  }

  // ---------- 2. La taza gira y aparece el letrero ----------

  turnMug() {
    this.mode = 'turn';
    this.brush.setVisible(false);
    this.tweens.add({ targets: this.hint, alpha: 0, duration: 300 });
    this.time.delayedCall(700, () =>
      this.tweens.add({
        targets: this.mug,
        scaleX: 0,
        duration: 260,
        ease: 'Sine.easeIn',
        onComplete: () => {
          this.patches.forEach((p) => p.img.destroy());
          this.base.setTexture('taza-gato');
          this.tweens.add({
            targets: this.mug,
            scaleX: 1,
            duration: 260,
            ease: 'Sine.easeOut',
            onComplete: () => this.time.delayedCall(400, () => this.revealSign()),
          });
        },
      }),
    );
  }

  addText(x, y, text, color = C.outline) {
    const t = this.add.text(x - MUG_W / 2, y, text, { fontFamily: FONT, fontSize: '8px', color });
    this.mug.add(t);
    return t;
  }

  revealSign() {
    this.mode = 'reveal';
    const lines = (this.obj.mensaje ?? ['¿Puedo', 'ser tu', 'novio?']).slice(0, SIGN.renglones.length);
    const first = Math.floor((SIGN.renglones.length - lines.length) / 2);
    const texts = lines.map((line, i) =>
      this.addText(Math.round(SIGN.centro - (line.length * 8) / 2), SIGN.renglones[first + i], '', C.redDark),
    );
    const chars = lines.flatMap((line, i) => [...line].map((ch) => [i, ch]));
    let n = 0;
    this.time.addEvent({
      delay: 110,
      repeat: chars.length - 1,
      callback: () => {
        const [i, ch] = chars[n++];
        texts[i].setText(texts[i].text + ch);
        if (n < chars.length) return;
        this.time.delayedCall(300, () => {
          for (const key of ['si', 'no']) {
            const { label, box } = SIGN[key];
            this.addText(label.x, label.y, key === 'si' ? 'Sí' : 'No');
            this[`box_${key}`] = this.add.image(box.x - MUG_W / 2, box.y, 'casilla').setOrigin(0);
            this.mug.add(this[`box_${key}`]);
          }
          this.time.delayedCall(500, () => this.ask());
        });
      },
    });
  }

  // ---------- 3. Sí / No ----------

  ask() {
    clearPresses();
    this.mode = 'ask';
    this.answer = 'si';
    this.hint.destroy();
    this.hint = this.makeLabel(this.obj.pistaRespuesta ?? 'Pinta tu respuesta');
    this.brush.setVisible(true);
    this.pointAnswer();
    this.dialog.open([this.obj.pregunta ?? '¿Puedo ser tu novio?']);
  }

  pointAnswer() {
    const { box } = SIGN[this.answer];
    this.pointBrush(box.x + 5, box.y + 5);
  }

  updateAsk() {
    if (this.dialog.typing) {
      if (consume('a')) this.dialog.finishTyping();
      return;
    }
    this.dialog.arrow.setVisible(false); // aquí A pinta la casilla, no pasa de cuadro
    if (Object.keys(DIRS).some((d) => consume(d))) {
      this.answer = this.answer === 'si' ? 'no' : 'si';
      this.pointAnswer();
    }
    consume('b');
    if (consume('a')) this.choose(this.answer === 'si');
  }

  choose(yes) {
    this.mode = 'talk';
    this.brush.setVisible(false);
    this.hint.setVisible(false);
    const box = yes ? this.box_si : this.box_no;
    box.setTexture(yes ? 'casilla-si' : 'casilla-no');
    this.tweens.add({ targets: box, y: box.y - 2, duration: 80, yoyo: true });
    if (yes) {
      this.celebrate();
      return this.dialog.open(this.obj.si ?? ['¡Sí!'], () => this.finish());
    }
    playSfx('mover');
    this.tweens.add({ targets: this.mug, x: this.mug.x + 2, duration: 50, yoyo: true, repeat: 5 });
    this.dialog.open(this.obj.no ?? ['¿Lo piensas otra vez?'], () => {
      box.setTexture('casilla');
      this.ask();
    });
  }

  celebrate() {
    playSfx('pieza', { baja: 1.1 });
    this.tweens.add({ targets: this.mug, y: MUG_Y - 4, duration: 150, yoyo: true, repeat: 1 });
    this.time.addEvent({
      delay: 140,
      repeat: 24,
      callback: () => {
        const h = this.add
          .image(Phaser.Math.Between(MUG_X + 8, MUG_X + MUG_W - 8), Phaser.Math.Between(60, 90), 'corazon')
          .setDepth(5);
        this.tweens.add({
          targets: h,
          y: h.y - Phaser.Math.Between(40, 70),
          alpha: 0,
          duration: 1400,
          onComplete: () => h.destroy(),
        });
      },
    });
  }

  finish() {
    this.mode = 'done';
    this.cameras.main.fade(400, 0, 0, 0, true); // true: aunque siga el fundido de entrada
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      this.scene.resume('World');
      this.scene.stop();
      done?.();
    });
  }
}
