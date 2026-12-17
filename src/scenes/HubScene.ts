import { drawPizzaIcon } from '../dishes/pizza/pizzaRenderer';
import { audio } from '../engine/audio';
import { drawKitchenBackground, hitTestCircle } from '../engine/drawing';
import { IdleHint } from '../engine/hint';
import { PointerState } from '../engine/input';
import { ParticleSystem } from '../engine/particles';
import { Scene } from '../engine/scene';
import { getSprite, SpriteKey } from '../engine/sprites';
import { Viewport } from '../engine/viewport';
import { drawAssociationsIcon } from '../games/associations/AssociationsScene';
import { drawBalloonIcon } from '../games/balloons/BalloonPopScene';
import { drawBuilderIcon } from '../games/builder/RoadBuilderScene';
import { drawVehicle } from '../games/carwash/carWashRenderer';
import { drawCountingIcon } from '../games/counting/CountingScene';
import { drawHideSeekIcon } from '../games/hideandseek/HideAndSeekScene';
import { drawMemoryIcon } from '../games/memory/MemoryScene';
import { drawMusicIcon } from '../games/music/MusicRoomScene';
import { drawPatternIcon } from '../games/patterns/PatternScene';
import { drawPuzzleIcon } from '../games/puzzles/PuzzleScene';
import { drawRobotCheckIcon } from '../games/robotcheck/RobotCheckScene';
import { drawRobotCommandsIcon } from '../games/robotcommands/RobotCommandsScene';
import { drawSortingIcon } from '../games/sorting/SortingTrainScene';
import { drawTracingIcon } from '../games/tracing/TracingScene';

export type MiniGameId =
  | 'kitchen'
  | 'carwash'
  | 'hideandseek'
  | 'balloons'
  | 'puzzles'
  | 'music'
  | 'sorting'
  | 'associations'
  | 'memory'
  | 'builder'
  | 'counting'
  | 'patterns'
  | 'tracing'
  | 'robot_commands'
  | 'robot_check';

interface GameCard {
  id: MiniGameId;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
  press: number;
}

interface CardSpec {
  id: MiniGameId;
  bg: string;
  border: string;
}

const ALL_SPECS: CardSpec[] = [
  { id: 'kitchen', bg: '#FFF8EC', border: '#FF7B54' },
  { id: 'carwash', bg: '#EFF8FF', border: '#42A5F5' },
  { id: 'hideandseek', bg: '#F1FAED', border: '#66BB6A' },
  { id: 'balloons', bg: '#F2FAFF', border: '#AB7BFF' },
  { id: 'puzzles', bg: '#FFF6EA', border: '#FFB300' },
  { id: 'music', bg: '#FDF2F8', border: '#EC4899' },
  { id: 'sorting', bg: '#FFF4F3', border: '#EF5350' },
  { id: 'associations', bg: '#FFF8EB', border: '#FF9800' },
  { id: 'memory', bg: '#EFF3FF', border: '#5C6BC0' },
  { id: 'builder', bg: '#EFF8FF', border: '#29B6F6' },
  { id: 'counting', bg: '#F2FAED', border: '#43A047' },
  { id: 'patterns', bg: '#FFF2F6', border: '#F06292' },
  { id: 'tracing', bg: '#E8FAFC', border: '#00ACC1' },
  { id: 'robot_commands', bg: '#EFF6FF', border: '#1E88E5' },
  { id: 'robot_check', bg: '#F3EEFF', border: '#7E57C2' }
];

const PAGE_COUNT = 2;
const LEFT_ARROW_BTN = { x: 58, y: 335, r: 40 };
const RIGHT_ARROW_BTN = { x: 1222, y: 335, r: 40 };
const PAGE_DOTS = [
  { x: 616, y: 592, r: 14 },
  { x: 664, y: 592, r: 14 }
];

