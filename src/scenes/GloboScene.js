// El viaje en globo, de Querétaro a la Isla del Coral (los textos vienen de "globo-nayarit"
// en src/data/transportes.json). Reutiliza la escena del viaje a Oaxaca (autobús, fundidos, diálogos):
// 1. Autobús de Querétaro al acueducto.
// 2. El globo amarrado junto al acueducto: sube y baja en su lugar... hasta que se suelta la cuerda.
// 3. El minijuego (GloboJuegoScene): volar hasta Nayarit esquivando aves.
// 4. Llegando a Nayarit: el globo baja en la playa.
// 5. La lancha a la Isla del Coral, con ballenas.
// 6. Llegando a la isla: el snorkel (SnorkelScene), donde están escondidos los asientos de la rueda.
import Phaser from 'phaser';
import { C } from '../art/palette.js';
import { clearPresses } from '../systems/controls.js';
import { playMusic } from '../music/index.js';
import { state } from '../systems/state.js';
import OaxacaScene from './OaxacaScene.js';

const W = 160;
const H = 144;
const MIN_BUS_MS = 6000;

const hex = (c) => Phaser.Display.Color.HexStringToColor(c).color;

export default class GloboScene extends OaxacaScene {
  constructor() {
    super('Globo');
  }

  create() {
    this.rope = null;
    this.balloon = null;
    this.burning = false;
    super.create(); // empieza con el autobús (busLeg)
  }

  // ---------- 1. El autobús (sin la Ciudad de México) ----------

  busGo() {
    const start = this.time.now;
    this.tweens.add({ targets: this, speed: 3, duration: 1400, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: this.city, alpha: 0, duration: 2000, delay: 1500 });
    const arrive = () => this.time.delayedCall(Math.max(300, MIN_BUS_MS - (this.time.now - start)), () => this.busArrive());
    if (this.t.autobus?.length) this.time.delayedCall(1500, () => this.say(this.t.autobus, arrive));
    else arrive();
  }

  // Llega el acueducto desde la derecha y el autobús se detiene.
  busArrive() {
    const arches = this.keep(this.add.image(W + 10, 72, 'acueducto').setOrigin(0, 1).setDepth(1));
    this.tweens.add({ targets: arches, x: 0, duration: 2800, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this, speed: 0, duration: 2800, ease: 'Sine.easeOut' });
    this.time.delayedCall(3400, () => this.nextLeg(this.tetheredLeg));
  }

  // ---------- 2. El globo amarrado ----------

