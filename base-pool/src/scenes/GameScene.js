const W = 960;
const H = 720;
const HOME = new Phaser.Math.Vector2(480, 620);
const PLATE = new Phaser.Math.Vector2(480, 575);
const BAT_PIVOT = new Phaser.Math.Vector2(408, 575);
const BAT_REST_ANGLE = 0;
const BAT_LOAD_ANGLE = Math.PI / 2;
const BAT_FOLLOW_ANGLE = -0.22;
const BAT_LENGTH = 76;
const BAT_HANDLE_LENGTH = 16;
const BAT_COLLISION_RADIUS = 13;
const MOUND = new Phaser.Math.Vector2(480, 340);
const THIRD = new Phaser.Math.Vector2(250, 385);
const SECOND = new Phaser.Math.Vector2(480, 165);
const FIRST = new Phaser.Math.Vector2(710, 385);
const LEFT_FOUL = new Phaser.Math.Vector2(80, 320);
const RIGHT_FOUL = new Phaser.Math.Vector2(880, 320);
const ARC_CENTER = new Phaser.Math.Vector2(480, 620);
const ARC_RADIUS = 520;
const ARC_START = Phaser.Math.DegToRad(220);
const ARC_END = Phaser.Math.DegToRad(320);
const MAX_INNINGS = 3;
const OUTS_PER_INNING = 3;
const MAX_PITCHES = 18;

const DIFFICULTIES = [
  {
    name: "Rookie",
    speed: [7, 10],
    break: 32,
    target: 28,
    contact: 112,
    preview: 0.9,
  },
  {
    name: "Pro",
    speed: [9, 13],
    break: 55,
    target: 45,
    contact: 92,
    preview: 0.55,
  },
  {
    name: "Legend",
    speed: [12, 16],
    break: 78,
    target: 64,
    contact: 76,
    preview: 0.28,
  },
];

function pointOnArc(angle, radius = ARC_RADIUS) {
  return new Phaser.Math.Vector2(
    ARC_CENTER.x + Math.cos(angle) * radius,
    ARC_CENTER.y + Math.sin(angle) * radius,
  );
}

function normalizeAngle(angle) {
  return Phaser.Math.Angle.Normalize(angle);
}

function angleBetween(a, start, end) {
  return a >= start && a <= end;
}

function drawQuadratic(g, start, control, end, steps = 28) {
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const inv = 1 - t;
    const x = inv * inv * start.x + 2 * inv * t * control.x + t * t * end.x;
    const y = inv * inv * start.y + 2 * inv * t * control.y + t * t * end.y;
    g.lineTo(x, y);
  }
}

