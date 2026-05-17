import { makeFlock } from '../birds.js';

const FLOCK_SIZE = 5;
const STARTING_POTION = 4;

export default class RealmScene extends Phaser.Scene {
  constructor() {
    super('Realm');
  }

  create() {
    const { width, height } = this.scale;

    // Forest gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a2e1a, 0x1a2e1a, 0x0d1020, 0x0d1020, 1);
    bg.fillRect(0, 0, width, height);

    // Distant trees
    for (let i = 0; i < 30; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(height * 0.4, height * 0.8);
      const size = Phaser.Math.Between(10, 26);
      this.add.triangle(x, y, 0, -size, -size * 0.6, size * 0.6, size * 0.6, size * 0.6, 0x0a1a0a)
        .setAlpha(0.7);
    }

    // Fireflies
    for (let i = 0; i < 25; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height);
      const f = this.add.circle(x, y, 2, 0xffe066, 0.9);
      this.tweens.add({
        targets: f,
        x: x + Phaser.Math.Between(-30, 30),
        y: y + Phaser.Math.Between(-20, 20),
        alpha: 0.2,
        duration: Phaser.Math.Between(1500, 3000),
        yoyo: true,
        repeat: -1,
      });
    }

    // Portal on the right (the maze entrance)
    this.drawPortal(width - 130, height / 2);

    // Andrei
    this.drawWizard(180, height / 2 + 20);

    // Generate the flock now and stash it in registry so MazeScene gets the same birds.
    const flock = makeFlock(FLOCK_SIZE);
    this.registry.set('flock', flock);
    this.registry.set('potion', STARTING_POTION);

    // Title
    this.add
      .text(width / 2, 50, 'The Whispering Realm', {
        fontFamily: 'Georgia',
        fontSize: '32px',
        color: '#f5e1a4',
        stroke: '#1a0d33',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, 88, 'Andrei has arrived. The maze hums beyond the portal.', {
        fontFamily: 'Georgia',
        fontSize: '15px',
        color: '#cfc6e8',
        fontStyle: 'italic',
      })
      .setOrigin(0.5);

    // Flock display panel
    this.drawFlockPanel(flock);

    // Enter maze button
    const btn = this.add.container(width / 2, height - 60);
    const btnBg = this.add.rectangle(0, 0, 260, 56, 0xb389ff);
    btnBg.setStrokeStyle(4, 0x4a2d80);
    const btnLabel = this.add
      .text(0, 0, 'Enter the Maze', {
        fontFamily: 'Georgia',
        fontSize: '24px',
        color: '#1a0a3d',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    btn.add([btnBg, btnLabel]);
    btn.setSize(260, 56);
    btn.setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btnBg.setFillStyle(0xd1b3ff));
    btn.on('pointerout', () => btnBg.setFillStyle(0xb389ff));
    btn.on('pointerdown', () => this.scene.start('Maze'));
  }

  drawPortal(cx, cy) {
    const ring = this.add.circle(cx, cy, 70, 0x4a2d80, 1);
    ring.setStrokeStyle(4, 0xb389ff);
    const inner = this.add.circle(cx, cy, 56, 0x1a0a3d, 1);
    this.tweens.add({
      targets: inner,
      scale: 1.08,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    // Swirling specks
    for (let i = 0; i < 8; i++) {
      const speck = this.add.circle(cx, cy, 2, 0xffe066, 1);
      const orbit = { t: (i / 8) * Math.PI * 2 };
      this.tweens.add({
        targets: orbit,
        t: orbit.t + Math.PI * 2,
        duration: 3500,
        repeat: -1,
        onUpdate: () => {
          speck.x = cx + Math.cos(orbit.t) * 50;
          speck.y = cy + Math.sin(orbit.t) * 50;
        },
      });
    }
  }

  drawWizard(cx, cy) {
    this.add.triangle(cx, cy + 30, 0, -40, -28, 30, 28, 30, 0x4a2d80)
      .setStrokeStyle(2, 0x1a0a3d);
    this.add.circle(cx, cy - 18, 11, 0xffe0bd).setStrokeStyle(2, 0x1a0a3d);
    this.add.triangle(cx, cy - 10, -8, -2, 8, -2, 0, 18, 0xeeeeee);
    this.add.triangle(cx, cy - 44, 0, -28, -20, 10, 20, 10, 0x2d1a5a)
      .setStrokeStyle(2, 0x1a0a3d);
    this.add.star(cx + 5, cy - 36, 5, 2, 4, 0xffd166);
    this.add.rectangle(cx + 24, cy + 5, 4, 70, 0x6b4423);
    const orb = this.add.circle(cx + 24, cy - 30, 6, 0xb389ff);
    this.tweens.add({ targets: orb, alpha: 0.5, duration: 1000, yoyo: true, repeat: -1 });
  }

  drawFlockPanel(flock) {
    const { width } = this.scale;
    const panelY = 130;
    this.add
      .text(width / 2, panelY, 'Your flock', {
        fontFamily: 'Georgia',
        fontSize: '16px',
        color: '#9b87d6',
      })
      .setOrigin(0.5);

    const cardW = 150;
    const gap = 14;
    const totalW = flock.length * cardW + (flock.length - 1) * gap;
    const startX = (width - totalW) / 2;

    flock.forEach((bird, i) => {
      const cx = startX + i * (cardW + gap) + cardW / 2;
      const cy = panelY + 60;
      const card = this.add.rectangle(cx, cy, cardW, 90, 0x1a1530, 0.85);
      card.setStrokeStyle(2, 0x4a2d80);
      // Bird icon
      this.add.triangle(cx, cy - 22, 0, -7, -10, 7, 10, 7, bird.color);
      this.add
        .text(cx, cy - 4, bird.name, {
          fontFamily: 'Georgia',
          fontSize: '15px',
          color: '#f5e1a4',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      this.add
        .text(cx, cy + 18, bird.vibe, {
          fontFamily: 'Georgia',
          fontSize: '12px',
          color: '#cfc6e8',
          fontStyle: 'italic',
          wordWrap: { width: cardW - 12 },
          align: 'center',
        })
        .setOrigin(0.5);
    });
  }
}
