// Cloudkeeper's Riddles — entry point.
// Wires the Phaser game config and registers scenes in tower order.

import TitleScene from './scenes/TitleScene.js';
import GoblinBridgeScene from './scenes/GoblinBridgeScene.js';
import FoxHenhouseScene from './scenes/FoxHenhouseScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1a1d2e',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 960,
    height: 640,
  },
  scene: [TitleScene, GoblinBridgeScene, FoxHenhouseScene],
};

new Phaser.Game(config);
