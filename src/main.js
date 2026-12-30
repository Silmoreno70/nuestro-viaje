import '@fontsource/press-start-2p/latin-400.css';
import './style.css';
import Phaser from 'phaser';
import { initControls } from './systems/controls.js';
import { initMusic } from './music/index.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import WorldScene from './scenes/WorldScene.js';
import TazaScene from './scenes/TazaScene.js';
import PiezasScene from './scenes/PiezasScene.js';
import ViajeScene from './scenes/ViajeScene.js';
import ColumpioScene from './scenes/ColumpioScene.js';
import OaxacaScene from './scenes/OaxacaScene.js';
import MotonetaScene from './scenes/MotonetaScene.js';
import GloboScene from './scenes/GloboScene.js';
import GloboJuegoScene from './scenes/GloboJuegoScene.js';
import SnorkelScene from './scenes/SnorkelScene.js';
import TrenScene from './scenes/TrenScene.js';
import CarruselScene from './scenes/CarruselScene.js';
import EstrellaScene from './scenes/EstrellaScene.js';
import BoletosScene from './scenes/BoletosScene.js';

async function start() {
  // La fuente tiene que estar lista antes de que Phaser dibuje texto.
  try {
    await document.fonts.load('8px "Press Start 2P"');
  } catch {
    // Si falla, el juego usa la fuente de respaldo.
  }

  initControls(document.querySelector('.controles'));
  initMusic(document.querySelector('.sonido'));

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'juego',
    width: 160, // resolución de una consola portátil de 8 bits: 10 × 9 casillas
    height: 144,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#000000',
    input: { keyboard: false },
    audio: { noAudio: true }, // la música va aparte (src/music)
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, TitleScene, WorldScene, TazaScene, PiezasScene, ViajeScene, ColumpioScene, OaxacaScene, MotonetaScene, GloboScene, GloboJuegoScene, SnorkelScene, TrenScene, CarruselScene, EstrellaScene, BoletosScene],
  });

  // Solo en desarrollo: deja el juego a mano en la consola del navegador para depurar.
  if (import.meta.env.DEV) window.juego = game;
}

start();
