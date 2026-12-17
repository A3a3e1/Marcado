import { audio } from '../../engine/audio';
import {
  END_HOME_BTN,
  END_REPLAY_BTN,
  HomeHoldButton,
  drawEndDishButtons,
  hitTestCircle
} from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  drawMiniStar,
  drawModeCardBase,
  drawPastelBackdrop,
  drawRoundDots,
  drawSpriteContained
} from '../shared/gameUi';

type CmdMode = 'easy' | 'hard';
type Dir = 'up' | 'down' | 'left' | 'right';
type ScenePhase = 'mode_pick' | 'planning' | 'running' | 'celebrate';

interface Obstacle {
  col: number;
  row: number;
  kind: 'bush' | 'puddle';
}

interface LevelDef {
  cols: number;
  rows: number;
  start: { col: number; row: number };
  goal: { col: number; row: number };
  obstacles: Obstacle[];
  maxCmds: number;
}

const EASY_LEVELS: LevelDef[] = [
  {
    cols: 4,
    rows: 3,
    start: { col: 0, row: 1 },
    goal: { col: 3, row: 1 },
    obstacles: [
      { col: 1, row: 0, kind: 'puddle' },
      { col: 2, row: 2, kind: 'bush' }
    ],
    maxCmds: 5
  },
  {
    cols: 4,
    rows: 3,
    start: { col: 0, row: 2 },
    goal: { col: 3, row: 0 },
    obstacles: [
      { col: 1, row: 2, kind: 'bush' },
      { col: 2, row: 1, kind: 'puddle' }
    ],
    maxCmds: 6
  },
  {
    cols: 4,
    rows: 3,
    start: { col: 0, row: 0 },
    goal: { col: 3, row: 2 },
    obstacles: [
      { col: 1, row: 0, kind: 'puddle' },
      { col: 2, row: 1, kind: 'bush' }
    ],
    maxCmds: 6
  },
  {
    cols: 4,
    rows: 3,
    start: { col: 0, row: 1 },
    goal: { col: 3, row: 2 },
    obstacles: [
      { col: 1, row: 1, kind: 'bush' },
      { col: 1, row: 2, kind: 'puddle' }
    ],
    maxCmds: 7
  },
  {
    cols: 4,
    rows: 3,
    start: { col: 0, row: 2 },
    goal: { col: 3, row: 1 },
    obstacles: [
      { col: 0, row: 1, kind: 'puddle' },
      { col: 2, row: 2, kind: 'bush' }
    ],
    maxCmds: 6
  }
];

const HARD_LEVELS: LevelDef[] = [
  {
    cols: 5,
    rows: 3,
    start: { col: 0, row: 1 },
    goal: { col: 4, row: 1 },
    obstacles: [
      { col: 1, row: 1, kind: 'bush' },
      { col: 2, row: 1, kind: 'puddle' },
      { col: 3, row: 0, kind: 'bush' }
    ],
    maxCmds: 8
  },
  {
    cols: 5,
    rows: 3,
    start: { col: 0, row: 0 },
    goal: { col: 4, row: 2 },
    obstacles: [
      { col: 1, row: 0, kind: 'puddle' },
      { col: 1, row: 1, kind: 'bush' },
      { col: 3, row: 2, kind: 'puddle' }
    ],
    maxCmds: 8
  },
  {
    cols: 5,
    rows: 3,
    start: { col: 0, row: 2 },
    goal: { col: 4, row: 0 },
    obstacles: [
      { col: 0, row: 1, kind: 'bush' },
      { col: 2, row: 2, kind: 'puddle' },
      { col: 2, row: 1, kind: 'bush' },
      { col: 3, row: 2, kind: 'puddle' }
    ],
    maxCmds: 8
  },
  {
    cols: 5,
    rows: 3,
    start: { col: 0, row: 1 },
    goal: { col: 4, row: 2 },
    obstacles: [
      { col: 1, row: 1, kind: 'puddle' },
      { col: 2, row: 0, kind: 'bush' },
      { col: 3, row: 2, kind: 'puddle' }
    ],
    maxCmds: 8
  },
  {
    cols: 5,
    rows: 3,
    start: { col: 0, row: 0 },
    goal: { col: 4, row: 1 },
    obstacles: [
      { col: 1, row: 0, kind: 'bush' },
      { col: 2, row: 1, kind: 'puddle' },
      { col: 3, row: 0, kind: 'bush' },
      { col: 3, row: 2, kind: 'puddle' }
    ],
    maxCmds: 8
  }
];

