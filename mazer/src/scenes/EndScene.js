export default class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }

  init(data) {
    this.won = data.won;
    this.steps = data.steps;
    this.flock = data.flock;
  }

  create() {
    const { width, height } = this.scale;

    const bg = this.add.graphics();
    if (this.won) {
      bg.fillGradientStyle(0x1a0a3d, 0x1a0a3d, 0xffb86c, 0xffd166, 1);
    } else {
      bg.fillGradientStyle(0x0d1020, 0x0d1020, 0x3d0a1a, 0x3d0a1a, 1);
    }
    bg.fillRect(0, 0, width, height);

    const title = this.add
      .text(width / 2, 130, this.won ? 'Andrei is free.' : 'The maze keeps Andrei.', {
        fontFamily: 'Georgia',
        fontSize: '54px',
        color: this.won ? '#fff8d6' : '#e8b6c2',
        stroke: '#1a0a3d',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: title,
      y: title.y - 6,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(width / 2, 195, this.won
        ? `He stepped out in ${this.steps} steps. The flock circled overhead.`
        : `His potion ran dry after ${this.steps} steps.`, {
        fontFamily: 'Georgia',
        fontSize: '18px',
        color: '#cfc6e8',
        fontStyle: 'italic',
      })
      .setOrigin(0.5);

    // Reveal what the birds actually were
    this.add
      .text(width / 2, 250, 'The flock, revealed:', {
        fontFamily: 'Georgia',
        fontSize: '16px',
        color: '#f5e1a4',
      })
      .setOrigin(0.5);

    const startY = 285;
    const rowH = 40;
    this.flock.forEach((bird, i) => {
      const y = startY + i * rowH;
      this.add.triangle(width / 2 - 220, y + 12, 0, -8, -10, 8, 10, 8, bird.color)
        .setStrokeStyle(2, 0x1a0a3d);
      this.add.text(width / 2 - 200, y, bird.name, {
        fontFamily: 'Georgia',
        fontSize: '15px',
        color: '#f5e1a4',
        fontStyle: 'bold',
      });
      this.add.text(width / 2 - 100, y, `wits ${this.bar(bird.intelligence)}`, {
        fontFamily: 'Georgia',
        fontSize: '13px',
        color: '#9bd1ff',
      });
      this.add.text(width / 2 + 40, y, `loyalty ${this.bar(bird.obedience)}`, {
        fontFamily: 'Georgia',
        fontSize: '13px',
        color: '#ffb86c',
      });
    });

    // Replay button
    const btn = this.add.container(width / 2, height - 60);
    const btnBg = this.add.rectangle(0, 0, 220, 56, 0xb389ff);
    btnBg.setStrokeStyle(4, 0x4a2d80);
    const btnLabel = this.add
      .text(0, 0, 'Try Again', {
        fontFamily: 'Georgia',
        fontSize: '24px',
        color: '#1a0a3d',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    btn.add([btnBg, btnLabel]);
    btn.setSize(220, 56);
    btn.setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btnBg.setFillStyle(0xd1b3ff));
    btn.on('pointerout', () => btnBg.setFillStyle(0xb389ff));
    btn.on('pointerdown', () => this.scene.start('Realm'));
  }

  bar(v) {
    const filled = Math.round(v * 8);
    return '█'.repeat(filled) + '░'.repeat(8 - filled);
  }
}
