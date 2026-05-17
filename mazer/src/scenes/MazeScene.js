import { generateMaze, openDirsAt, bfsDistances, DIR } from '../maze.js';
import { effectiveIntelligence, effectiveObedience, castSmart, castObey } from '../birds.js';

const COLS = 15;
const ROWS = 11;
const CELL = 40;
const WALL = 3;
const MAZE_X = 24;
const MAZE_Y = 80;
const MAX_STEPS = 180;
const TICK_MS = 380; // autonomous flight tempo

export default class MazeScene extends Phaser.Scene {
  constructor() {
    super('Maze');
  }

  create() {
    this.maze = generateMaze(COLS, ROWS);
    this.distToExit = bfsDistances(this.maze, this.maze.exit.x, this.maze.exit.y);

    this.flock = this.registry.get('flock');
    this.potion = this.registry.get('potion');
    this.activeIdx = 0;
    this.steps = 0;
    this.posX = this.maze.entrance.x;
    this.posY = this.maze.entrance.y;
    this.visited = new Set([this.cellKey(this.posX, this.posY)]);
    this.queuedCmd = null; // direction the player is nudging toward
    this.paused = true;    // start paused so the player can read the situation
    this.message = 'Press Space to begin. Tap arrows to nudge.';
    this.messageUntil = 0;

    this.drawBackground();
    this.drawMaze();
    this.drawSidebar();
    this.drawTopBar();
    this.drawAvatar();
    this.drawCommandIndicator();
    this.drawMessageBar();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.input.keyboard.on('keydown-SPACE', () => this.togglePause());
    for (let i = 1; i <= this.flock.length; i++) {
      this.input.keyboard.on(`keydown-${i === 10 ? 'ZERO' : ['ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE'][i - 1]}`,
        () => this.setActive(i - 1));
    }
    this.input.keyboard.on('keydown-S', () => this.tryCastSmart());
    this.input.keyboard.on('keydown-O', () => this.tryCastObey());

    this.tickTimer = this.time.addEvent({
      delay: TICK_MS,
      callback: this.autoTick,
      callbackScope: this,
      loop: true,
    });
  }

  update(time) {
    if (this.gameOver) return;

    // Held arrow keys keep the queued command refreshed.
    let dir = null;
    if (this.cursors.up.isDown) dir = DIR.N;
    else if (this.cursors.down.isDown) dir = DIR.S;
    else if (this.cursors.left.isDown) dir = DIR.W;
    else if (this.cursors.right.isDown) dir = DIR.E;
    if (dir) this.queuedCmd = dir;

    this.refreshCommandIndicator();

    if (this.messageText && time > this.messageUntil && this.message !== '') {
      this.message = '';
      this.messageText.setText('');
    }
  }

  autoTick() {
    if (this.gameOver || this.paused) return;
    const cmd = this.queuedCmd;
    this.queuedCmd = null; // consumed whether obeyed or not
    this.tick(cmd);
  }

  togglePause() {
    if (this.gameOver) return;
    this.paused = !this.paused;
    this.flashMessage(this.paused ? 'Paused.' : 'The flock continues.', 1200);
    this.refreshTopBar();
  }

  // Single game tick: bird tries to move based on player command (or autonomously).
  tick(commandedDir) {
    if (this.gameOver) return;

    const bird = this.flock[this.activeIdx];
    const open = openDirsAt(this.maze, this.posX, this.posY);
    if (open.length === 0) return;

    const intel = effectiveIntelligence(bird);
    const obey = effectiveObedience(bird);

    let chosen = null;
    let resisted = false;

    if (commandedDir) {
      if (Math.random() < obey) {
        // obeys; if commanded direction is open, go that way
        if (open.includes(commandedDir)) chosen = commandedDir;
        else chosen = this.weightedAuto(open, intel); // confused, falls to auto
      } else {
        resisted = true;
        chosen = this.weightedAuto(open, intel);
      }
    } else {
      chosen = this.weightedAuto(open, intel);
    }

    if (!chosen) return;

    this.posX += chosen.dx;
    this.posY += chosen.dy;
    this.steps += 1;
    this.visited.add(this.cellKey(this.posX, this.posY));

    this.refreshOverlay();
    this.refreshTopBar();

    if (resisted) this.flashMessage(`${bird.name} ignored you.`, 1200);

    if (this.posX === this.maze.exit.x && this.posY === this.maze.exit.y) {
      this.endGame(true);
    } else if (this.steps >= MAX_STEPS) {
      this.endGame(false);
    }
  }