function debug(message) {
  if (window.basePoolDebug) window.basePoolDebug(message);
  else console.log("[Base Pool]", message);
}

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
    debug("GameScene constructor");
  }

  init() {
    debug("GameScene init");
  }

  preload() {
    debug("GameScene preload");
  }

  create() {
    debug("GameScene create start");
    this.score = 0;
    this.pitch = null;
    this.pitchNumber = 0;
    this.inning = 1;
    this.outs = 0;
    this.strikes = 0;
    this.difficultyIndex = 1;
    this.state = "ready";
    this.pockets = [];
    this.wallBodies = [];
    this.ball = null;
    this.nextPitchEvent = null;
    this.swingStart = 0;
    this.swingProgress = 0;
    this.wallHits = 0;
    this.contactMade = false;
    this.pitchCrossedPlate = false;
    this.lastResult =
      "Hold anywhere to load the bat. Release as the pitch reaches home.";

    this.fieldLayer = this.add.graphics();
    this.previewLayer = this.add.graphics();
    this.actorLayer = this.add.graphics();
    this.uiLayer = this.add.graphics();

    this.title = this.add.text(24, 18, "BASE POOL", {
      fontFamily: "Arial Black, Arial",
      fontSize: 32,
      color: "#ffffff",
      stroke: "#17351e",
      strokeThickness: 6,
    });
    this.hud = this.add.text(24, 58, "", {
      fontFamily: "Arial",
      fontSize: 18,
      color: "#ffffff",
      lineSpacing: 8,
    });
    this.help = this.add.text(24, H - 108, "", {
      fontFamily: "Arial",
      fontSize: 18,
      color: "#ffffff",
      wordWrap: { width: 520 },
    });

    this.matter.world.setBounds(0, 0, W, H, 80, true, true, true, true);
    this.matter.world.engine.positionIterations = 10;
    this.matter.world.engine.velocityIterations = 8;

    const ballTexture = this.add.graphics();
    ballTexture.fillStyle(0xffffff, 1);
    ballTexture.fillCircle(10, 10, 10);
    ballTexture.generateTexture("base-pool-ball", 20, 20);
    ballTexture.destroy();

    this.input.on("pointerdown", this.startLoad, this);
    this.input.on("pointerup", this.swing, this);
    this.matter.world.on("collisionstart", this.onCollisionStart, this);

    this.rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.rKey.on("down", () => this.newGame());
    this.dKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.dKey.on("down", () => this.cycleDifficulty());

    this.newGame();
    debug("GameScene create complete");
  }

  newGame() {
    debug("newGame start");
    this.clearWalls();
    this.pockets = this.makePockets();
    this.makeWalls();
    this.score = 0;
    this.pitchNumber = 0;
    this.inning = 1;
    this.outs = 0;
    this.strikes = 0;
    this.nextPitch(
      "New park: " +
        this.pockets.length +
        " pockets. Smaller pockets pay more.",
    );
    debug(
      "newGame complete: " +
        this.pockets.length +
        " pockets, " +
        this.wallBodies.length +
        " walls",
    );
  }

  cycleDifficulty() {
    this.difficultyIndex = (this.difficultyIndex + 1) % DIFFICULTIES.length;
    this.lastResult = "Difficulty set to " + this.difficulty().name + ".";
  }

  difficulty() {
    return DIFFICULTIES[this.difficultyIndex];
  }

  nextPitch(message) {
    if (this.ball) {
      this.ball.destroy();
      this.ball = null;
    }
    if (this.nextPitchEvent) {
      this.nextPitchEvent.remove(false);
      this.nextPitchEvent = null;
    }
    if (this.inning > MAX_INNINGS || this.pitchNumber >= MAX_PITCHES) {
      this.state = "gameover";
      this.lastResult =
        "Final score: " + this.score + ". Press R for a new random park.";
      this.drawAll();
      return;
    }

    this.pitchNumber += 1;
    this.state = "ready";
    this.aimAngle = Phaser.Math.DegToRad(270);
    this.power = 0;
    this.swingProgress = 0;
    this.wallHits = 0;
    this.contactMade = false;
    this.pitchCrossedPlate = false;

    const diff = this.difficulty();
    this.pitch = {
      speed: Phaser.Math.Between(diff.speed[0], diff.speed[1]),
      xBreak: Phaser.Math.Between(-diff.break, diff.break),
      targetOffset: Phaser.Math.Between(-diff.target, diff.target),
    };
    this.lastResult = message || "Ready for the next pitch.";
    this.drawAll();
  }

  advanceCount(kind, message) {
    if (kind === "strike") {
      this.strikes += 1;
      this.playTone(180, 0.08, "square", 0.035);
      if (this.strikes >= 3) {
        this.outs += 1;
        this.strikes = 0;
        message += " Strikeout.";
      }
    } else if (kind === "out") {
      this.outs += 1;
      this.strikes = 0;
    } else if (kind === "hit") {
      this.strikes = 0;
    }

    if (this.outs >= OUTS_PER_INNING) {
      this.inning += 1;
      this.outs = 0;
      this.strikes = 0;
      if (this.inning <= MAX_INNINGS) {
        message += " Inning over. Now batting inning " + this.inning + ".";
      }
    }

    this.state = "done";
    this.lastResult = message;
    this.nextPitchEvent = this.time.delayedCall(1050, () =>
      this.nextPitch(this.lastResult),
    );
  }

  makePockets() {
    const count = Phaser.Math.Between(3, 6);
    const pockets = [];
    const minSep = Phaser.Math.DegToRad(10);
    let tries = 0;

    while (pockets.length < count && tries < 250) {
      tries += 1;
      const width = Phaser.Math.DegToRad(Phaser.Math.Between(5, 15));
      const center = Phaser.Math.FloatBetween(
        ARC_START + width,
        ARC_END - width,
      );
      const tooClose = pockets.some(
        (p) => Math.abs(p.center - center) < p.width / 2 + width / 2 + minSep,
      );
      if (!tooClose) {
        pockets.push({
          center,
          width,
          value: Math.round(240 / Phaser.Math.RadToDeg(width)),
        });
      }
    }
    return pockets.sort((a, b) => a.center - b.center);
  }

  pocketAtAngle(angle) {
    return this.pockets.find((p) => Math.abs(angle - p.center) <= p.width / 2);
  }

  makeWalls() {
    const segments = [];
    let cursor = ARC_START;
    for (const pocket of this.pockets) {
      const gapStart = pocket.center - pocket.width / 2;
      const gapEnd = pocket.center + pocket.width / 2;
      if (gapStart > cursor) segments.push([cursor, gapStart]);
      cursor = gapEnd;
    }
    if (cursor < ARC_END) segments.push([cursor, ARC_END]);

    for (const seg of segments) {
      const step = Phaser.Math.DegToRad(4);
      for (let a = seg[0]; a < seg[1]; a += step) {
        const b = Math.min(a + step, seg[1]);
        this.addWallSegment(pointOnArc(a), pointOnArc(b), 16);
      }
    }

    this.addWallSegment(HOME, LEFT_FOUL, 10);
    this.addWallSegment(HOME, RIGHT_FOUL, 10);
  }

  addWallSegment(a, b, thickness) {
    const mid = a.clone().add(b).scale(0.5);
    const len = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
    const angle = Phaser.Math.Angle.Between(a.x, a.y, b.x, b.y);
    const wall = this.matter.add.rectangle(mid.x, mid.y, len, thickness, {
      isStatic: true,
      angle,
      restitution: 0.92,
      friction: 0.01,
      label: "wall",
    });
    this.wallBodies.push(wall);
  }

  clearWalls() {
    for (const wall of this.wallBodies) this.matter.world.remove(wall);
    this.wallBodies = [];
  }

  startLoad() {
    if (this.state !== "ready") return;
    this.state = "loading";
    this.loadStartedAt = this.time.now;
    this.throwPitch();
  }

  throwPitch() {
    const target = new Phaser.Math.Vector2(
      PLATE.x + this.pitch.targetOffset,
      PLATE.y,
    );
    this.ball = this.matter.add.image(
      MOUND.x,
      MOUND.y,
      "base-pool-ball",
      null,
      {
        shape: { type: "circle", radius: 9 },
        restitution: 0.86,
        frictionAir: 0.006,
        friction: 0.001,
        label: "ball",
      },
    );
    this.ball.setDisplaySize(18, 18);
    this.ball.setCircle(9);
    this.ball.setIgnoreGravity(true);
    this.ball.setTint(0xffffff);

    const angle = Phaser.Math.Angle.Between(
      MOUND.x,
      MOUND.y,
      target.x,
      target.y,
    );
    this.ball.setVelocity(
      Math.cos(angle) * this.pitch.speed,
      Math.sin(angle) * this.pitch.speed,
    );
    this.playTone(520, 0.05, "triangle", 0.025);

    this.tweens.addCounter({
      from: 0,
      to: this.pitch.xBreak,
      duration: 1100,
      ease: "Sine.easeInOut",
      onUpdate: (tween) => {
        if (!this.ball || this.state === "flying") return;
        this.ball.applyForce({ x: tween.getValue() * 0.000002, y: 0 });
      },
    });
  }

  swing(pointer) {
    if (this.state !== "loading") return;
    this.state = "swinging";
    this.swingStart = this.time.now;
    this.swingProgress = 0;
    const held = Phaser.Math.Clamp(
      this.time.now - this.loadStartedAt,
      100,
      1400,
    );
    this.power = Phaser.Math.Linear(9, 22, held / 1400);
    const angleToPointer = normalizeAngle(
      Phaser.Math.Angle.Between(HOME.x, HOME.y, pointer.x, pointer.y),
    );
    this.aimAngle = Phaser.Math.Clamp(
      angleToPointer,
      ARC_START + 0.15,
      ARC_END - 0.15,
    );
    this.playTone(120, 0.06, "sawtooth", 0.025);
  }

  currentBatAngle() {
    if (this.state === "loading") return BAT_LOAD_ANGLE;
    if (this.state === "swinging" || this.state === "flying") {
      return Phaser.Math.Linear(
        BAT_LOAD_ANGLE,
        BAT_FOLLOW_ANGLE,
        Math.min(this.swingProgress || 0, 1),
      );
    }
    return BAT_REST_ANGLE;
  }

  batSegment(angle = this.currentBatAngle()) {
    const along = new Phaser.Math.Vector2(Math.cos(angle), Math.sin(angle));
    return {
      start: BAT_PIVOT.clone().add(along.clone().scale(BAT_HANDLE_LENGTH)),
      end: BAT_PIVOT.clone().add(along.clone().scale(BAT_LENGTH + 4)),
      along,
    };
  }

  ballTouchesBat() {
    if (!this.ball) return null;
    const angle = this.currentBatAngle();
    const segment = this.batSegment(angle);
    const ball = new Phaser.Math.Vector2(this.ball.x, this.ball.y);
    const bat = segment.end.clone().subtract(segment.start);
    const ballFromStart = ball.clone().subtract(segment.start);
    const batLengthSq = Math.max(1, bat.lengthSq());
    const t = Phaser.Math.Clamp(ballFromStart.dot(bat) / batLengthSq, 0, 1);
    const closest = segment.start.clone().add(bat.scale(t));
    const distance = Phaser.Math.Distance.Between(
      ball.x,
      ball.y,
      closest.x,
      closest.y,
    );

    if (distance <= BAT_COLLISION_RADIUS) {
      return { angle, closest, distance, t };
    }
    return null;
  }

  resolveBatContact(contact) {
    if (!this.ball || this.state !== "swinging") return;
    const sweetSpot = 1 - Math.abs(contact.t - 0.72) / 0.72;
    const timing = Phaser.Math.Clamp(sweetSpot, 0.35, 1);
    const swingNormal = normalizeAngle(contact.angle - Math.PI / 2);
    const pointerAim = this.aimAngle || Phaser.Math.DegToRad(270);
    const aimBlend = 0.18;
    const blended = Phaser.Math.Angle.RotateTo(
      swingNormal,
      pointerAim,
      aimBlend,
    );
    const spray = Phaser.Math.DegToRad(Phaser.Math.Between(-4, 4));
    const hitAngle = Phaser.Math.Clamp(
      normalizeAngle(blended + spray),
      ARC_START + 0.05,
      ARC_END - 0.05,
    );
    const speed = this.power * timing;

    this.ball.setPosition(contact.closest.x, contact.closest.y - 2);
    this.ball.setVelocity(
      Math.cos(hitAngle) * speed,
      Math.sin(hitAngle) * speed,
    );
    this.ball.setAngularVelocity(0.3 * Phaser.Math.RND.sign());
    this.state = "flying";
    this.contactMade = true;
    this.lastResult = "Bat-ball contact! Carom it into a pocket.";
    this.playTone(880, 0.08, "square", 0.05);
  }

  onCollisionStart(event) {
    if (!this.ball || this.state !== "flying") return;
    for (const pair of event.pairs) {
      const a = pair.bodyA;
      const b = pair.bodyB;
      const ballHit = a === this.ball.body || b === this.ball.body;
      const wallHit = a.label === "wall" || b.label === "wall";
      if (ballHit && wallHit) {
        this.wallHits += 1;
        this.playTone(
          300 + Math.min(this.wallHits, 5) * 60,
          0.035,
          "triangle",
          0.02,
        );
        break;
      }
    }
  }

  update() {
    if (this.state === "loading") {
      const held = Phaser.Math.Clamp(
        this.time.now - this.loadStartedAt,
        0,
        1400,
      );
      this.power = Phaser.Math.Linear(9, 22, held / 1400);
      const pointer = this.input.activePointer;
      this.aimAngle = Phaser.Math.Clamp(
        normalizeAngle(
          Phaser.Math.Angle.Between(HOME.x, HOME.y, pointer.x, pointer.y),
        ),
        ARC_START + 0.15,
        ARC_END - 0.15,
      );

      if (this.ball && !this.pitchCrossedPlate && this.ball.y >= PLATE.y) {
        this.pitchCrossedPlate = true;
        this.advanceCount(
          "strike",
          "Called strike. You held the bat too long.",
        );
      }
    }

    if (this.state === "swinging" || this.state === "flying") {
      this.swingProgress = Phaser.Math.Clamp(
        (this.time.now - this.swingStart) / 220,
        0,
        1,
      );
    }

    if (this.ball && this.state === "swinging") {
      const contact = this.ballTouchesBat();
      if (contact) {
        this.resolveBatContact(contact);
      } else if (this.swingProgress >= 1) {
        this.advanceCount(
          "strike",
          "Swing and miss. The ball never touched the bat.",
        );
      }
    }

    if (this.ball && this.state === "flying") {
      const angle = normalizeAngle(
        Phaser.Math.Angle.Between(
          ARC_CENTER.x,
          ARC_CENTER.y,
          this.ball.x,
          this.ball.y,
        ),
      );
      const dist = Phaser.Math.Distance.Between(
        ARC_CENTER.x,
        ARC_CENTER.y,
        this.ball.x,
        this.ball.y,
      );
      if (dist > ARC_RADIUS + 13 && angleBetween(angle, ARC_START, ARC_END)) {
        const pocket = this.pocketAtAngle(angle);
        if (pocket) {
          const bankBonus = Math.min(this.wallHits, 4) * 5;
          const points = pocket.value + bankBonus;
          this.score += points;
          const bonusText =
            bankBonus > 0 ? " Bank bonus +" + bankBonus + "." : "";
          this.playTone(1040, 0.12, "triangle", 0.06);
          this.advanceCount(
            "hit",
            "Pocket! +" + points + " points." + bonusText,
          );
          return;
        }
      }
      const speed = this.ball.body.speed;
      if (speed < 0.35 && this.time.now - this.swingStart > 1500) {
        this.advanceCount("out", "The ball died on the grass. Out.");
      }
    }

    this.drawAll();
  }

  drawAll() {
    this.drawField();
    this.drawPreview();
    this.drawActors();
    this.drawUi();
  }

  drawField() {
    const g = this.fieldLayer;
    g.clear();
    g.fillStyle(0x4f8a43, 1);
    g.beginPath();
    g.moveTo(HOME.x, HOME.y);
    g.lineTo(LEFT_FOUL.x, LEFT_FOUL.y);
    for (let a = ARC_START; a <= ARC_END; a += 0.04) {
      const p = pointOnArc(a);
      g.lineTo(p.x, p.y);
    }
    g.lineTo(RIGHT_FOUL.x, RIGHT_FOUL.y);
    g.closePath();
    g.fillPath();

    g.fillStyle(0xcaa268, 1);
    g.beginPath();
    const infieldLeft = THIRD;
    const infieldRight = FIRST;
    const homeRight = new Phaser.Math.Vector2(HOME.x + 42, HOME.y - 18);
    const homeLeft = new Phaser.Math.Vector2(HOME.x - 42, HOME.y - 18);
    g.moveTo(homeLeft.x, homeLeft.y);
    g.lineTo(infieldLeft.x, infieldLeft.y);
    drawQuadratic(
      g,
      infieldLeft,
      new Phaser.Math.Vector2(480, 220),
      infieldRight,
    );
    g.lineTo(homeRight.x, homeRight.y);
    drawQuadratic(g, homeRight, new Phaser.Math.Vector2(480, 650), homeLeft);
    g.fillPath();

    g.lineStyle(5, 0xffffff, 0.95);
    g.strokePoints([HOME, THIRD, SECOND, FIRST, HOME], true);
    g.lineStyle(3, 0xffffff, 0.9);
    g.strokeLineShape(
      new Phaser.Geom.Line(HOME.x, HOME.y, LEFT_FOUL.x, LEFT_FOUL.y),
    );
    g.strokeLineShape(
      new Phaser.Geom.Line(HOME.x, HOME.y, RIGHT_FOUL.x, RIGHT_FOUL.y),
    );

    g.lineStyle(2, 0xffffff, 0.9);
    g.strokeRect(PLATE.x - 46, PLATE.y - 86, 92, 90);
    g.fillStyle(0xffffff, 0.1);
    g.fillRect(PLATE.x - 46, PLATE.y - 86, 92, 90);

    g.fillStyle(0xffffff, 1);
    this.drawBase(g, HOME.x, HOME.y - 4, 32, Math.PI / 4);
    this.drawBase(g, THIRD.x, THIRD.y, 28, Math.PI / 4);
    this.drawBase(g, SECOND.x, SECOND.y, 24, Math.PI / 4);
    this.drawBase(g, FIRST.x, FIRST.y, 28, Math.PI / 4);

    g.fillStyle(0xcaa268, 1);
    g.fillCircle(MOUND.x, MOUND.y, 38);
    g.fillStyle(0xffffff, 1);
    g.fillRect(MOUND.x - 12, MOUND.y - 4, 24, 8);

    this.drawPockets(g);
  }

  drawBase(g, x, y, size, rotation) {
    const half = size / 2;
    const points = [
      new Phaser.Math.Vector2(0, -half),
      new Phaser.Math.Vector2(half, 0),
      new Phaser.Math.Vector2(0, half),
      new Phaser.Math.Vector2(-half, 0),
    ].map((p) => p.rotate(rotation).add(new Phaser.Math.Vector2(x, y)));
    g.fillPoints(points, true);
  }

  drawPockets(g) {
    this.pockets.forEach((pocket, index) => {
      const a1 = pocket.center - pocket.width / 2;
      const a2 = pocket.center + pocket.width / 2;
      g.lineStyle(18, 0x151515, 1);
      g.beginPath();
      let first = true;
      for (let a = a1; a <= a2; a += 0.015) {
        const p = pointOnArc(a, ARC_RADIUS + 1);
        if (first) {
          g.moveTo(p.x, p.y);
          first = false;
        } else {
          g.lineTo(p.x, p.y);
        }
      }
      g.strokePath();
      g.lineStyle(3, 0xffe09a, 1);
      const c = pointOnArc(pocket.center, ARC_RADIUS + 28);
      g.strokeCircle(c.x, c.y, 18);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(c.x, c.y, 3);
      this.drawPocketLabel(index + 1, pocket.value, c.x, c.y - 42);
    });
  }

  drawPocketLabel(number, value, x, y) {
    const label = "P" + number + "  " + value;
    if (!this.pocketLabels) this.pocketLabels = [];
    if (!this.pocketLabels[number - 1]) {
      this.pocketLabels[number - 1] = this.add
        .text(x, y, label, {
          fontFamily: "Arial Black, Arial",
          fontSize: 14,
          color: "#ffffff",
          stroke: "#17351e",
          strokeThickness: 4,
        })
        .setOrigin(0.5);
    }
    this.pocketLabels[number - 1]
      .setPosition(x, y)
      .setText(label)
      .setVisible(true);
    for (let i = this.pockets.length; i < this.pocketLabels.length; i += 1)
      this.pocketLabels[i].setVisible(false);
  }

  drawPreview() {
    const g = this.previewLayer;
    g.clear();
    if (this.state !== "ready" && this.state !== "loading") return;

    const diff = this.difficulty();
    const targetX = HOME.x + (this.pitch ? this.pitch.targetOffset : 0);
    const uncertainty = (1 - diff.preview) * 70;
    g.lineStyle(2, 0xfff0a8, 0.35 + diff.preview * 0.45);
    g.beginPath();
    const pitchStart = new Phaser.Math.Vector2(MOUND.x, MOUND.y);
    const pitchControl = new Phaser.Math.Vector2(
      MOUND.x + (this.pitch ? this.pitch.xBreak : 0) * 0.35,
      500,
    );
    const pitchEnd = new Phaser.Math.Vector2(targetX, PLATE.y);
    g.moveTo(pitchStart.x, pitchStart.y);
    drawQuadratic(g, pitchStart, pitchControl, pitchEnd, 24);
    g.strokePath();
    g.lineStyle(2, 0xfff0a8, 0.55);
    g.strokeCircle(targetX, PLATE.y, 12 + uncertainty * 0.35);

    if (this.state === "loading") {
      const aimEnd = new Phaser.Math.Vector2(
        PLATE.x + Math.cos(this.aimAngle) * 260,
        PLATE.y + Math.sin(this.aimAngle) * 260,
      );
      g.lineStyle(3, 0xffd166, 0.55);
      g.strokeLineShape(
        new Phaser.Geom.Line(PLATE.x, PLATE.y, aimEnd.x, aimEnd.y),
      );
    }
  }

  drawActors() {
    const g = this.actorLayer;
    g.clear();

    let batAngle = BAT_REST_ANGLE;
    if (this.state === "loading") batAngle = BAT_LOAD_ANGLE;
    if (this.state === "swinging" || this.state === "flying") {
      batAngle = Phaser.Math.Linear(
        BAT_LOAD_ANGLE,
        BAT_FOLLOW_ANGLE,
        Math.min(this.swingProgress || 0, 1),
      );
    }

    this.drawBat(g, BAT_PIVOT, batAngle);

    if (this.state === "swinging" || this.state === "flying") {
      g.lineStyle(4, 0xffe8a8, 0.25);
      g.beginPath();
      for (let t = 0; t <= 1; t += 0.08) {
        const a = Phaser.Math.Linear(BAT_LOAD_ANGLE, BAT_FOLLOW_ANGLE, t);
        const p = new Phaser.Math.Vector2(
          BAT_PIVOT.x + Math.cos(a) * (BAT_LENGTH + 10),
          BAT_PIVOT.y + Math.sin(a) * (BAT_LENGTH + 10),
        );
        if (t === 0) g.moveTo(p.x, p.y);
        else g.lineTo(p.x, p.y);
      }
      g.strokePath();
    }

    if (this.ball) {
      g.fillStyle(0xffffff, 1);
      g.fillCircle(this.ball.x, this.ball.y, 9);
      g.lineStyle(2, 0xdd3333, 1);
      g.beginPath();
      g.arc(this.ball.x, this.ball.y, 6, -0.8, 0.8);
      g.strokePath();
    }
  }

  drawBat(g, pivot, angle) {
    const along = new Phaser.Math.Vector2(Math.cos(angle), Math.sin(angle));
    const across = new Phaser.Math.Vector2(-Math.sin(angle), Math.cos(angle));
    const point = (distance, width) =>
      pivot
        .clone()
        .add(along.clone().scale(distance))
        .add(across.clone().scale(width));

    const handle = [point(0, -3), point(34, -4), point(34, 4), point(0, 3)];
    const barrel = [
      point(30, -5),
      point(BAT_LENGTH - 10, -10),
      point(BAT_LENGTH, -8),
      point(BAT_LENGTH, 8),
      point(BAT_LENGTH - 10, 10),
      point(30, 5),
    ];
    const knob = pivot.clone().add(along.clone().scale(-4));
    const sweetSpot = pivot.clone().add(along.clone().scale(BAT_LENGTH - 8));

    g.fillStyle(0x4a2a12, 1);
    g.fillCircle(knob.x, knob.y, 6);
    g.fillStyle(0xb77935, 1);
    g.fillPoints(handle, true);
    g.fillStyle(0x8a4f22, 1);
    g.fillPoints(barrel, true);
    g.fillStyle(0xd99a4a, 0.75);
    g.fillEllipse(sweetSpot.x, sweetSpot.y, 12, 18);
    g.lineStyle(2, 0x3a2211, 1);
    g.strokePoints(barrel, true);
  }

  drawUi() {
    this.hud.setText(
      "Score: " +
        this.score +
        "   Inning: " +
        Math.min(this.inning, MAX_INNINGS) +
        "/" +
        MAX_INNINGS +
        "   Outs: " +
        this.outs +
        "/" +
        OUTS_PER_INNING +
        "   Strikes: " +
        this.strikes +
        "/3" +
        "\nPitch: " +
        this.pitchNumber +
        "/" +
        MAX_PITCHES +
        "   Difficulty: " +
        this.difficulty().name +
        "   Bank hits: " +
        this.wallHits,
    );
    this.help.setText(
      this.lastResult +
        "\nHold mouse/touch to load power and aim. Release to swing. R = new park. D = difficulty. Bank shots add +5 each, up to +20.",
    );

    this.uiLayer.clear();
    const meterX = W - 54;
    const meterY = 130;
    const meterH = 230;
    this.uiLayer.lineStyle(3, 0xffffff, 0.8);
    this.uiLayer.strokeRect(meterX, meterY, 22, meterH);
    this.uiLayer.fillStyle(0xffd166, 0.9);
    const fill = Phaser.Math.Clamp((this.power - 9) / 13, 0, 1) * meterH;
    this.uiLayer.fillRect(
      meterX + 3,
      meterY + meterH - fill + 3,
      16,
      Math.max(0, fill - 6),
    );
    this.uiLayer.fillStyle(0xffffff, 1);
    this.uiLayer.fillTriangle(
      meterX - 14,
      meterY + meterH - fill,
      meterX - 4,
      meterY + meterH - fill - 6,
      meterX - 4,
      meterY + meterH - fill + 6,
    );
  }

  playTone(frequency, duration, type, gain) {
    const soundContext = this.sound.context;
    if (!soundContext || !soundContext.createOscillator) return;
    const oscillator = soundContext.createOscillator();
    const volume = soundContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(gain, soundContext.currentTime);
    volume.gain.exponentialRampToValueAtTime(
      0.001,
      soundContext.currentTime + duration,
    );
    oscillator.connect(volume);
    volume.connect(soundContext.destination);
    oscillator.start();
    oscillator.stop(soundContext.currentTime + duration);
  }
}
