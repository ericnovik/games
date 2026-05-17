import GameScene from "./scenes/GameScene.js";

const debug = window.basePoolDebug || console.log;
debug("main.js loaded");
debug("Phaser present: " + Boolean(window.Phaser));

const config = {
  // Canvas rendering avoids occasional blank WebGL canvases in browser/dev-tool setups.
  type: Phaser.CANVAS,
  parent: "game",
  backgroundColor: "#0f1d13",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 960,
    height: 720,
  },
  physics: {
    default: "matter",
    matter: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: [GameScene],
};

debug("Creating Phaser game...");
const game = new Phaser.Game(config);
window.basePoolGame = game;
debug("Phaser game constructed. Renderer: " + game.config.renderType);