  // Pick an open direction biased by intelligence toward cells closer to the exit.
  weightedAuto(open, intel) {
    const here = this.distToExit[this.posY][this.posX];
    const weights = open.map((d) => {
      const nx = this.posX + d.dx;
      const ny = this.posY + d.dy;
      const there = this.distToExit[ny][nx];
      const delta = here - there; // +1 if step closer to exit, -1 if farther
      return Math.max(0.05, 1 + intel * delta * 2.5);
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < open.length; i++) {
      r -= weights[i];
      if (r <= 0) return open[i];
    }
    return open[open.length - 1];
  }

  setActive(i) {
    if (i < 0 || i >= this.flock.length) return;
    this.activeIdx = i;
    this.refreshSidebar();
    this.refreshAvatar();
    this.flashMessage(`${this.flock[i].name} takes the lead.`, 1200);
  }

  tryCastSmart() {
    if (this.gameOver) return;
    if (this.potion <= 0) return this.flashMessage('No potion left.', 1200);
    const bird = this.flock[this.activeIdx];
    castSmart(bird);
    this.potion -= 1;
    this.flashMessage(`${bird.name} feels sharper.`, 1500);
    this.refreshSidebar();
    this.refreshTopBar();
  }

  tryCastObey() {
    if (this.gameOver) return;
    if (this.potion <= 0) return this.flashMessage('No potion left.', 1200);
    const bird = this.flock[this.activeIdx];
    const landed = castObey(bird);
    this.potion -= 1;
    if (landed) this.flashMessage(`${bird.name} bows to your will.`, 1500);
    else this.flashMessage(`${bird.name} resists the spell.`, 1500);
    this.refreshSidebar();
    this.refreshTopBar();
  }

  endGame(won) {
    this.gameOver = true;
    this.scene.start('End', { won, steps: this.steps, flock: this.flock });
  }

  // ---- Rendering ----

  drawBackground() {
    const { width, height } = this.scale;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0d1020, 0x0d1020, 0x1a1a3a, 0x1a1a3a, 1);
    bg.fillRect(0, 0, width, height);
  }

  drawTopBar() {
    this.topBarText = this.add.text(MAZE_X, 30, '', {
      fontFamily: 'Georgia',
      fontSize: '16px',
      color: '#cfc6e8',
    });
    this.refreshTopBar();
  }

  refreshTopBar() {
    const bird = this.flock[this.activeIdx];
    const flag = this.paused ? '⏸ Paused' : '▶ Flying';
    this.topBarText.setText(
      `${flag}    Steps: ${this.steps}/${MAX_STEPS}    Potion: ${this.potion}    Leading: ${bird.name}`
    );
  }

