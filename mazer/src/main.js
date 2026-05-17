import TitleScene from './scenes/TitleScene.js';
import RealmScene from './scenes/RealmScene.js';
import MazeScene from './scenes/MazeScene.js';
import EndScene from './scenes/EndScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0d1020',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 960,
    height: 640,
  },
  scene: [TitleScene, RealmScene, MazeScene, EndScene],
};

new Phaser.Game(config);
