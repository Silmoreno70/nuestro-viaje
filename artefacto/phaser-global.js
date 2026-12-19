// Solo para la versión publicada como artefacto: Phaser se carga desde cdnjs (ver vite.config.js)
// y queda en window.Phaser; los "import Phaser from 'phaser'" del juego toman ese.
export default window.Phaser;