const MODE_CARDS: { id: CmdMode; x: number; y: number; w: number; h: number; bg: string; border: string; stars: number }[] = [
  { id: 'easy', x: 410, y: 360, w: 390, h: 250, bg: '#EFF8FF', border: '#42A5F5', stars: 1 },
  { id: 'hard', x: 870, y: 360, w: 390, h: 250, bg: '#FFF7EA', border: '#FF9800', stars: 2 }
];

const DIR_BTNS: { dir: Dir; x: number; y: number; r: number; fill: string; stroke: string }[] = [
  { dir: 'left', x: 250, y: 545, r: 46, fill: '#AB47BC', stroke: '#7B1FA2' },
  { dir: 'up', x: 375, y: 545, r: 46, fill: '#42A5F5', stroke: '#1565C0' },
  { dir: 'down', x: 500, y: 545, r: 46, fill: '#FFA726', stroke: '#EF6C00' },
  { dir: 'right', x: 625, y: 545, r: 46, fill: '#26A69A', stroke: '#00695C' }
];

const GO_BTN = { x: 890, y: 545, r: 54 };
const CLEAR_BTN = { x: 1030, y: 545, r: 42 };

const CELL_SIZE = 94;
const GRID_TOP = 104;

function drawArrowGlyph(ctx: CanvasRenderingContext2D, dir: Dir, x: number, y: number, size: number, color = '#FFFFFF'): void {
  const angleMap: Record<Dir, number> = {
    right: 0,
    down: Math.PI * 0.5,
    left: Math.PI,
    up: -Math.PI * 0.5
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleMap[dir]);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, size * 0.24);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.45, 0);
  ctx.lineTo(size * 0.4, 0);
  ctx.moveTo(size * 0.08, -size * 0.36);
  ctx.lineTo(size * 0.45, 0);
  ctx.lineTo(size * 0.08, size * 0.36);
  ctx.stroke();
  ctx.restore();
}

export function drawRobotCommandsIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);
  drawSpriteContained(ctx, 'robot-helper', -20, 4, 68, 72);
  drawArrowGlyph(ctx, 'right', 20, -18, 22, '#42A5F5');
  drawMiniStar(ctx, 40, 14, 16);
  ctx.restore();
}

