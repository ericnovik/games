// Cloudkeeper's Riddles — Level 2: The Fox and the Henhouse
// First probability puzzle. Three baskets contain a mix of safe treats (blue)
// and fox baits (red). The player must pick the basket least likely to give
// them a fox bait — i.e., the smallest red:total ratio.

const BASKETS = [
  { id: 'A', red: 1, blue: 4, x: 200 },
  { id: 'B', red: 2, blue: 2, x: 480 },
  { id: 'C', red: 3, blue: 1, x: 760 },
];

export default class FoxHenhouseScene extends Phaser.Scene {
  constructor() {
    super('FoxHenhouse');
  }

  create() {
    const { width, height } = this.scale;

    // Forest meadow background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0xa8d8ff, 0xa8d8ff, 0x88c070, 0x88c070, 1);
    bg.fillRect(0, 0, width, height);

    // Distant trees
    for (let i = 0; i < 8; i++) {
      const x = 60 + i * (width / 8);
      const y = height - 220 + Phaser.Math.Between(-10, 10);
      this.add.triangle(x, y, 0, 0, -28, 60, 28, 60, 0x3a6b3a);
      this.add.rectangle(x, y + 70, 8, 20, 0x5a3a1a);
    }

    // Fox lurking in the corner
    this.drawFox(width - 90, height - 180);

    // Title
    this.add
      .text(width / 2, 24, 'The Fox and the Henhouse', {
        fontFamily: 'Georgia',
        fontSize: '28px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0);

    // Dialog
    this.dialogBox = this.add.graphics();
    this.dialogBox.fillStyle(0x000000, 0.7);
    this.dialogBox.fillRoundedRect(40, 70, width - 80, 90, 12);

    this.dialogText = this.add
      .text(width / 2, 115, '', {
        fontFamily: 'Georgia',
        fontSize: '20px',
        color: '#ffffff',
        wordWrap: { width: width - 120 },
        align: 'center',
      })
      .setOrigin(0.5);

    this.setDialog(
      'A sleeping fox guards the path! Pick a basket. Blue = safe treat, Red = fox bait (wakes the fox). Which basket is the safest to grab from?'
    );

    // Render baskets
    this.basketObjs = BASKETS.map((b) => this.renderBasket(b, height - 100));

    // Compute the safest basket (lowest red / total)
    this.safest = BASKETS.reduce((best, b) =>
      b.red / (b.red + b.blue) < best.red / (best.red + best.blue) ? b : best
    );

    this.attempts = 0;
  }

  drawFox(x, y) {
    const g = this.add.container(x, y);
    const body = this.add.ellipse(0, 0, 70, 40, 0xd97706);
    const head = this.add.circle(28, -10, 22, 0xd97706);
    const snout = this.add.triangle(48, -4, 0, 0, 18, -6, 18, 6, 0xfff3e0);
    const earL = this.add.triangle(20, -28, 0, 0, 10, 0, 5, -16, 0xd97706);
    const earR = this.add.triangle(34, -28, 0, 0, 10, 0, 5, -16, 0xd97706);
    const eye = this.add.circle(34, -10, 3, 0x000000);
    const tail = this.add.ellipse(-36, -4, 30, 16, 0xd97706);
    const tailTip = this.add.circle(-50, -4, 8, 0xffffff);
    g.add([tail, tailTip, body, earL, earR, head, snout, eye]);
    // ZZZ for sleeping fox
    const zzz = this.add.text(x + 20, y - 50, 'zzz', {
      fontFamily: 'Georgia',
      fontSize: '20px',
      color: '#ffffff',
      fontStyle: 'italic',
    });
    this.tweens.add({
      targets: zzz,
      y: y - 70,
      alpha: 0,
      duration: 1800,
      repeat: -1,
    });
  }

  renderBasket(basket, baseY) {
    const container = this.add.container(basket.x, baseY);

    // Basket body (rounded brown rectangle)
    const basketBody = this.add.graphics();
    basketBody.fillStyle(0x8b5a2b, 1);
    basketBody.fillRoundedRect(-70, -10, 140, 80, 10);
    basketBody.lineStyle(3, 0x5a3a1a, 1);
    basketBody.strokeRoundedRect(-70, -10, 140, 80, 10);
    // Weave lines
    for (let i = 1; i < 5; i++) {
      basketBody.lineStyle(2, 0x5a3a1a, 0.5);
      basketBody.lineBetween(-70, -10 + i * 16, 70, -10 + i * 16);
    }

    // Marbles inside (visible at the top)
    const total = basket.red + basket.blue;
    const marbleY = -28;
    const spacing = 22;
    const startX = -((total - 1) * spacing) / 2;
    const marbles = [];
    for (let i = 0; i < basket.red; i++) {
      const m = this.add.circle(startX + i * spacing, marbleY, 9, 0xe53935);
      m.setStrokeStyle(2, 0x7a1a1a);
      marbles.push(m);
    }
    for (let i = 0; i < basket.blue; i++) {
      const m = this.add.circle(
        startX + (basket.red + i) * spacing,
        marbleY,
        9,
        0x4a90e2
      );
      m.setStrokeStyle(2, 0x1e3f6a);
      marbles.push(m);
    }

    // Label
    const label = this.add
      .text(0, 60, `Basket ${basket.id}`, {
        fontFamily: 'Georgia',
        fontSize: '18px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    // Ratio under label (e.g., "1 red / 5")
    const ratio = this.add
      .text(0, 84, `${basket.red} red of ${total}`, {
        fontFamily: 'Georgia',
        fontSize: '14px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    container.add([basketBody, ...marbles, label, ratio]);
    container.setSize(140, 130);
    container.setInteractive(
      new Phaser.Geom.Rectangle(-70, -40, 140, 130),
      Phaser.Geom.Rectangle.Contains
    );

    container.on('pointerover', () => container.setScale(1.05));
    container.on('pointerout', () => container.setScale(1));
    container.on('pointerdown', () => this.onPick(basket, container, basketBody));

    return container;
  }

  setDialog(text) {
    this.dialogText.setText(text);
  }

  onPick(basket, container, basketBody) {
    if (this.locked) return;

    if (basket.id === this.safest.id) {
      this.locked = true;
      basketBody.lineStyle(5, 0x4caf50, 1);
      basketBody.strokeRoundedRect(-70, -10, 140, 80, 10);

      this.tweens.add({
        targets: container,
        y: container.y - 25,
        duration: 280,
        yoyo: true,
        repeat: 2,
        ease: 'Quad.easeOut',
      });

      this.setDialog(
        `Smart choice! Basket ${basket.id} has only ${basket.red} red out of ${
          basket.red + basket.blue
        } — the smallest chance of waking the fox.`
      );

      this.time.delayedCall(2800, () => {
        this.setDialog('You tiptoe past the snoring fox... onward!');
      });

      this.time.delayedCall(4800, () => {
        this.cameras.main.fadeOut(600, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.setDialog('(Next level coming soon: The Dice-Rolling Troll...)');
          this.cameras.main.fadeIn(600, 0, 0, 0);
        });
      });
    } else {
      this.attempts += 1;
      this.tweens.add({
        targets: container,
        x: container.x + 8,
        duration: 50,
        yoyo: true,
        repeat: 3,
        ease: 'Sine.easeInOut',
      });
      basketBody.lineStyle(4, 0xe25c5c, 1);
      basketBody.strokeRoundedRect(-70, -10, 140, 80, 10);
      this.time.delayedCall(500, () => {
        basketBody.lineStyle(3, 0x5a3a1a, 1);
        basketBody.strokeRoundedRect(-70, -10, 140, 80, 10);
      });

      const ratioStr = `${basket.red} red out of ${basket.red + basket.blue}`;
      if (this.attempts === 1) {
        this.setDialog(
          `Yikes! Basket ${basket.id} has ${ratioStr}. Look for the basket with the FEWEST red marbles compared to the total.`
        );
      } else {
        this.setDialog(
          'Tip: more red marbles = bigger chance of pulling one. Pick the basket where red is smallest compared to all the marbles inside.'
        );
      }
    }
  }
}