  drawMaze() {
    const g = this.add.graphics();
    g.lineStyle(WALL, 0x6a5fa0, 1);

    // Cell backgrounds (subtle)
    g.fillStyle(0x14152a, 1);
    g.fillRect(MAZE_X, MAZE_Y, COLS * CELL, ROWS * CELL);

    // Walls
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = this.maze.cells[y][x];
        const px = MAZE_X + x * CELL;
        const py = MAZE_Y + y * CELL;
        if (!cell.n) {
          g.lineBetween(px, py, px + CELL, py);
        }
        if (!cell.w) {
          g.lineBetween(px, py, px, py + CELL);
        }
        if (y === ROWS - 1 && !cell.s) {
          g.lineBetween(px, py + CELL, px + CELL, py + CELL);
        }
        if (x === COLS - 1 && !cell.e) {
          g.lineBetween(px + CELL, py, px + CELL, py + CELL);
        }
      }
    }

    // Exit marker
    const ex = MAZE_X + this.maze.exit.x * CELL + CELL / 2;
    const ey = MAZE_Y + this.maze.exit.y * CELL + CELL / 2;
    const exitGlow = this.add.circle(ex, ey, CELL * 0.35, 0xffd166, 0.5);
    this.tweens.add({
      targets: exitGlow,
      alpha: 0.15,
      scale: 1.2,
      duration: 1100,
      yoyo: true,
      repeat: -1,
    });
    this.add.star(ex, ey, 5, 5, 11, 0xffd166);

    // Entrance marker (subtle)
    const sx = MAZE_X + this.maze.entrance.x * CELL + CELL / 2;
    const sy = MAZE_Y + this.maze.entrance.y * CELL + CELL / 2;
    this.add.circle(sx, sy, CELL * 0.18, 0x4a2d80, 0.6);

    this.overlayG = this.add.graphics();
    this.refreshOverlay();
  }

  refreshOverlay() {
    this.overlayG.clear();
    // Visited cells
    this.overlayG.fillStyle(0x4a2d80, 0.18);
    for (const key of this.visited) {
      const [x, y] = key.split(',').map(Number);
      this.overlayG.fillRect(MAZE_X + x * CELL + 2, MAZE_Y + y * CELL + 2, CELL - 4, CELL - 4);
    }
    // Update avatar
    if (this.avatar) this.refreshAvatar();
  }

  drawAvatar() {
    this.avatar = this.add.container(0, 0);
    const bird = this.add.triangle(0, -2, 0, -8, -10, 8, 10, 8, this.flock[this.activeIdx].color);
    bird.setStrokeStyle(2, 0x1a0a3d);
    // Tiny wizard hat over the bird, to remind player Andrei is along for the ride
    const hat = this.add.triangle(0, -14, 0, -10, -7, 4, 7, 4, 0x2d1a5a);
    hat.setStrokeStyle(1, 0x1a0a3d);
    this.avatar.add([bird, hat]);
    this.refreshAvatar();
  }

  refreshAvatar() {
    const cx = MAZE_X + this.posX * CELL + CELL / 2;
    const cy = MAZE_Y + this.posY * CELL + CELL / 2;
    this.avatar.setPosition(cx, cy);
    // Recolor body to active bird
    const bird = this.flock[this.activeIdx];
    const triangle = this.avatar.list[0];
    triangle.setFillStyle(bird.color);
  }

  drawCommandIndicator() {
    // A small chevron in the cell, pointing toward the queued direction.
    this.cmdArrow = this.add.triangle(0, 0, 0, -8, -7, 6, 7, 6, 0xffd166, 0.85);
    this.cmdArrow.setStrokeStyle(1, 0x1a0a3d);
    this.cmdArrow.setVisible(false);
  }

  refreshCommandIndicator() {
    if (!this.cmdArrow) return;
    if (!this.queuedCmd) {
      this.cmdArrow.setVisible(false);
      return;
    }
    const cx = MAZE_X + this.posX * CELL + CELL / 2;
    const cy = MAZE_Y + this.posY * CELL + CELL / 2;
    const offset = 14;
    let rot = 0;
    if (this.queuedCmd === DIR.N) { this.cmdArrow.setPosition(cx, cy - offset); rot = 0; }
    else if (this.queuedCmd === DIR.S) { this.cmdArrow.setPosition(cx, cy + offset); rot = Math.PI; }
    else if (this.queuedCmd === DIR.W) { this.cmdArrow.setPosition(cx - offset, cy); rot = -Math.PI / 2; }
    else if (this.queuedCmd === DIR.E) { this.cmdArrow.setPosition(cx + offset, cy); rot = Math.PI / 2; }
    this.cmdArrow.setRotation(rot);
    this.cmdArrow.setVisible(true);
  }

  drawSidebar() {
    const sx = MAZE_X + COLS * CELL + 22;
    const sy = MAZE_Y;
    const w = this.scale.width - sx - 16;

    this.add.text(sx, sy - 28, 'Flock', {
      fontFamily: 'Georgia',
      fontSize: '18px',
      color: '#f5e1a4',
    });

    this.cardObjs = [];
    this.flock.forEach((bird, i) => {
      const cy = sy + i * 78;
      const card = this.add.rectangle(sx, cy, w, 70, 0x1a1530, 0.9).setOrigin(0, 0);
      card.setStrokeStyle(2, 0x4a2d80);
      card.setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => this.setActive(i));

      const icon = this.add.triangle(sx + 16, cy + 20, 0, -8, -10, 8, 10, 8, bird.color);
      icon.setStrokeStyle(2, 0x1a0a3d);

      const name = this.add.text(sx + 36, cy + 6, `${i + 1}. ${bird.name}`, {
        fontFamily: 'Georgia',
        fontSize: '14px',
        color: '#f5e1a4',
        fontStyle: 'bold',
      });

      const vibe = this.add.text(sx + 36, cy + 24, bird.vibe, {
        fontFamily: 'Georgia',
        fontSize: '11px',
        color: '#cfc6e8',
        fontStyle: 'italic',
        wordWrap: { width: w - 60 },
      });

      const buffs = this.add.text(sx + 36, cy + 50, '', {
        fontFamily: 'Georgia',
        fontSize: '11px',
        color: '#9bd1ff',
      });

      this.cardObjs.push({ card, name, vibe, buffs });
    });

    // Spell buttons
    const btnY = sy + this.flock.length * 78 + 12;
    this.smartBtn = this.makeButton(sx, btnY, w / 2 - 4, 40, 'Smarter (S)', () => this.tryCastSmart(), 0x9bd1ff);
    this.obeyBtn = this.makeButton(sx + w / 2 + 4, btnY, w / 2 - 4, 40, 'Obey (O)', () => this.tryCastObey(), 0xffb86c);

    this.add.text(sx, btnY + 56,
      'Birds fly on their own.\n↑ ↓ ← → tap to nudge (it may resist).\nSpace = pause / unpause.\nClick a card or 1–5 to switch.', {
      fontFamily: 'Georgia',
      fontSize: '11px',
      color: '#9b87d6',
      lineSpacing: 4,
    });

    this.refreshSidebar();
  }

  makeButton(x, y, w, h, label, onClick, color) {
    const c = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, w, h, color, 1).setOrigin(0, 0);
    bg.setStrokeStyle(2, 0x1a0a3d);
    const txt = this.add.text(w / 2, h / 2, label, {
      fontFamily: 'Georgia',
      fontSize: '14px',
      color: '#1a0a3d',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    c.add([bg, txt]);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(Phaser.Display.Color.IntegerToColor(color).lighten(15).color));
    bg.on('pointerout', () => bg.setFillStyle(color));
    bg.on('pointerdown', () => {
      this.tweens.add({ targets: c, scale: 0.95, duration: 80, yoyo: true });
      onClick();
    });
    return c;
  }

  refreshSidebar() {
    this.cardObjs.forEach((obj, i) => {
      const isActive = i === this.activeIdx;
      obj.card.setStrokeStyle(isActive ? 3 : 2, isActive ? 0xffd166 : 0x4a2d80);
      obj.card.setFillStyle(isActive ? 0x2a1f50 : 0x1a1530, isActive ? 0.95 : 0.9);
      const bird = this.flock[i];
      const parts = [];
      if (bird.smartBoosts > 0) parts.push(`Smart x${bird.smartBoosts}`);
      if (bird.obeyBoosts > 0) parts.push(`Obey x${bird.obeyBoosts}`);
      obj.buffs.setText(parts.join('  '));
    });
  }

  drawMessageBar() {
    const y = MAZE_Y + ROWS * CELL + 18;
    this.messageText = this.add.text(MAZE_X, y, this.message, {
      fontFamily: 'Georgia',
      fontSize: '14px',
      color: '#f5e1a4',
      fontStyle: 'italic',
    });
  }

  flashMessage(text, ms) {
    this.message = text;
    this.messageUntil = this.time.now + ms;
    if (this.messageText) this.messageText.setText(text);
  }

  cellKey(x, y) {
    return `${x},${y}`;
  }
}
