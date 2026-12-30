import Phaser from 'phaser';
import { generateTextures } from '../art/textures.js';
import { makeWheelTextures } from '../art/rueda.js';
import { makeTripTextures } from '../art/viaje.js';
import { makeSierraTextures } from '../art/sierra.js';
import { makeOaxacaTextures } from '../art/oaxaca.js';
import { makeScooterTextures } from '../art/motoneta.js';
import { makeSunsetTextures } from '../art/atardecer.js';
import { makeBalloonTextures } from '../art/globo.js';
import { makeSnorkelTextures } from '../art/snorkel.js';
import { makePueblaTextures } from '../art/puebla.js';
import { makeTicketTextures } from '../art/taquilla.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    generateTextures(this);
    makeWheelTextures(this);
    makeTripTextures(this);
    makeSierraTextures(this);
    makeOaxacaTextures(this);
    makeScooterTextures(this);
    makeSunsetTextures(this);
    makeBalloonTextures(this);
    makeSnorkelTextures(this);
    makePueblaTextures(this);
    makeTicketTextures(this);
    this.anims.create({
      key: 'brillo',
      frames: [
        { key: 'brillo', frame: '0' },
        { key: 'brillo', frame: '1' },
      ],
      frameRate: 3,
      repeat: -1,
    });
    this.scene.start('Title');
  }
}