export class HubScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onSelectGame: (game: MiniGameId) => void;

  private time = 0;
  private currentPage = 0;
  private cards: GameCard[] = [];
  private pointerDownPos: { x: number; y: number } | null = null;
  private pressedCardId: MiniGameId | null = null;

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onSelectGame: (game: MiniGameId) => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onSelectGame = onSelectGame;
  }

  public enter(): void {
    this.time = 0;
    this.particles.clear();
    this.pointerDownPos = null;
    this.pressedCardId = null;
    this.buildPageCards();
  }

  private buildPageCards(): void {
    if (this.currentPage === 0) {
      const specs = ALL_SPECS.slice(0, 8);
      const cols = [235, 505, 775, 1045];
      const rows = [215, 445];
      this.cards = specs.map((spec, idx) => ({
        id: spec.id,
        x: cols[idx % 4],
        y: rows[Math.floor(idx / 4)],
        w: 232,
        h: 198,
        bg: spec.bg,
        border: spec.border,
        press: 0
      }));
    } else {
      const specs = ALL_SPECS.slice(8);
      const positions = [
        { x: 235, y: 215 },
        { x: 505, y: 215 },
        { x: 775, y: 215 },
        { x: 1045, y: 215 },
        { x: 370, y: 445 },
        { x: 640, y: 445 },
        { x: 910, y: 445 }
      ];
      this.cards = specs.map((spec, idx) => ({
        id: spec.id,
        x: positions[idx].x,
        y: positions[idx].y,
        w: 232,
        h: 198,
        bg: spec.bg,
        border: spec.border,
        press: 0
      }));
    }

    if (this.cards.length > 0) {
      this.hint.setEnabled(true);
      this.hint.setConfig({ mode: 'tap', x1: this.cards[0].x, y1: this.cards[0].y });
    }
  }

  private setPage(page: number): void {
    const clamped = Math.max(0, Math.min(PAGE_COUNT - 1, page));
    if (clamped === this.currentPage) return;
    this.currentPage = clamped;
    audio.playFlip();
    this.buildPageCards();
  }

  public exit(): void {
    this.hint.setConfig(null);
  }

  public update(dt: number): void {
    this.time += dt;
    for (const c of this.cards) {
      if (c.press > 0) c.press = Math.max(0, c.press - dt * 5);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawKitchenBackground(ctx, this.viewport);
    drawHubBunting(ctx, this.time);

    for (let i = 0; i < this.cards.length; i++) {
      drawHubCard(ctx, this.cards[i], this.time, i);
    }

    if (this.currentPage > 0) {
      drawPageArrowButton(ctx, LEFT_ARROW_BTN.x, LEFT_ARROW_BTN.y, LEFT_ARROW_BTN.r, -1, this.time);
    }
    if (this.currentPage < PAGE_COUNT - 1) {
      drawPageArrowButton(ctx, RIGHT_ARROW_BTN.x, RIGHT_ARROW_BTN.y, RIGHT_ARROW_BTN.r, 1, this.time);
    }

    // Page indicator dots
    ctx.save();
    for (let i = 0; i < PAGE_DOTS.length; i++) {
      const dot = PAGE_DOTS[i];
      const active = i === this.currentPage;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, active ? dot.r : dot.r - 3, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#FF7B54' : 'rgba(255, 255, 255, 0.85)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = active ? '#FFFFFF' : '#C9966B';
      ctx.stroke();
    }
    ctx.restore();
  }

  public onPointerDown(p: PointerState): void {
    this.pointerDownPos = { x: p.x, y: p.y };
    this.pressedCardId = null;

    if (this.currentPage > 0 && hitTestCircle(LEFT_ARROW_BTN, p.x, p.y, 14)) {
      this.pointerDownPos = null;
      this.setPage(this.currentPage - 1);
      return;
    }
    if (this.currentPage < PAGE_COUNT - 1 && hitTestCircle(RIGHT_ARROW_BTN, p.x, p.y, 14)) {
      this.pointerDownPos = null;
      this.setPage(this.currentPage + 1);
      return;
    }

    for (let i = 0; i < PAGE_DOTS.length; i++) {
      if (hitTestCircle(PAGE_DOTS[i], p.x, p.y, 16)) {
        this.pointerDownPos = null;
        this.setPage(i);
        return;
      }
    }

    for (const card of this.cards) {
      if (
        p.x >= card.x - card.w * 0.5 &&
        p.x <= card.x + card.w * 0.5 &&
        p.y >= card.y - card.h * 0.5 &&
        p.y <= card.y + card.h * 0.5
      ) {
        card.press = 1;
        this.pressedCardId = card.id;
        return;
      }
    }
  }

  public onPointerMove(_p: PointerState): void {}

  public onPointerUp(p: PointerState): void {
    if (!this.pointerDownPos) return;
    const dx = p.x - this.pointerDownPos.x;
    const dy = p.y - this.pointerDownPos.y;
    const dist = Math.hypot(dx, dy);
    const cardId = this.pressedCardId;
    this.pointerDownPos = null;
    this.pressedCardId = null;

    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0 && this.currentPage < PAGE_COUNT - 1) {
        this.setPage(this.currentPage + 1);
      } else if (dx > 0 && this.currentPage > 0) {
        this.setPage(this.currentPage - 1);
      }
      return;
    }

    if (dist < 35 && cardId) {
      const card = this.cards.find((c) => c.id === cardId);
      if (card) {
        if (card.id === 'carwash') audio.playHonk();
        else audio.playPop(1.15);
        this.particles.burst(card.x, card.y, 18, ['#FFD166', card.border, '#66BB6A'], {
          shape: 'star',
          minSize: 8,
          maxSize: 16
        });
        this.onSelectGame(card.id);
      }
    }
  }
}

function drawPageArrowButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  dir: -1 | 1,
  time: number
): void {
  const pulse = 1 + Math.sin(time * 4.2) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 6, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FF7B54';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FF7B54';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-6 * dir, -12);
  ctx.lineTo(8 * dir, 0);
  ctx.lineTo(-6 * dir, 12);
  ctx.stroke();
  ctx.restore();
}

