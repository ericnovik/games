export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const { width, height } = this.scale;

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0d1020, 0x0d1020, 0x2a1a4a, 0x3a2570, 1);
    bg.fillRect(0, 0, width, height);

    for (let i = 0; i < 60; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height * 0.7);
      const star = this.add.circle(x, y, Phaser.Math.Between(1, 2), 0xffffff, 0.9);
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: Phaser.Math.Between(800, 2400),
        yoyo: true,
        repeat: -1,
      });
    }

    this.drawWizard(width / 2, height - 140);

    const title = this.add
      .text(width / 2, 140, 'Mazer', {
        fontFamily: 'Georgia',
        fontSize: '88px',
        color: '#f5e1a4',
        stroke: '#1a0d33',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: title,
      y: title.y - 8,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(width / 2, 215, 'A wizard, a flock of birds, a maze that does not want to be solved.', {
        fontFamily: 'Georgia',
        fontSize: '18px',
        color: '#cfc6e8',
        fontStyle: 'italic',
      })
      .setOrigin(0.5);

    const btn = this.add.container(width / 2, height / 2 + 40);
    const btnBg = this.add.rectangle(0, 0, 240, 70, 0xb389ff);
    btnBg.setStrokeStyle(4, 0x4a2d80);
    const btnLabel = this.add
      .text(0, 0, 'Begin', {
        fontFamily: 'Georgia',
        fontSize: '32px',
        color: '#1a0a3d',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    btn.add([btnBg, btnLabel]);
    btn.setSize(240, 70);
    btn.setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btnBg.setFillStyle(0xd1b3ff));
    btn.on('pointerout', () => btnBg.setFillStyle(0xb389ff));
    btn.on('pointerdown', () => {
      this.tweens.add({
        targets: btn,
        scale: 0.92,
        duration: 100,
        yoyo: true,
        onComplete: () => this.scene.start('Realm'),
      });
    });

    this.tweens.add({
      targets: btn,
      scale: 1.04,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  drawWizard(cx, baseY) {
    // Robe
    const robe = this.add.triangle(cx, baseY, 0, -50, -32, 40, 32, 40, 0x4a2d80);
    robe.setStrokeStyle(2, 0x1a0a3d);
    // Head
    this.add.circle(cx, baseY - 60, 12, 0xffe0bd).setStrokeStyle(2, 0x1a0a3d);
    // Beard
    this.add.triangle(cx, baseY - 50, -10, -2, 10, -2, 0, 24, 0xeeeeee);
    // Hat
    const hat = this.add.triangle(cx, baseY - 90, 0, -32, -22, 12, 22, 12, 0x2d1a5a);
    hat.setStrokeStyle(2, 0x1a0a3d);
    // Hat star
    this.add.star(cx + 6, baseY - 80, 5, 2, 4, 0xffd166);
    // Staff
    this.add.rectangle(cx + 28, baseY - 20, 4, 90, 0x6b4423);
    const orb = this.add.circle(cx + 28, baseY - 70, 7, 0xb389ff);
    this.tweens.add({
      targets: orb,
      alpha: 0.5,
      duration: 1000,
      yoyo: true,
      repeat: -1,
    });

    // A few birds circling
    for (let i = 0; i < 4; i++) {
      const bird = this.add.triangle(0, 0, 0, -3, -5, 3, 5, 3, 0xf7d36e);
      const angle = (i / 4) * Math.PI * 2;
      const orbit = { t: angle };
      this.tweens.add({
        targets: orbit,
        t: angle + Math.PI * 2,
        duration: 6000,
        repeat: -1,
        onUpdate: () => {
          bird.x = cx + Math.cos(orbit.t) * 80;
          bird.y = baseY - 50 + Math.sin(orbit.t) * 30;
          bird.rotation = orbit.t + Math.PI / 2;
        },
      });
    }
  }
}
