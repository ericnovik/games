// Cloudkeeper's Riddles — Title Scene
// First thing players see. Tap to begin the climb.

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    const { width, height } = this.scale;

    // Twilight sky gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x2a1a4a, 0x2a1a4a, 0xff8a5c, 0xff8a5c, 1);
    bg.fillRect(0, 0, width, height);

    // Stars
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height * 0.5);
      const star = this.add.circle(x, y, Phaser.Math.Between(1, 2), 0xffffff, 0.9);
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: Phaser.Math.Between(800, 2400),
        yoyo: true,
        repeat: -1,
      });
    }

    // Floating cloud tower silhouette
    this.drawTower(width / 2, height - 60);

    // Title
    const title = this.add
      .text(width / 2, 130, "Cloudkeeper's Riddles", {
        fontFamily: 'Georgia',
        fontSize: '52px',
        color: '#fff8d6',
        stroke: '#1a0d33',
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

    // Subtitle
    this.add
      .text(width / 2, 195, 'Climb the cloud tower. Rescue the princess.', {
        fontFamily: 'Georgia',
        fontSize: '20px',
        color: '#ffe4b5',
        fontStyle: 'italic',
      })
      .setOrigin(0.5);

    // Start button
    const btn = this.add.container(width / 2, height / 2 + 60);
    const btnBg = this.add.rectangle(0, 0, 220, 70, 0xffd166);
    btnBg.setStrokeStyle(4, 0x8b5a2b);
    const btnLabel = this.add
      .text(0, 0, 'Begin', {
        fontFamily: 'Georgia',
        fontSize: '32px',
        color: '#3d2c00',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    btn.add([btnBg, btnLabel]);
    btn.setSize(220, 70);
    btn.setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btnBg.setFillStyle(0xffe08a));
    btn.on('pointerout', () => btnBg.setFillStyle(0xffd166));
    btn.on('pointerdown', () => {
      this.tweens.add({
        targets: btn,
        scale: 0.92,
        duration: 100,
        yoyo: true,
        onComplete: () => this.scene.start('GoblinBridge'),
      });
    });

    // Pulsing prompt
    this.tweens.add({
      targets: btn,
      scale: 1.04,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  drawTower(cx, baseY) {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.55);
    // Stack of cloud "floors"
    const floors = [
      { y: 0, r: 70 },
      { y: -70, r: 60 },
      { y: -135, r: 52 },
      { y: -195, r: 44 },
      { y: -250, r: 36 },
    ];
    floors.forEach(({ y, r }) => {
      g.fillCircle(cx - r * 0.5, baseY + y, r);
      g.fillCircle(cx + r * 0.5, baseY + y, r);
      g.fillCircle(cx, baseY + y - r * 0.4, r * 0.9);
    });
    // Tiny princess on top
    const princessY = baseY - 290;
    this.add.triangle(cx, princessY, 0, -10, -10, 12, 10, 12, 0xff69b4);
    this.add.circle(cx, princessY - 16, 6, 0xffe0bd);
    this.add.triangle(cx, princessY - 24, -5, 0, 5, 0, 0, -6, 0xffd700);
  }
}
