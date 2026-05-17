// Cloudkeeper's Riddles — Level 1: The Counting Goblin's Bridge
// A warm-up puzzle introducing pattern recognition.

export default class GoblinBridgeScene extends Phaser.Scene {
  constructor() {
    super('GoblinBridge');
  }

  create() {
    const { width, height } = this.scale;

    // Sky gradient background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x6ec6f5, 0x6ec6f5, 0xfcd5a8, 0xfcd5a8, 1);
    bg.fillRect(0, 0, width, height);

    // Distant clouds
    this.drawCloud(120, 100, 0.8);
    this.drawCloud(width - 180, 140, 1.0);
    this.drawCloud(width / 2, 70, 0.6);

    // Bridge
    const bridge = this.add.graphics();
    bridge.fillStyle(0x8b5a2b, 1);
    bridge.fillRect(0, height - 140, width, 30);
    bridge.fillStyle(0x6b3f1c, 1);
    for (let x = 20; x < width; x += 80) {
      bridge.fillRect(x, height - 145, 6, 40);
    }

    // Goblin (left side of bridge)
    this.goblin = this.add.container(140, height - 200);
    const body = this.add.circle(0, 0, 40, 0x4caf50);
    const bellyHi = this.add.circle(0, 8, 28, 0x81c784);
    const eyeL = this.add.circle(-14, -10, 7, 0xffffff);
    const eyeR = this.add.circle(14, -10, 7, 0xffffff);
    const pupL = this.add.circle(-14, -10, 3, 0x000000);
    const pupR = this.add.circle(14, -10, 3, 0x000000);
    const earL = this.add.triangle(-32, -28, 0, 0, 12, 0, 6, -22, 0x4caf50);
    const earR = this.add.triangle(32, -28, 0, 0, 12, 0, 6, -22, 0x4caf50);
    const mouth = this.add.arc(0, 12, 12, 0, 180, false, 0x2e7d32);
    this.goblin.add([earL, earR, body, bellyHi, eyeL, eyeR, pupL, pupR, mouth]);

    // Princess (right side, in the distance — small)
    const princess = this.add.container(width - 100, height - 200);
    const dress = this.add.triangle(0, 20, 0, -20, -25, 25, 25, 25, 0xff69b4);
    const head = this.add.circle(0, -30, 14, 0xffe0bd);
    const crown = this.add.triangle(0, -45, -10, 0, 10, 0, 0, -12, 0xffd700);
    princess.add([dress, head, crown]);
    this.tweens.add({
      targets: princess,
      y: princess.y - 8,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Title text
    this.add
      .text(width / 2, 30, "The Counting Goblin's Bridge", {
        fontFamily: 'Georgia',
        fontSize: '28px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0);

    // Dialog box
    this.dialogBox = this.add.graphics();
    this.dialogBox.fillStyle(0x000000, 0.7);
    this.dialogBox.fillRoundedRect(40, 90, width - 80, 90, 12);

    this.dialogText = this.add
      .text(width / 2, 135, '', {
        fontFamily: 'Georgia',
        fontSize: '20px',
        color: '#ffffff',
        wordWrap: { width: width - 120 },
        align: 'center',
      })
      .setOrigin(0.5);

    // Puzzle: pattern recognition. Sequence: 2, 4, 6, 8, ?
    this.puzzle = {
      sequence: [2, 4, 6, 8],
      answer: 10,
      choices: [9, 10, 12, 16],
      hint: 'Each number goes up by 2!',
    };

    this.setDialog(
      "I am the Counting Goblin! To cross my bridge, finish the pattern: 2, 4, 6, 8, ... ?"
    );

    // Render the sequence as floating numbers
    this.renderSequence();

    // Render the choices as tappable buttons
    this.renderChoices();

    // Track attempts for soft hint
    this.attempts = 0;
  }

  drawCloud(x, y, scale) {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(x, y, 24 * scale);
    g.fillCircle(x + 22 * scale, y - 6, 28 * scale);
    g.fillCircle(x + 48 * scale, y, 22 * scale);
    g.fillCircle(x + 24 * scale, y + 8, 26 * scale);
  }

  setDialog(text) {
    this.dialogText.setText(text);
  }

  renderSequence() {
    const { width, height } = this.scale;
    const startX = width / 2 - 180;
    const y = height / 2 - 30;
    this.puzzle.sequence.forEach((n, i) => {
      const cx = startX + i * 70;
      const circle = this.add.circle(cx, y, 28, 0xfff3a0);
      circle.setStrokeStyle(3, 0xb38f00);
      this.add
        .text(cx, y, n.toString(), {
          fontFamily: 'Georgia',
          fontSize: '26px',
          color: '#3d2c00',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
    });
    // The mystery slot
    const cx = startX + this.puzzle.sequence.length * 70;
    const mystery = this.add.circle(cx, y, 28, 0xffffff);
    mystery.setStrokeStyle(3, 0x666666);
    this.add
      .text(cx, y, '?', {
        fontFamily: 'Georgia',
        fontSize: '30px',
        color: '#444444',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.mysterySlot = mystery;
    this.mysteryX = cx;
    this.mysteryY = y;
  }

  renderChoices() {
    const { width, height } = this.scale;
    const y = height - 60;
    const spacing = 120;
    const startX = width / 2 - (spacing * (this.puzzle.choices.length - 1)) / 2;

    this.choiceButtons = [];

    this.puzzle.choices.forEach((value, i) => {
      const cx = startX + i * spacing;
      const btn = this.add.container(cx, y);

      const bg = this.add.rectangle(0, 0, 90, 60, 0x4a90e2);
      bg.setStrokeStyle(3, 0x2c5fa0);
      const label = this.add
        .text(0, 0, value.toString(), {
          fontFamily: 'Georgia',
          fontSize: '28px',
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      btn.add([bg, label]);
      btn.setSize(90, 60);
      btn.setInteractive({ useHandCursor: true });

      btn.on('pointerover', () => bg.setFillStyle(0x65a8f0));
      btn.on('pointerout', () => bg.setFillStyle(0x4a90e2));
      btn.on('pointerdown', () => this.onChoice(value, btn, bg));

      this.choiceButtons.push(btn);
    });
  }

  onChoice(value, btn, bg) {
    if (this.locked) return;

    if (value === this.puzzle.answer) {
      this.locked = true;
      bg.setFillStyle(0x4caf50);

      // Reveal the answer in the mystery slot
      this.mysterySlot.setFillStyle(0xa5e9a5);
      this.add
        .text(this.mysteryX, this.mysteryY, value.toString(), {
          fontFamily: 'Georgia',
          fontSize: '26px',
          color: '#1b3d1b',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      // Goblin celebrates
      this.tweens.add({
        targets: this.goblin,
        y: this.goblin.y - 30,
        duration: 250,
        yoyo: true,
        repeat: 2,
        ease: 'Quad.easeOut',
      });

      this.setDialog('Well done, traveler! You may pass.');

      this.time.delayedCall(1800, () => {
        this.cameras.main.fadeOut(600, 0, 0, 0);
      });
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('FoxHenhouse');
      });
    } else {
      this.attempts += 1;
      // Shake the wrong button
      this.tweens.add({
        targets: btn,
        x: btn.x + 8,
        duration: 50,
        yoyo: true,
        repeat: 3,
        ease: 'Sine.easeInOut',
      });
      bg.setFillStyle(0xe25c5c);
      this.time.delayedCall(400, () => bg.setFillStyle(0x4a90e2));

      if (this.attempts === 1) {
        this.setDialog('Hmm, not quite. Look at the gaps between the numbers...');
      } else {
        this.setDialog(this.puzzle.hint);
      }
    }
  }
}

