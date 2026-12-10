// El viaje a Oaxaca, en tres partes (los textos vienen de src/data/transportes.json):
// 1. Autobús de Querétaro al aeropuerto de la Ciudad de México.
// 2. El avión, su primer vuelo: despegue, nubes y aterrizaje junto al mar, con turbulencias
//    ligeras (tironcitos de pantalla y el avión que se mece un poco).
// 3. Llegando a Puerto Escondido: el mar con delfines saltando.
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { BUS_WHEELS } from '../art/oaxaca.js';
import { PLACES } from '../places/index.js';
import Dialog, { FONT } from '../systems/Dialog.js';
import { consume, clearPresses } from '../systems/controls.js';

const W = 160;
const H = 144;
const BUS_X = 24;
const BUS_Y = 66; // las llantas pisan la carretera (y 76–98)
const SIDEWALK_Y = 70;
const MIN_BUS_MS = 6000;
const PLANE_X = 58;
const RUNWAY_Y = 92;

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class OaxacaScene extends Phaser.Scene {
  constructor() {
    super('Oaxaca');
  }

  init(data) {
    this.t = data.t;
    this.onDone = data.onDone;
  }

  create() {
    clearPresses();
    this.done = false;
    this.speed = 0; // píxeles por cuadro (a 60 fps) que avanza el paisaje
    this.layers = [];
    this.leg = [];
    this.afterDialog = null;
    this.wheelAcc = 0;
    this.wheelFrame = 0;
    this.wheels = [];
    this.dialog = new Dialog(this);
    this.busLeg();
  }

  // ---------- Utilidades ----------

  keep(obj) {
    this.leg.push(obj);
    return obj;
  }

  strip(y, h, key, factor, alpha = 1) {
    const s = this.keep(this.add.tileSprite(0, y, W, h, key).setOrigin(0).setAlpha(alpha));
    this.layers.push([s, factor]);
    return s;
  }

  sky(bands) {
    bands.forEach(([c, y, h]) => this.keep(this.add.rectangle(0, y, W, h, hex(c)).setOrigin(0)));
  }

  // Cambia de parte del viaje con un fundido a negro.
  nextLeg(build) {
    const cam = this.cameras.main;
    cam.fade(400, 0, 0, 0, true);
    cam.once('camerafadeoutcomplete', () => {
      // las pausas y movimientos de la parte anterior ya no sirven (el diálogo sí sigue)
      this.time.removeAllEvents();
      this.tweens.getTweens().filter((tw) => !tw.targets.includes(this.dialog.arrow)).forEach((tw) => tw.remove());
      cam.shakeEffect.reset();
      this.leg.forEach((o) => o.destroy());
      this.leg = [];
      this.layers = [];
      this.wheels = [];
      this.speed = 0;
      build.call(this);
    });
  }

  // Tironcitos ligeros: la pantalla se mueve 1 px de vez en cuando y el avión se mece.
  turbulence(ms) {
    const end = this.time.now + ms;
    const jolt = () => {
      if (this.time.now > end || !this.plane) return;
      this.cameras.main.shake(Phaser.Math.Between(70, 130), 0.006);
      this.tweens.add({ targets: this.plane, y: this.plane.y + Phaser.Math.Between(-2, 2), duration: 90, yoyo: true });
      this.tweens.add({ targets: this.plane, angle: this.plane.angle + Phaser.Math.Between(-2, 2), duration: 120, yoyo: true });
      this.time.delayedCall(Phaser.Math.Between(180, 420), jolt);
    };
    jolt();
  }

  // ---------- 1. El autobús ----------

  busLeg() {
    this.sky([[C.sky, 0, 70], [C.waterLight, 0, 10]]);
    this.strip(22, 34, 'fondo-montes', 0.12);
    this.city = this.strip(20, 50, 'fondo-ciudad', 0.45);
    this.cdmx = this.strip(20, 50, 'fondo-cdmx', 0.45, 0);
    this.strip(SIDEWALK_Y, 6, 'banqueta', 1);
    this.strip(76, 22, 'carretera', 1);
    this.strip(98, 46, 'pasto-frente', 1.7).setDepth(5);

    this.wheels = BUS_WHEELS.map((cx) => this.add.image(cx - 6, 19, 'llanta-0').setOrigin(0));
    this.bus = this.keep(this.add.container(BUS_X, BUS_Y, [this.add.image(0, 0, 'autobus-lado').setOrigin(0), ...this.wheels]).setDepth(3));

    const door = BUS_X + 64;
    const walkers = [
      this.keep(this.add.sprite(door + 30, SIDEWALK_Y - 14, 'ella', 'side0').setOrigin(0).setFlipX(true).setDepth(2)),
      this.keep(this.add.sprite(door + 46, SIDEWALK_Y - 14, 'el', 'side0').setOrigin(0).setFlipX(true).setDepth(2)),
    ];
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.time.delayedCall(700, () =>
      walkers.forEach((c, i) => {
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
              if (i === walkers.length - 1) this.time.delayedCall(500, () => this.busGo());
            },
          }),
        );
      }),
    );
  }

  busGo() {
    const start = this.time.now;
    this.tweens.add({ targets: this, speed: 3, duration: 1400, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: this.city, alpha: 0, duration: 2000, delay: 1500 });
    this.tweens.add({ targets: this.cdmx, alpha: 1, duration: 2000, delay: 4200 });
    const arrive = () => this.time.delayedCall(Math.max(300, MIN_BUS_MS - (this.time.now - start)), () => this.busArrive());
    if (this.t.autobus?.length) this.time.delayedCall(1500, () => this.say(this.t.autobus, arrive));
    else arrive();
  }

  // Llega el aeropuerto desde la derecha y el autobús se detiene enfrente.
  busArrive() {
    const terminal = this.keep(this.add.image(W + 10, 72, 'aeropuerto').setOrigin(0, 1).setDepth(1));
    this.tweens.add({ targets: terminal, x: 8, duration: 2800, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this, speed: 0, duration: 2800, ease: 'Sine.easeOut' });
    this.time.delayedCall(3400, () => this.nextLeg(this.planeLeg));
  }

  // ---------- 2. El avión ----------

  planeLeg() {
    this.sky([['#7fb3e3', 0, 30], ['#99c6ec', 30, 30], ['#b7d8f2', 60, 30], ['#d6eaf7', 90, 54]]);
    this.far = this.strip(8, 70, 'nubecitas', 0.15);
    this.ground = [
      this.strip(46, 50, 'fondo-cdmx', 0.2),
      this.strip(RUNWAY_Y, 24, 'pista', 1),
      this.strip(RUNWAY_Y + 24, 28, 'pasto-frente', 1.4),
    ];
    this.belowClouds = this.strip(150, 70, 'mar-nubes', 0.5);
    this.plane = this.keep(this.add.image(PLANE_X, RUNWAY_Y - 9, 'avion').setDepth(4));
    this.near = this.strip(10, 70, 'nubecitas', 1.6, 0).setDepth(6);

    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.time.delayedCall(600, () => this.say(this.t.avion ?? ['¡Nuestro primer vuelo!'], () => this.takeOff()));
  }

  takeOff() {
    this.tweens.add({ targets: this, speed: 6, duration: 2600, ease: 'Sine.easeIn' });
    this.time.delayedCall(2600, () => {
      this.turbulence(2600);
      this.tweens.add({ targets: this.plane, angle: -10, duration: 500 });
      this.tweens.add({ targets: this.plane, y: 58, duration: 3400, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: this.ground, y: '+=110', duration: 3400, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: this.belowClouds, y: 96, duration: 3400, delay: 1200, ease: 'Sine.easeOut' });
      this.time.delayedCall(1200, () => this.plane?.setTexture('avion-vuelo')); // guarda las llantas
      this.time.delayedCall(3400, () => this.cruise());
    });
  }

  cruise() {
    this.tweens.add({ targets: this.plane, angle: 0, duration: 800 });
    this.tweens.add({ targets: this.near, alpha: 0.9, duration: 1200 });
    this.time.delayedCall(1800, () => {
      this.turbulence(2400);
      const lines = this.t.turbulencia ?? ['¡Turbulencia!'];
      this.time.delayedCall(500, () => this.say(lines, () => this.time.delayedCall(1200, () => this.descend())));
    });
  }

  descend() {
    this.tweens.add({ targets: this.near, alpha: 0, duration: 1000 });
    this.tweens.add({ targets: this.belowClouds, y: 150, duration: 2000, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: this.plane, angle: 6, duration: 700 });
    this.time.delayedCall(2400, () => this.plane?.setTexture('avion')); // saca las llantas para aterrizar

    // la costa sube desde abajo: el mar, la playa y la pista junto al mar
    const coast = [this.strip(150, 44, 'fondo-playa', 0.3), this.strip(194, 24, 'pista', 1), this.strip(218, 28, 'pasto-frente', 1.4)];
    const targets = [48, RUNWAY_Y, RUNWAY_Y + 24];
    coast.forEach((s, i) => this.tweens.add({ targets: s, y: targets[i], duration: 4200, delay: 800, ease: 'Sine.easeOut' }));
    if (this.t.aterrizaje?.length) this.time.delayedCall(1200, () => this.say(this.t.aterrizaje));
    this.tweens.add({ targets: this.plane, y: RUNWAY_Y - 9, duration: 4600, delay: 600, ease: 'Sine.easeInOut' });
    this.time.delayedCall(3600, () => this.turbulence(1500));
    this.time.delayedCall(5200, () => {
      this.tweens.add({ targets: this.plane, angle: 0, duration: 300 });
      this.cameras.main.shake(140, 0.006); // tocan pista
      this.tweens.add({ targets: this, speed: 0, duration: 2600, ease: 'Sine.easeOut' });
      this.time.delayedCall(3000, () => this.whenDialogClosed(() => this.nextLeg(this.dolphinLeg)));
    });
  }

  // ---------- 3. Los delfines ----------

  dolphinLeg() {
    this.plane = null;
    const SEA = 50;
    const SHORE = 112;
    this.sky([[C.sky, 0, SEA], [C.waterLight, SEA - 6, 6]]);
    this.keep(this.add.image(126, 22, 'sol'));
    this.keep(this.add.rectangle(0, SEA, W, SHORE - SEA, hex(C.mar)).setOrigin(0));
    this.keep(this.add.rectangle(0, SEA, W, 8, hex(C.marDark)).setOrigin(0));
    this.sea = [62, 76, 90, 102].map((y, i) => this.strip(y, 8, 'olas', 0, 0.5 + i * 0.12));
    this.keep(this.add.rectangle(0, SHORE, W, H - SHORE, hex(C.arena)).setOrigin(0).setDepth(3));
    this.foam = this.strip(SHORE - 4, 8, 'olas', 0).setDepth(3);
    this.keep(this.add.image(-4, H, 'palmera').setOrigin(0, 1).setDepth(4));
    this.keep(this.add.image(W + 4, H, 'palmera').setOrigin(1, 1).setFlipX(true).setDepth(4));
    this.drift = true;

    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.showBanner(this.t.destino?.nombre);
    const jumps = [[22, 96], [70, 84], [104, 98], [40, 78], [92, 88]];
    let i = 0;
    const jump = () => {
      const [x, y] = jumps[i++ % jumps.length];
      this.dolphinJump(x, y);
      this.time.delayedCall(Phaser.Math.Between(900, 1500), jump);
    };
    this.time.delayedCall(700, jump);
    this.time.delayedCall(600, () => this.time.delayedCall(Phaser.Math.Between(150, 300), () => this.dolphinJump(56, 92)));

    const dest = this.t.destino ?? {};
    const lines = (PLACES[dest.a] ? this.t.fin : this.t.finPendiente) ?? this.t.fin ?? ['Llegamos.'];
    // primero se ven los delfines un rato; luego los textos
    this.time.delayedCall(3800, () =>
      this.say(this.t.delfines ?? ['¡Mira, delfines!'], () => this.time.delayedCall(1200, () => this.say(lines, () => this.finish()))),
    );
  }

  // Un delfín sale del agua en arco y vuelve a entrar, con salpicaduras.
  dolphinJump(x, y) {
    const d = this.keep(this.add.image(x, y, 'delfin').setDepth(2));
    const arc = { t: 0 };
    this.splash(x, y);
    this.tweens.add({
      targets: arc,
      t: 1,
      duration: 1100,
      onUpdate: () => {
        d.setPosition(x + 40 * arc.t, y - 30 * Math.sin(Math.PI * arc.t));
        d.setAngle(-45 + 90 * arc.t);
      },
      onComplete: () => {
        this.splash(x + 40, y);
        d.destroy();
      },
    });
  }

  splash(x, y) {
    for (let k = 0; k < 5; k++) {
      const drop = this.keep(this.add.rectangle(x, y, 2, 2, hex(C.white)).setDepth(2));
      this.tweens.add({
        targets: drop,
        x: x + Phaser.Math.Between(-8, 8),
        y: y - Phaser.Math.Between(4, 10),
        alpha: 0,
        duration: 450,
        ease: 'Sine.easeOut',
        onComplete: () => drop.destroy(),
      });
    }
  }

  showBanner(name) {
    if (!name) return;
    const text = this.add.text(8, 7, name, { fontFamily: FONT, fontSize: '8px', color: C.outline, lineSpacing: 3, wordWrap: { width: W - 18 } });
    const box = this.add.graphics();
    box.fillStyle(hex(C.outline)).fillRect(3, 2, text.width + 10, text.height + 10);
    box.fillStyle(hex(C.white)).fillRect(4, 3, text.width + 8, text.height + 8);
    const banner = this.keep(this.add.container(0, 0, [box, text]).setDepth(9000));
    this.tweens.add({ targets: banner, alpha: 0, delay: 3000, duration: 500 });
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

  whenDialogClosed(fn) {
    if (this.dialog.active) this.afterDialog = fn;
    else fn();
  }

  say(lines, onClose) {
    this.dialog.open(lines, () => {
      onClose?.();
      const next = this.afterDialog;
      this.afterDialog = null;
      next?.();
    });
  }

  update(time, delta) {
    const k = delta / (1000 / 60);
    for (const [layer, factor] of this.layers) layer.tilePositionX += this.speed * factor * k;
    if (this.drift) {
      this.sea?.forEach((s, i) => (s.tilePositionX = Math.sin(time / 900 + i) * 6 + i * 23));
      if (this.foam) this.foam.tilePositionX = Math.sin(time / 700) * 4;
    }

    if (this.speed > 0.05 && this.wheels.length) {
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