  tetheredLeg() {
    playMusic('sierra');
    this.sky([['#7fb3e3', 0, 40], ['#99c6ec', 40, 40], ['#b7d8f2', 80, 64]]);
    this.keep(this.add.image(130, 24, 'sol'));
    this.strip(10, 70, 'nubecitas', 1);
    this.strip(40, 34, 'fondo-montes', 0);
    this.strip(52, 40, 'acueducto', 0);
    this.strip(92, 52, 'pasto-frente', 0);
    this.speed = 0.15; // solo las nubes se mueven

    this.stake = { x: 52, y: 108 };
    this.balloon = this.keep(this.add.image(80, 106, 'globo').setOrigin(0.5, 1).setDepth(4));
    this.fire = this.keep(this.add.image(80, 0, 'fuego').setDepth(5).setVisible(false));
    this.rope = this.keep(this.add.graphics().setDepth(3));
    this.keep(this.add.rectangle(this.stake.x, this.stake.y, 3, 4, hex(C.woodDark)).setDepth(3));

    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(700, () =>
      this.say(this.t.globo ?? ['¡Un globo aerostático junto al acueducto!'], () => {
        this.burn(true);
        this.tweens.add({ targets: this.balloon, y: 64, duration: 3200, ease: 'Sine.easeInOut' });
        this.time.delayedCall(3300, () => {
          this.burn(false);
          // sube y baja un poco, amarrado
          this.tweens.add({ targets: this.balloon, y: 70, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          this.time.delayedCall(1200, () => this.say(this.t.amarrado ?? ['El globo estaba amarrado...', '¡Soltamos la cuerda!'], () => this.letGo()));
        });
      }),
    );
  }

  burn(on) {
    this.burning = on;
  }

  // Se suelta la cuerda y el globo se va.
  letGo() {
    const end = { x: this.balloon.x, y: this.balloon.y };
    this.rope = null;
    const loose = this.keep(this.add.graphics().setDepth(3));
    const fall = { t: 0 };
    this.tweens.add({
      targets: fall,
      t: 1,
      duration: 700,
      ease: 'Sine.easeIn',
      onUpdate: () =>
        loose
          .clear()
          .lineStyle(1, hex(C.woodDark))
          .lineBetween(this.stake.x, this.stake.y, this.stake.x + (end.x - this.stake.x) * (1 - fall.t) * 0.6, end.y + (this.stake.y - end.y) * fall.t),
    });
    this.tweens.killTweensOf(this.balloon);
    this.burn(true);
    this.tweens.add({ targets: this.balloon, y: -10, x: 120, duration: 3000, ease: 'Sine.easeIn', delay: 300 });
    this.time.delayedCall(3200, () => this.playGame());
  }

  playGame() {
    this.burn(false);
    this.scene.launch('GloboJuego', {
      cfg: this.t.juego,
      parent: 'Globo',
      onDone: () => {
        clearPresses();
        this.time.delayedCall(200, () => this.nextLeg(this.nayaritLeg));
      },
    });
    this.scene.pause();
  }

  // ---------- 4. Nayarit ----------

  nayaritLeg() {
    playMusic('playa');
    const SEA = 42; // arriba del cuadro de diálogo
    const SHORE = 74;
    this.sky([[C.sky, 0, SEA], [C.waterLight, SEA - 6, 6]]);
    this.keep(this.add.image(128, 16, 'sol'));
    this.strip(6, 70, 'nubecitas', 1);
    this.speed = 0.2;
    this.keep(this.add.rectangle(0, SEA, W, SHORE - SEA, hex(C.mar)).setOrigin(0));
    this.keep(this.add.rectangle(0, SEA, W, 6, hex(C.marDark)).setOrigin(0));
    this.sea = [50, 59, 67].map((y, i) => this.strip(y, 8, 'olas', 0, 0.5 + i * 0.15));
    this.keep(this.add.rectangle(0, SHORE, W, H - SHORE, hex(C.arena)).setOrigin(0).setDepth(3));
    this.foam = this.strip(SHORE - 4, 8, 'olas', 0).setDepth(3);
    this.keep(this.add.image(-6, H, 'palmera').setOrigin(0, 1).setDepth(6));
    this.keep(this.add.image(W + 6, H, 'palmera').setOrigin(1, 1).setFlipX(true).setDepth(6));
    this.drift = true;

    this.balloon = this.keep(this.add.image(60, -20, 'globo').setOrigin(0.5, 1).setDepth(5));
    this.fire = this.keep(this.add.image(60, 0, 'fuego').setDepth(5).setVisible(false));
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.showBanner(this.t.destino?.nombre ?? 'Nayarit');
    this.tweens.add({ targets: this.balloon, y: 96, x: 74, duration: 4200, ease: 'Sine.easeOut' });
    this.time.delayedCall(4600, () => {
      this.cameras.main.shake(100, 0.004); // la canastilla toca la arena
      this.say(this.t.nayarit ?? ['¡Llegamos a Nayarit!'], () => this.nextLeg(this.boatLeg));
    });
  }

  // ---------- 5. La lancha y las ballenas ----------

  boatLeg() {
    // todo arriba del cuadro de diálogo (y 98)
    const SEA = 36;
    const FAR = 64; // línea del agua de las ballenas
    const NEAR = 92; // línea del agua de la lancha
    this.balloon = null;
    this.sky([[C.sky, 0, SEA], [C.waterLight, SEA - 5, 5]]);
    this.keep(this.add.image(30, 16, 'sol'));
    this.strip(0, 60, 'nubecitas', 0.2);
    this.keep(this.add.rectangle(0, SEA, W, H - SEA, hex(C.mar)).setOrigin(0));
    this.keep(this.add.rectangle(0, SEA, W, 5, hex(C.marDark)).setOrigin(0));
    this.strip(SEA + 8, 8, 'olas', 0.3, 0.4);
    // las ballenas salen por detrás de esta franja de agua
    this.whaleLayer = { y: FAR };
    this.keep(this.add.rectangle(0, FAR, W, H - FAR, hex(C.mar)).setOrigin(0).setDepth(2));
    this.strip(FAR - 3, 8, 'olas', 0.6, 0.7).setDepth(2);
    this.strip(FAR + 12, 8, 'olas', 0.8, 0.6).setDepth(2);
    this.boat = this.keep(this.add.image(54, NEAR, 'lancha').setOrigin(0.5, 1).setDepth(3));
    this.tweens.add({ targets: this.boat, y: NEAR + 2, angle: 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.strip(NEAR - 4, 8, 'olas', 1.6).setDepth(4);
    this.keep(this.add.rectangle(0, NEAR + 4, W, H, hex(C.marDark)).setOrigin(0).setDepth(4));
    this.speed = 1.4;

    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(800, () => this.say(this.t.lancha ?? ['En lancha, rumbo a la Isla del Coral...']));
    // primero el lomo, luego el chorro y la cola; luego otra vez más lejos
    this.time.delayedCall(2600, () => this.whaleBack(112, FAR));
    this.time.delayedCall(4200, () => this.spout(124, FAR - 10));
    this.time.delayedCall(6200, () => this.whaleTail(118, FAR));
    this.time.delayedCall(6800, () => this.whenDialogClosed(() => this.say(this.t.ballenas ?? ['¡Ballenas!'], () => this.time.delayedCall(2500, () => this.nextLeg(this.islandLeg)))));
    this.time.delayedCall(9000, () => this.whaleBack(70, FAR));
  }

  whaleBack(x, waterY) {
    const w = this.keep(this.add.image(x, waterY + 18, 'ballena').setOrigin(0.5, 1).setDepth(1));
    this.tweens.add({ targets: w, y: waterY + 2, x: x - 14, duration: 1400, yoyo: true, hold: 600, ease: 'Sine.easeInOut', onComplete: () => w.destroy() });
  }

  whaleTail(x, waterY) {
    const t = this.keep(this.add.image(x, waterY + 18, 'cola-ballena').setOrigin(0.5, 1).setDepth(1));
    this.tweens.add({ targets: t, y: waterY + 1, duration: 900, yoyo: true, hold: 900, ease: 'Sine.easeOut', onComplete: () => t.destroy() });
    this.time.delayedCall(2600, () => this.splash(x, waterY));
  }

  // El chorro de agua que echa la ballena al respirar.
  spout(x, y) {
    for (let k = 0; k < 10; k++) {
      const drop = this.keep(this.add.rectangle(x, y + 8, 2, 2, hex(C.white)).setDepth(1));
      this.tweens.add({
        targets: drop,
        x: x + Phaser.Math.Between(-6, 6),
        y: y - Phaser.Math.Between(8, 20),
        alpha: 0,
        duration: 900,
        delay: k * 50,
        ease: 'Sine.easeOut',
        onComplete: () => drop.destroy(),
      });
    }
  }

  // ---------- 6. La Isla del Coral a la vista ----------

  islandLeg() {
    playMusic('playa');
    const SEA = 48;
    this.sky([[C.sky, 0, SEA], [C.waterLight, SEA - 5, 5]]);
    this.keep(this.add.image(130, 16, 'sol'));
    this.strip(4, 60, 'nubecitas', 0.2);
    this.keep(this.add.rectangle(0, SEA, W, H - SEA, hex(C.mar)).setOrigin(0));
    const isle = this.keep(this.add.image(W + 50, SEA + 6, 'isla').setOrigin(0.5, 1));
    this.strip(SEA + 6, 8, 'olas', 0.4, 0.5);
    this.strip(SEA + 22, 8, 'olas', 0.8, 0.6);
    this.boat = this.keep(this.add.image(54, 92, 'lancha').setOrigin(0.5, 1).setDepth(3));
    this.tweens.add({ targets: this.boat, y: 94, angle: 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.strip(88, 8, 'olas', 1.6).setDepth(4);
    this.keep(this.add.rectangle(0, 96, W, H, hex(C.marDark)).setOrigin(0).setDepth(4));
    this.speed = 1.4;

    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.tweens.add({ targets: isle, x: 112, duration: 4000, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this, speed: 0.3, duration: 4000, ease: 'Sine.easeOut' });
    this.time.delayedCall(4400, () =>
      this.say(this.t.isla ?? ['¡La Isla del Coral!'], () => this.snorkelThen(() => this.say(this.t.fin ?? ['Qué viaje.'], () => this.finish()))),
    );
  }

  // El snorkel, mientras falte su pieza (los asientos).
  snorkelThen(next) {
    const cfg = this.t.snorkel;
    if (!cfg || (!this.repetir && cfg.pieza && state.piezas?.includes(cfg.pieza))) return next();
    this.scene.launch('Snorkel', {
      cfg,
      parent: 'Globo',
      onDone: () => {
        clearPresses();
        playMusic('playa');
        this.time.delayedCall(400, next);
      },
    });
    this.scene.pause();
  }

  update(time, delta) {
    super.update(time, delta);
    if (this.balloon?.active && this.fire?.active) {
      this.fire.setPosition(this.balloon.x, this.balloon.y - this.balloon.height * 0.3);
      this.fire.setVisible(Boolean(this.burning) && Math.floor(time / 80) % 3 !== 0);
    }
    if (this.rope?.active && this.balloon?.active)
      this.rope.clear().lineStyle(1, hex(C.woodDark)).lineBetween(this.stake.x, this.stake.y, this.balloon.x - 6, this.balloon.y - 2);
  }
}
