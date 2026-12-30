// Escena de viaje en van (centro de Querétaro → Sierra). La llegada de la van se ve en el mapa
// del jardín; esta escena empieza cuando deciden subirse:
// 1. Los dos se suben a la van, que espera en la calle.
// 2. La van arranca tranquila; la ciudad se queda atrás y aparece el bosque.
// 3. Al final, vista desde arriba: la carretera de la sierra, llena de curvas y con sacudiditas, hasta el letrero.
// De regreso ("regreso": true) se sube en el bosque y el camino termina en la ciudad, sin curvas.
// Los textos vienen de src/data/transportes.json.
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { playMusic, playSfx, stopMusic } from '../music/index.js';
import { CURVAS } from '../art/viaje.js';
import { PLACES } from '../places/index.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';

const W = 160;
const VAN_X = 40;
const VAN_Y = 68; // la van mide 28 de alto: las llantas pisan la carretera (y 76–98)
const SIDEWALK_Y = 70;
const MIN_TRIP_MS = 5000;
const CURVAS_Y = 200; // la carretera de curvas está dibujada debajo del paisaje, fuera de la vista
const CURVAS_MS = 11000;

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class ViajeScene extends Phaser.Scene {
  constructor() {
    super('Viaje');
  }

  init(data) {
    this.t = data.t;
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    playMusic('viaje');
    this.speed = 0; // píxeles por cuadro (a 60 fps) que avanza el camino
    this.wheelAcc = 0;
    this.wheelFrame = 0;
    this.done = false;
    this.curve = null;
    this.back = Boolean(this.t.regreso);
    this.cameras.main.setBounds(0, 0, W, 144);

    // ---- paisaje de lado ----
    this.add.rectangle(0, 0, W, 144, hex(C.sky)).setOrigin(0);
    this.add.rectangle(0, 0, W, 10, hex(C.waterLight)).setOrigin(0);
    this.layers = [];
    const strip = (y, h, key, factor, alpha = 1) => {
      const s = this.add.tileSprite(0, y, W, h, key).setOrigin(0).setAlpha(alpha);
      this.layers.push([s, factor]);
      return s;
    };
    strip(22, 34, 'fondo-montes', 0.12);
    this.city = strip(20, 50, 'fondo-ciudad', 0.45);
    this.forest = strip(20, 50, 'fondo-bosque', 0.45, 0);
    this.sidewalk = strip(SIDEWALK_Y, 6, 'banqueta', 1);
    this.shoulder = strip(SIDEWALK_Y, 6, 'orilla', 1, 0);
    strip(76, 22, 'carretera', 1);
    strip(98, 46, 'pasto-frente', 1.7).setDepth(5);

    this.wheels = [this.add.image(9, 17, 'llanta-0').setOrigin(0), this.add.image(41, 17, 'llanta-0').setOrigin(0)];
    this.van = this.add
      .container(VAN_X, VAN_Y, [this.add.image(0, 0, 'van-lado').setOrigin(0), ...this.wheels])
      .setDepth(3);

    if (this.back) [this.city, this.sidewalk, this.forest, this.shoulder].forEach((s, i) => s.setAlpha(i < 2 ? 0 : 1));

    this.walkers = [
      this.add.sprite(100, SIDEWALK_Y - 14, 'ella', 'side0').setOrigin(0).setFlipX(true).setDepth(2),
      this.add.sprite(116, SIDEWALK_Y - 14, 'el', 'side0').setOrigin(0).setFlipX(true).setDepth(2),
    ];

    // ---- carretera de curvas (vista desde arriba) ----
    this.add.image(0, CURVAS_Y, 'curvas').setOrigin(0);
    const end = CURVAS.at(1);
    this.makeSign('SIERRA').setPosition(end.x + 30, CURVAS_Y + end.y - 4);
    this.topVan = this.add.image(0, 0, 'van-arriba').setDepth(4).setVisible(false);

    this.dialog = new Dialog(this);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.time.delayedCall(700, () => this.board());
  }

  // ---------- 1. Se suben ----------

  board() {
    const door = VAN_X + 30;
    this.walkers.forEach((c, i) => {
      const steps = Math.ceil((c.x - door) / 4);
      let n = 0;
      this.time.delayedCall(i * 300, () =>
        this.time.addEvent({
          delay: 70,
          repeat: steps - 1,
          callback: () => {
            n++;
            c.x -= 4;
            c.setFrame(`side${n % 2 ? 1 : 2}`);
            if (n < steps) return;
            c.setVisible(false);
            if (i === this.walkers.length - 1) this.time.delayedCall(500, () => this.depart());
          },
        }),
      );
    });
  }

  // ---------- 2. El camino ----------

  depart() {
    this.departedAt = this.time.now;
    // en carretera la van va tranquila: sin sacudidas (el viaje se agita hasta las curvas)
    this.tweens.add({ targets: this, speed: 3, duration: 1400, ease: 'Sine.easeIn' });
    const fade = { duration: 2600, delay: 1800 };
    const [leaving, coming] = this.back
      ? [[this.forest, this.shoulder], [this.city, this.sidewalk]]
      : [[this.city, this.sidewalk], [this.forest, this.shoulder]];
    this.tweens.add({ targets: leaving, alpha: 0, ...fade });
    this.tweens.add({ targets: coming, alpha: 1, ...fade });

    const next = () => (this.back ? this.arrive() : this.toCurves());
    const thenCurves = () => this.time.delayedCall(Math.max(400, MIN_TRIP_MS - (this.time.now - this.departedAt)), next);
    if (this.t.camino?.length) this.time.delayedCall(2000, () => this.say(this.t.camino, thenCurves));
    else thenCurves();
  }

  // ---------- 3. Las curvas ----------

  toCurves() {
    const cam = this.cameras.main;
    cam.fade(350, 0, 0, 0, true);
    cam.once('camerafadeoutcomplete', () => {
      cam.setBounds(0, CURVAS_Y, W, CURVAS.h);
      this.curve = { u: 0 };
      this.placeTopVan();
      this.topVan.setVisible(true);
      cam.startFollow(this.topVan, true, 1, 0.15);
      cam.fadeIn(350, 0, 0, 0);
      this.startJolts();
      this.curveTween = this.tweens.add({
        targets: this.curve,
        u: 1,
        duration: CURVAS_MS,
        ease: 'Sine.easeInOut',
        onComplete: () => this.arrive(),
      });
      if (this.t.curvas?.length) this.time.delayedCall(CURVAS_MS * 0.45, () => this.say(this.t.curvas));
      if (this.t.descompuso?.length) this.time.delayedCall(CURVAS_MS * 0.62, () => this.breakdown());
    });
  }

  // A media sierra la van se descompone: se detiene echando humo, la arreglan y sigue.
  breakdown() {
    if (this.dialog.active) {
      this.afterDialog = () => this.breakdown(); // primero que termine el diálogo de las curvas
      return;
    }
    this.curveTween.pause();
    playSfx('golpe');
    stopMusic(300); // hasta la música se detiene
    this.jolt?.remove();
    this.sway = 0;
    this.cameras.main.shake(160, 0.008); // el jalón al descomponerse
    const smoke = this.time.addEvent({
      delay: 160,
      loop: true,
      callback: () => {
        const puff = this.add.rectangle(this.topVan.x + Phaser.Math.Between(-3, 3), this.topVan.y - 6, 3, 3, hex(C.stone)).setDepth(9);
        this.tweens.add({ targets: puff, y: puff.y - 14, x: puff.x + Phaser.Math.Between(-5, 5), alpha: 0, scale: 2, duration: 900, onComplete: () => puff.destroy() });
      },
    });
    this.time.delayedCall(700, () =>
      this.say(this.t.descompuso, () =>
        // una pequeña pausa mientras la arreglan
        this.time.delayedCall(1400, () => {
          smoke.remove();
          playSfx('bocina');
          playMusic('viaje');
          this.say(this.t.reparada ?? ['¡Listo! A seguir.'], () => {
            this.curveTween.resume();
            this.startJolts();
          });
        }),
      ),
    );
  }

  // Viaje agitado, pero sin exagerar: de vez en cuando un tironcito de cámara (1 px)
  // y la van se ladea apenas al tomar las curvas.
  startJolts() {
    this.sway = 0;
    const next = () =>
      (this.jolt = this.time.delayedCall(Phaser.Math.Between(350, 900), () => {
        if (Math.random() < 0.6) this.cameras.main.shake(Phaser.Math.Between(70, 130), 0.007);
        this.tweens.add({ targets: this, sway: Phaser.Math.Between(-3, 3), duration: 160, ease: 'Sine.easeInOut' });
        next();
      }));
    next();
  }

  // La van sigue el camino y gira hacia donde va.
  placeTopVan() {
    const u = this.curve.u;
    const p = CURVAS.at(u);
    const q = CURVAS.at(Math.min(1, u + 0.004));
    const r = u > 0.996 ? CURVAS.at(u - 0.004) : p;
    const [ax, ay, bx, by] = u > 0.996 ? [r.x, r.y, p.x, p.y] : [p.x, p.y, q.x, q.y];
    this.topVan.setPosition(p.x, CURVAS_Y + p.y);
    this.topVan.setAngle(Phaser.Math.RadToDeg(Math.atan2(by - ay, bx - ax)) + 90 + (this.sway ?? 0));
  }

  arrive() {
    this.jolt?.remove();
    this.sway = 0;
    this.cameras.main.shakeEffect.reset();
    if (!this.curve) this.tweens.add({ targets: this, speed: 0, duration: 1200, ease: 'Sine.easeOut' }); // de regreso: frena en la ciudad
    const dest = this.t.destino ?? {};
    this.showBanner(dest.nombre);
    const ready = Boolean(PLACES[dest.a]);
    const lines = (ready ? this.t.fin : this.t.finPendiente) ?? this.t.fin ?? ['Llegamos.'];
    const go = () => this.time.delayedCall(500, () => this.say(lines, () => this.finish()));
    // si el diálogo de las curvas sigue abierto, esperar a que se cierre
    if (this.dialog.active) this.afterDialog = go;
    else go();
  }

  // Letrero de madera sobre dos postes; (x, y) es donde los postes tocan el piso.
  makeSign(label) {
    const text = this.add.text(0, 0, label, { fontFamily: FONT, fontSize: '8px', color: C.white });
    const w = text.width + 8;
    const g = this.add.graphics();
    g.fillStyle(hex(C.woodDark)).fillRect(-w / 2 + 4, -14, 2, 14).fillRect(w / 2 - 6, -14, 2, 14);
    g.fillStyle(hex(C.outline)).fillRect(-w / 2 - 1, -27, w + 2, 15);
    g.fillStyle(hex(C.woodDark)).fillRect(-w / 2, -26, w, 13);
    g.fillStyle(hex(C.wood)).fillRect(-w / 2 + 1, -25, w - 2, 11);
    text.setPosition(-w / 2 + 4, -23);
    return this.add.container(0, 0, [g, text]).setDepth(2);
  }

  showBanner(name) {
    if (!name) return;
    const text = this.add.text(8, 7, name, { fontFamily: FONT, fontSize: '8px', color: C.outline, lineSpacing: 3, wordWrap: { width: W - 18 } });
    const box = this.add.graphics();
    box.fillStyle(hex(C.outline)).fillRect(3, 2, text.width + 10, text.height + 10);
    box.fillStyle(hex(C.white)).fillRect(4, 3, text.width + 8, text.height + 8);
    this.add.container(0, 0, [box, text]).setScrollFactor(0).setDepth(9000);
  }

  finish() {
    this.done = true;
    this.cameras.main.fade(500, 0, 0, 0, true);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const done = this.onDone;
      clearPresses();
      this.scene.resume('World');
      this.scene.stop();
      done?.();
    });
  }

  // ---------- Bucle ----------

  say(lines, onClose) {
    this.dialog.open(lines, () => {
      onClose?.();
      const next = this.afterDialog;
      this.afterDialog = null;
      next?.();
    });
  }

  update(_time, delta) {
    const k = delta / (1000 / 60);
    for (const [layer, factor] of this.layers) layer.tilePositionX += this.speed * factor * k;
    if (this.curve && this.topVan.visible) this.placeTopVan();

    if (this.speed > 0.05) {
      this.wheelAcc += delta;
      if (this.wheelAcc > 90) {
        this.wheelAcc = 0;
        this.wheelFrame ^= 1;
        this.wheels.forEach((w) => w.setTexture(`llanta-${this.wheelFrame}`));
      }
    }

    if (this.done) return;
    if (this.dialog.active) {
      if (consume('a') || consume('b')) this.dialog.advance();
    } else {
      consume('a');
      consume('b');
    }
  }
}