export class RobotCommandsScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: CmdMode = 'easy';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private roundIndex = 0;
  private modePress: Record<CmdMode, number> = { easy: 0, hard: 0 };

  private level: LevelDef = EASY_LEVELS[0];
  private commands: Dir[] = [];
  private failedCmdIdx: number | null = null;

  // Running animation state
  private runStepIdx = 0;
  private runStepTimer = 0;
  private robotCol = 0;
  private robotRow = 0;
  private fromCol = 0;
  private fromRow = 0;
  private toCol = 0;
  private toRow = 0;
  private bumpTimer = 0;
  private winTimer = 0;

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onBack: () => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onBack = onBack;
    this.homeButton = new HomeHoldButton(() => {
      this.homeButton.reset();
      if (this.phase === 'mode_pick') this.onBack();
      else this.enterModePick();
    });
  }

  public enter(): void {
    this.time = 0;
    this.enterModePick();
  }

  private enterModePick(): void {
    this.phase = 'mode_pick';
    this.homeButton.reset();
    this.particles.clear();
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: MODE_CARDS[0].x, y1: MODE_CARDS[0].y });
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private getLevels(): LevelDef[] {
    return this.mode === 'easy' ? EASY_LEVELS : HARD_LEVELS;
  }

  private startMode(selected: CmdMode): void {
    this.mode = selected;
    this.roundIndex = 0;
    this.particles.clear();
    this.setupRound();
  }

  private setupRound(): void {
    const levels = this.getLevels();
    this.level = levels[this.roundIndex];
    this.phase = 'planning';
    this.commands = [];
    this.failedCmdIdx = null;
    this.robotCol = this.level.start.col;
    this.robotRow = this.level.start.row;
    this.fromCol = this.robotCol;
    this.fromRow = this.robotRow;
    this.toCol = this.robotCol;
    this.toRow = this.robotRow;
    this.bumpTimer = 0;
    this.winTimer = 0;

    if (this.roundIndex === 0) {
      this.hint.setEnabled(true);
      this.hint.setConfig({ mode: 'tap', x1: DIR_BTNS[3].x, y1: DIR_BTNS[3].y });
    }
  }

  private getGridLeft(): number {
    return VIRTUAL_WIDTH * 0.5 - (this.level.cols * CELL_SIZE) * 0.5;
  }

  private cellCenter(col: number, row: number): { x: number; y: number } {
    return {
      x: this.getGridLeft() + (col + 0.5) * CELL_SIZE,
      y: GRID_TOP + (row + 0.5) * CELL_SIZE
    };
  }

  private startExecution(): void {
    if (this.commands.length === 0 || this.phase !== 'planning') return;
    this.phase = 'running';
    this.failedCmdIdx = null;
    this.runStepIdx = 0;
    this.runStepTimer = 0;
    this.bumpTimer = 0;
    this.winTimer = 0;
    this.robotCol = this.level.start.col;
    this.robotRow = this.level.start.row;
    this.prepareStep(0);
    audio.playPop(1.15);
  }

  private prepareStep(idx: number): void {
    if (idx >= this.commands.length) {
      // Ran out of commands before goal
      this.failedCmdIdx = Math.max(0, this.commands.length - 1);
      this.bumpTimer = 0.75;
      audio.playBubble();
      return;
    }

    const dir = this.commands[idx];
    const delta: Record<Dir, { dc: number; dr: number }> = {
      up: { dc: 0, dr: -1 },
      down: { dc: 0, dr: 1 },
      left: { dc: -1, dr: 0 },
      right: { dc: 1, dr: 0 }
    };
    const nextCol = this.robotCol + delta[dir].dc;
    const nextRow = this.robotRow + delta[dir].dr;

    const outOfBounds =
      nextCol < 0 || nextCol >= this.level.cols || nextRow < 0 || nextRow >= this.level.rows;
    const hitObstacle = this.level.obstacles.some(
      (o) => o.col === nextCol && o.row === nextRow
    );

    if (outOfBounds || hitObstacle) {
      this.failedCmdIdx = idx;
      this.bumpTimer = 0.75;
      audio.playBubble();
      const c = this.cellCenter(this.robotCol, this.robotRow);
      this.particles.burst(c.x, c.y - 20, 8, ['#FF8A65', '#CFD8DC'], { shape: 'circle', minSize: 5, maxSize: 9 });
      return;
    }

    this.fromCol = this.robotCol;
    this.fromRow = this.robotRow;
    this.toCol = nextCol;
    this.toRow = nextRow;
    this.runStepTimer = 0;
    audio.playPop(1.0 + idx * 0.05);
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as CmdMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }

    if (this.phase !== 'running') return;

    if (this.winTimer > 0) {
      this.winTimer -= dt;
      if (this.winTimer <= 0) {
        this.roundIndex++;
        if (this.roundIndex < this.getLevels().length) {
          this.setupRound();
        } else {
          this.phase = 'celebrate';
          this.hint.setConfig(null);
          audio.playFanfare();
          this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 74);
        }
      }
      return;
    }

    if (this.bumpTimer > 0) {
      this.bumpTimer -= dt;
      if (this.bumpTimer <= 0) {
        this.phase = 'planning';
        this.robotCol = this.level.start.col;
        this.robotRow = this.level.start.row;
        this.fromCol = this.robotCol;
        this.fromRow = this.robotRow;
        this.toCol = this.robotCol;
        this.toRow = this.robotRow;
      }
      return;
    }

    this.runStepTimer += dt;
    const stepDur = 0.36;
    if (this.runStepTimer >= stepDur) {
      this.robotCol = this.toCol;
      this.robotRow = this.toRow;
      this.fromCol = this.robotCol;
      this.fromRow = this.robotRow;

      if (this.robotCol === this.level.goal.col && this.robotRow === this.level.goal.row) {
        this.winTimer = 0.95;
        audio.playDing();
        audio.playChirp(1.15);
        const gp = this.cellCenter(this.level.goal.col, this.level.goal.row);
        this.particles.confetti(gp.x, gp.y, 38);
        return;
      }

      this.runStepIdx++;
      this.prepareStep(this.runStepIdx);
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'mode_pick') {
      for (const c of MODE_CARDS) {
        if (Math.abs(p.x - c.x) <= c.w * 0.5 && Math.abs(p.y - c.y) <= c.h * 0.5) {
          this.modePress[c.id] = 1;
          audio.playPop(1.2);
          this.startMode(c.id);
          return;
        }
      }
      return;
    }

    if (this.phase === 'celebrate') {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y)) {
        audio.playPop(1.2);
        this.startMode(this.mode);
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y)) {
        audio.playPop(1.0);
        this.enterModePick();
      }
      return;
    }

    if (this.phase !== 'planning') return;

    // Queue chips: tapping a queued arrow removes it
    const slotW = 64;
    const gap = 10;
    const totalW = this.level.maxCmds * slotW + (this.level.maxCmds - 1) * gap;
    const startX = VIRTUAL_WIDTH * 0.5 - totalW * 0.5;
    for (let i = 0; i < this.commands.length; i++) {
      const sx = startX + i * (slotW + gap) + slotW * 0.5;
      if (Math.abs(p.x - sx) <= slotW * 0.52 && Math.abs(p.y - 436) <= 34) {
        this.commands.splice(i, 1);
        this.failedCmdIdx = null;
        audio.playPop(0.85);
        return;
      }
    }

    // Direction buttons
    for (const btn of DIR_BTNS) {
      if (hitTestCircle(btn, p.x, p.y, 10)) {
        if (this.commands.length < this.level.maxCmds) {
          this.commands.push(btn.dir);
          this.failedCmdIdx = null;
          this.hint.setConfig(null);
          audio.playPop(1.1);
        } else {
          audio.playBubble();
        }
        return;
      }
    }

    // Play / Run button
    if (this.commands.length > 0 && hitTestCircle(GO_BTN, p.x, p.y, 12)) {
      this.startExecution();
      return;
    }

    // Clear button
    if (this.commands.length > 0 && hitTestCircle(CLEAR_BTN, p.x, p.y, 10)) {
      this.commands = [];
      this.failedCmdIdx = null;
      audio.playPop(0.8);
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#CBEBFF',
      skyBottom: '#F2FAFF',
      hillColor: '#AED581',
      groundTop: '#9CCC65',
      groundBottom: '#7CB342'
    }, 430);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.2 + i) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x, c.y - 8 + bob);
        drawSpriteContained(ctx, 'robot-helper', -78, 0, 96, 102);
        drawArrowGlyph(ctx, 'right', -8, 0, 34, c.border);
        if (c.id === 'hard') {
          drawArrowGlyph(ctx, 'up', 38, 0, 34, '#66BB6A');
          drawMiniStar(ctx, 92, 0, 24);
        } else {
          drawMiniStar(ctx, 56, 0, 26);
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    const totalRounds = this.getLevels().length;
    drawRoundDots(ctx, this.phase === 'celebrate' ? totalRounds : this.roundIndex, totalRounds, 44);

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawRobotCommandsIcon);
      this.homeButton.render(ctx);
      return;
    }

    // Grid board
    const gridLeft = this.getGridLeft();
    const gridW = this.level.cols * CELL_SIZE;
    const gridH = this.level.rows * CELL_SIZE;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.strokeStyle = '#90CAF9';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(gridLeft - 12, GRID_TOP - 12, gridW + 24, gridH + 24, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const pos = this.cellCenter(c, r);
        const isStart = c === this.level.start.col && r === this.level.start.row;
        const isGoal = c === this.level.goal.col && r === this.level.goal.row;
        ctx.save();
        ctx.fillStyle = isStart ? '#E3F2FD' : isGoal ? '#FFF9C4' : (r + c) % 2 === 0 ? '#F1F8E9' : '#FFFFFF';
        ctx.strokeStyle = '#CFD8DC';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(pos.x - CELL_SIZE * 0.45, pos.y - CELL_SIZE * 0.45, CELL_SIZE * 0.9, CELL_SIZE * 0.9, 14);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Obstacles
    for (const obs of this.level.obstacles) {
      const pos = this.cellCenter(obs.col, obs.row);
      drawSpriteContained(ctx, obs.kind === 'bush' ? 'spot-bush' : 'prop-puddle', pos.x, pos.y, 76, 76);
    }

    // Pulsing goal star
    const gp = this.cellCenter(this.level.goal.col, this.level.goal.row);
    const starScale = 1 + Math.sin(this.time * 4.5) * 0.1;
    ctx.save();
    ctx.translate(gp.x, gp.y);
    ctx.scale(starScale, starScale);
    drawMiniStar(ctx, 0, 0, 30);
    ctx.restore();

    // Robot sprite position
    let rCol = this.robotCol;
    let rRow = this.robotRow;
    let hop = 0;
    let wobble = 0;
    if (this.phase === 'running' && this.bumpTimer <= 0 && this.winTimer <= 0) {
      const t = Math.min(1, this.runStepTimer / 0.36);
      rCol = this.fromCol + (this.toCol - this.fromCol) * t;
      rRow = this.fromRow + (this.toRow - this.fromRow) * t;
      hop = Math.sin(t * Math.PI) * 16;
    } else if (this.bumpTimer > 0) {
      wobble = Math.sin(this.bumpTimer * Math.PI * 8) * 0.2;
    }
    const rp = this.cellCenter(rCol, rRow);
    ctx.save();
    ctx.translate(rp.x, rp.y - hop);
    ctx.rotate(wobble);
    drawSpriteContained(ctx, 'robot-helper', 0, 0, 78, 82);
    ctx.restore();

    // Command queue bar
    const slotW = 64;
    const gap = 10;
    const totalW = this.level.maxCmds * slotW + (this.level.maxCmds - 1) * gap;
    const startX = VIRTUAL_WIDTH * 0.5 - totalW * 0.5;
    for (let i = 0; i < this.level.maxCmds; i++) {
      const sx = startX + i * (slotW + gap) + slotW * 0.5;
      const cmd = this.commands[i];
      const isActive = this.phase === 'running' && this.runStepIdx === i && this.bumpTimer <= 0;
      const isFailed = this.failedCmdIdx === i;
      const dirDef = cmd ? DIR_BTNS.find((b) => b.dir === cmd) : null;

      ctx.save();
      ctx.fillStyle = isFailed
        ? '#FFCDD2'
        : dirDef
          ? dirDef.fill
          : 'rgba(255, 255, 255, 0.78)';
      ctx.strokeStyle = isActive ? '#FFD54F' : isFailed ? '#E53935' : dirDef ? dirDef.stroke : '#B0BEC5';
      ctx.lineWidth = isActive ? 5 : 3;
      ctx.beginPath();
      ctx.roundRect(sx - slotW * 0.5, 436 - 30, slotW, 60, 14);
      ctx.fill();
      ctx.stroke();

      if (cmd) {
        drawArrowGlyph(ctx, cmd, sx, 436, 26, isFailed ? '#B71C1C' : '#FFFFFF');
      }
      ctx.restore();
    }

    // Bottom direction buttons
    for (const btn of DIR_BTNS) {
      ctx.save();
      ctx.fillStyle = 'rgba(40, 50, 70, 0.18)';
      ctx.beginPath();
      ctx.arc(btn.x, btn.y + 6, btn.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = btn.fill;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(btn.x, btn.y, btn.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawArrowGlyph(ctx, btn.dir, btn.x, btn.y, 34, '#FFFFFF');
      ctx.restore();
    }

    // Play / Go button
    const canGo = this.commands.length > 0 && this.phase === 'planning';
    const goScale = canGo ? 1 + Math.sin(this.time * 4.5) * 0.05 : 0.95;
    ctx.save();
    ctx.translate(GO_BTN.x, GO_BTN.y);
    ctx.scale(goScale, goScale);
    ctx.fillStyle = canGo ? '#58B957' : '#B0BEC5';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, GO_BTN.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.lineTo(22, 0);
    ctx.lineTo(-14, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Clear button
    ctx.save();
    ctx.fillStyle = this.commands.length > 0 && this.phase === 'planning' ? '#FF7043' : '#CFD8DC';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(CLEAR_BTN.x, CLEAR_BTN.y, CLEAR_BTN.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13 + CLEAR_BTN.x, -13 + CLEAR_BTN.y);
    ctx.lineTo(13 + CLEAR_BTN.x, 13 + CLEAR_BTN.y);
    ctx.moveTo(13 + CLEAR_BTN.x, -13 + CLEAR_BTN.y);
    ctx.lineTo(-13 + CLEAR_BTN.x, 13 + CLEAR_BTN.y);
    ctx.stroke();
    ctx.restore();

    this.homeButton.render(ctx);
  }
}
