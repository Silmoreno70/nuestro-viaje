import Phaser from 'phaser';
import { generateTextures } from '../art/textures.js';
import { makeWheelTextures } from '../art/rueda.js';
import { makeTripTextures } from '../art/viaje.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    generateTextures(this);
    makeWheelTextures(this);
    makeTripTextures(this);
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