function drawHubBunting(ctx: CanvasRenderingContext2D, time: number): void {
  const colors = ['#FF7B54', '#FFD166', '#66BB6A', '#4FC3F7', '#FF85A1'];
  ctx.save();
  ctx.strokeStyle = '#C9966B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-40, 24);
  ctx.quadraticCurveTo(640, 62, 1320, 24);
  ctx.stroke();

  const count = 13;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = -20 + t * 1320;
    const curveY = 24 + 38 * (1 - Math.pow(2 * t - 1, 2)) - 18;
    const sway = Math.sin(time * 2 + i * 0.6) * 0.06;

    ctx.save();
    ctx.translate(x, curveY + 12);
    ctx.rotate(sway);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(22, 0);
    ctx.lineTo(0, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawHubCard(ctx: CanvasRenderingContext2D, card: GameCard, time: number, idx: number): void {
  const bob = Math.sin(time * 2.4 + idx * 1.4) * 4.5;
  const scale = 1 - card.press * 0.06 + Math.sin(time * 2.4 + idx * 1.4) * 0.015;

  ctx.save();
  ctx.translate(card.x, card.y + bob);
  ctx.scale(scale, scale);

  // Drop shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.roundRect(-card.w * 0.5, -card.h * 0.5 + 10, card.w, card.h, 34);
  ctx.fill();

  // Card body
  ctx.fillStyle = card.bg;
  ctx.strokeStyle = card.border;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-card.w * 0.5, -card.h * 0.5, card.w, card.h, 34);
  ctx.fill();
  ctx.stroke();

  if (card.id === 'kitchen') {
    const pizzaSprite = getSprite('dish-pizza');
    if (pizzaSprite) {
      ctx.drawImage(pizzaSprite, -60, -82, 120, 120);
    } else {
      drawPizzaIcon(ctx, 0, -22, 56);
    }
    const teddySprite = getSprite('teddy-chef');
    if (teddySprite) {
      ctx.drawImage(teddySprite, -94, -84, 56, 56);
    }
  } else if (card.id === 'carwash') {
    drawVehicle(ctx, 'firetruck', 0, -14, 0.38, time, { cleanShine: true });
    for (const [bx, by, br] of [
      [-70, -52, 10],
      [68, -48, 12],
      [78, -18, 8]
    ]) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.strokeStyle = '#81D4FA';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by + Math.sin(time * 3 + bx) * 3, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    const hubSpriteMap: Partial<Record<MiniGameId, SpriteKey>> = {
      hideandseek: 'hub-hideandseek',
      balloons: 'hub-balloons',
      puzzles: 'hub-puzzles',
      music: 'hub-music',
      sorting: 'hub-sorting',
      associations: 'hub-associations',
      memory: 'hub-memory',
      builder: 'hub-builder',
      counting: 'hub-counting',
      patterns: 'hub-patterns',
      tracing: 'hub-tracing',
      robot_commands: 'hub-robot-commands',
      robot_check: 'hub-robot-check'
    };
    const hubKey = hubSpriteMap[card.id];
    const hubSprite = hubKey ? getSprite(hubKey) : null;
    if (hubSprite) {
      ctx.drawImage(hubSprite, -58, -80, 116, 116);
    } else if (card.id === 'hideandseek') {
      drawHideSeekIcon(ctx, 0, -20, 56);
    } else if (card.id === 'balloons') {
      drawBalloonIcon(ctx, 0, -20, 56);
    } else if (card.id === 'puzzles') {
      drawPuzzleIcon(ctx, 0, -20, 56);
    } else if (card.id === 'music') {
      drawMusicIcon(ctx, 0, -20, 56);
    } else if (card.id === 'sorting') {
      drawSortingIcon(ctx, 0, -20, 56);
    } else if (card.id === 'associations') {
      drawAssociationsIcon(ctx, 0, -20, 56);
    } else if (card.id === 'memory') {
      drawMemoryIcon(ctx, 0, -20, 56);
    } else if (card.id === 'builder') {
      drawBuilderIcon(ctx, 0, -20, 56);
    } else if (card.id === 'counting') {
      drawCountingIcon(ctx, 0, -20, 56);
    } else if (card.id === 'patterns') {
      drawPatternIcon(ctx, 0, -20, 56);
    } else if (card.id === 'tracing') {
      drawTracingIcon(ctx, 0, -20, 56);
    } else if (card.id === 'robot_commands') {
      drawRobotCommandsIcon(ctx, 0, -20, 56);
    } else {
      drawRobotCheckIcon(ctx, 0, -20, 56);
    }
  }

  // Friendly green Play pill at bottom of card
  ctx.fillStyle = '#58B957';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-42, 48, 84, 34, 17);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-8, 57);
  ctx.lineTo(12, 65);
  ctx.lineTo(-8, 73);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
