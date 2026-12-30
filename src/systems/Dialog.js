// Cuadro de diálogo al estilo de los RPG portátiles: 3 renglones, texto letra por letra.
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playSfx } from '../music/index.js';

export const FONT = '"Press Start 2P"';
const MAX_CHARS = 17;
const LINES = 3;
const BOX_H = 46;
const CHAR_MS = 28;

/** Parpadeo de golpe (sin desvanecer): `visible` ms encendido, `apagado` ms escondido. */
export function parpadear(scene, target, visible = 700, apagado = 400) {
  scene.tweens.add({ targets: target, alpha: 0, duration: 1, delay: visible, hold: apagado, yoyo: true, repeatDelay: visible, repeat: -1 });
}

function wrap(text) {
  const lines = [];
  let cur = '';
  for (let word of String(text).split(/\s+/).filter(Boolean)) {
    while (word.length > MAX_CHARS) {
      if (cur) lines.push(cur);
      cur = '';
      lines.push(word.slice(0, MAX_CHARS));
      word = word.slice(MAX_CHARS);
    }
    if (!cur) cur = word;
    else if (cur.length + 1 + word.length <= MAX_CHARS) cur += ` ${word}`;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/** Cada elemento del arreglo empieza un cuadro nuevo; si no cabe, se parte en varios. */
export function paginate(entries) {
  const pages = [];
  for (const entry of entries) {
    const lines = wrap(entry);
    for (let i = 0; i < lines.length; i += LINES) pages.push(lines.slice(i, i + LINES).join('\n'));
  }
  return pages;
}

export default class Dialog {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    const { width: W, height: H } = scene.scale;
    const top = H - BOX_H;

    this.box = scene.add.graphics().setScrollFactor(0).setDepth(10000);
    this.box.fillStyle(Phaser.Display.Color.HexStringToColor(C.outline).color).fillRect(0, top, W, BOX_H);
    this.box.fillStyle(Phaser.Display.Color.HexStringToColor(C.white).color).fillRect(2, top + 2, W - 4, BOX_H - 4);
    this.box.fillStyle(Phaser.Display.Color.HexStringToColor(C.gold).color).fillRect(3, top + 3, W - 6, BOX_H - 6);
    this.box.fillStyle(Phaser.Display.Color.HexStringToColor(C.white).color).fillRect(4, top + 4, W - 8, BOX_H - 8);

    this.text = scene.add
      .text(8, top + 7, '', { fontFamily: FONT, fontSize: '8px', color: C.outline, lineSpacing: 4 })
      .setScrollFactor(0)
      .setDepth(10001);

    this.arrow = scene.add.graphics().setScrollFactor(0).setDepth(10001);
    this.arrow
      .fillStyle(Phaser.Display.Color.HexStringToColor(C.outline).color)
      .fillTriangle(W - 13, H - 9, W - 7, H - 9, W - 10, H - 6);
    parpadear(scene, this.arrow);

    this.setVisible(false);
  }

  setVisible(v) {
    this.box.setVisible(v);
    this.text.setVisible(v);
    this.arrow.setVisible(v);
  }

  /**
   * Abre el diálogo. Con options.choices (p. ej. ['Sí', 'No']) el último cuadro muestra las opciones
   * y onClose recibe el número de la opción elegida.
   */
  open(entries, onClose, options = {}) {
    this.pages = paginate(Array.isArray(entries) ? entries : [entries]);
    this.page = 0;
    this.onClose = onClose;
    this.choices = options.choices ?? null;
    this.choice = 0;
    this.hideChoices();
    this.active = true;
    this.setVisible(true);
    this.showPage();
  }

  showPage() {
    const full = this.pages[this.page];
    this.shown = 0;
    this.typing = true;
    this.arrow.setVisible(false);
    this.text.setText('');
    this.timer?.remove();
    this.timer = this.scene.time.addEvent({
      delay: CHAR_MS,
      loop: true,
      callback: () => {
        this.shown++;
        this.text.setText(full.slice(0, this.shown));
        if (this.shown % 3 === 1 && full[this.shown - 1]?.trim()) playSfx('letra');
        if (this.shown >= full.length) this.finishTyping();
      },
    });
  }

  finishTyping() {
    this.timer?.remove();
    this.typing = false;
    this.text.setText(this.pages[this.page]);
    this.arrow.setVisible(true);
    if (this.choices && this.page === this.pages.length - 1) this.showChoices();
  }

  // ---------- Opciones ----------

  showChoices() {
    const scene = this.scene;
    const { width: W, height: H } = scene.scale;
    const color = (c) => Phaser.Display.Color.HexStringToColor(c).color;
    const w = 44;
    const h = this.choices.length * 12 + 10;
    const x = W - w - 2;
    const y = H - BOX_H - h - 1;
    const box = scene.add.graphics();
    box.fillStyle(color(C.outline)).fillRect(x, y, w, h);
    box.fillStyle(color(C.white)).fillRect(x + 2, y + 2, w - 4, h - 4);
    box.fillStyle(color(C.gold)).fillRect(x + 3, y + 3, w - 6, h - 6);
    box.fillStyle(color(C.white)).fillRect(x + 4, y + 4, w - 8, h - 8);
    const texts = this.choices.map((label, i) =>
      scene.add.text(x + 15, y + 6 + i * 12, label, { fontFamily: FONT, fontSize: '8px', color: C.outline }),
    );
    this.choiceArrow = scene.add.graphics().fillStyle(color(C.outline)).fillTriangle(0, 0, 0, 6, 3, 3);
    this.choiceOrigin = { x: x + 8, y: y + 7 };
    this.choiceBox = scene.add.container(0, 0, [box, ...texts, this.choiceArrow]).setScrollFactor(0).setDepth(10002);
    this.arrow.setVisible(false);
    this.placeChoiceArrow();
  }

  hideChoices() {
    this.choiceBox?.destroy();
    this.choiceBox = null;
  }

  placeChoiceArrow() {
    this.choiceArrow.setPosition(this.choiceOrigin.x, this.choiceOrigin.y + this.choice * 12);
  }

  /** Flecha arriba/abajo: cambia de opción (si hay opciones a la vista). */
  moveChoice(step = 1) {
    if (!this.choiceBox) return;
    const n = this.choices.length;
    this.choice = (this.choice + step + n) % n;
    playSfx('mover');
    this.placeChoiceArrow();
  }

  /** Botón B: con opciones a la vista elige la última (normalmente "No"); si no, avanza. */
  cancel() {
    if (this.choiceBox) this.choice = this.choices.length - 1;
    this.advance();
  }

  /** Botón A/B: termina de escribir, pasa de cuadro o cierra. */
  advance() {
    if (this.typing) return this.finishTyping();
    playSfx('aceptar');
    if (this.page < this.pages.length - 1) {
      this.page++;
      return this.showPage();
    }
    const picked = this.choices ? this.choice : undefined;
    this.hideChoices();
    this.choices = null;
    this.active = false;
    this.setVisible(false);
    const cb = this.onClose;
    this.onClose = null;
    cb?.(picked);
  }
}
