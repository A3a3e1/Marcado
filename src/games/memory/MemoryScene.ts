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
import { SpriteKey } from '../../engine/sprites';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  drawMiniStar,
  drawModeCardBase,
  drawPastelBackdrop,
  drawSpriteContained,
  shuffleCopy
} from '../shared/gameUi';

type MemoryMode = 'm3x2' | 'm4x2' | 'm4x3' | 'm4x4';
type ScenePhase = 'mode_pick' | 'playing' | 'celebrate';

interface MemoryCard {
  id: number;
  sprite: SpriteKey;
  x: number;
  y: number;
  w: number;
  h: number;
  flipped: boolean;
  matched: boolean;
  flipProgress: number; // 0 = back, 1 = front
  bounce: number;
}

const MODE_CARDS: {
  id: MemoryMode;
  cols: number;
  rows: number;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
  stars: number;
}[] = [
  { id: 'm3x2', cols: 3, rows: 2, x: 410, y: 235, w: 385, h: 210, bg: '#F2FAED', border: '#66BB6A', stars: 1 },
  { id: 'm4x2', cols: 4, rows: 2, x: 870, y: 235, w: 385, h: 210, bg: '#EFF6FF', border: '#42A5F5', stars: 2 },
  { id: 'm4x3', cols: 4, rows: 3, x: 410, y: 470, w: 385, h: 210, bg: '#FFF7EA', border: '#FF9800', stars: 2 },
  { id: 'm4x4', cols: 4, rows: 4, x: 870, y: 470, w: 385, h: 210, bg: '#FDF2F8', border: '#EC4899', stars: 3 }
];

const CARD_SPRITES: SpriteKey[] = [
  'hide-bunny',
  'hide-cat',
  'hide-duck',
  'hide-frog',
  'hide-puppy',
  'hide-fox',
  'hide-owl',
  'car-firetruck',
  'car-tractor',
  'car-police',
  'puzzle-rocket',
  'puzzle-dino'
];

export function drawMemoryIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  // Back card slightly tilted left
  ctx.save();
  ctx.translate(-18, -4);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#5C6BC0';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-26, -34, 52, 68, 12);
  ctx.fill();
  ctx.stroke();
  drawMiniStar(ctx, 0, 0, 14, '#FFD54F', '#FFFFFF');
  ctx.restore();

  // Front card slightly tilted right
  ctx.save();
  ctx.translate(18, 4);
  ctx.rotate(0.12);
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#FFB300';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-26, -34, 52, 68, 12);
  ctx.fill();
  ctx.stroke();
  drawSpriteContained(ctx, 'hide-bunny', 0, 0, 42, 46);
  ctx.restore();

  ctx.restore();
}

export class MemoryScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: MemoryMode = 'm3x2';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private modePress: Record<MemoryMode, number> = { m3x2: 0, m4x2: 0, m4x3: 0, m4x4: 0 };

  private cards: MemoryCard[] = [];
  private firstPickId: number | null = null;
  private secondPickId: number | null = null;
  private mismatchTimer = 0;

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

  private startMode(selected: MemoryMode): void {
    this.mode = selected;
    this.phase = 'playing';
    this.firstPickId = null;
    this.secondPickId = null;
    this.mismatchTimer = 0;
    this.particles.clear();

    const spec = MODE_CARDS.find((c) => c.id === selected) ?? MODE_CARDS[0];
    const total = spec.cols * spec.rows;
    const pairCount = total / 2;
    const chosen = shuffleCopy(CARD_SPRITES).slice(0, pairCount);
    const deck = shuffleCopy([...chosen, ...chosen]);

    const availW = 940;
    const availH = 490;
    const gap = spec.rows >= 4 ? 16 : 22;
    const cardW = Math.min(185, (availW - gap * (spec.cols - 1)) / spec.cols);
    const cardH = Math.min(185, (availH - gap * (spec.rows - 1)) / spec.rows);
    const gridW = spec.cols * cardW + (spec.cols - 1) * gap;
    const gridH = spec.rows * cardH + (spec.rows - 1) * gap;
    const startX = (VIRTUAL_WIDTH - gridW) * 0.5 + cardW * 0.5;
    const startY = 105 + (availH - gridH) * 0.5 + cardH * 0.5;

    this.cards = deck.map((sprite, idx) => ({
      id: idx,
      sprite,
      x: startX + (idx % spec.cols) * (cardW + gap),
      y: startY + Math.floor(idx / spec.cols) * (cardH + gap),
      w: cardW,
      h: cardH,
      flipped: false,
      matched: false,
      flipProgress: 0,
      bounce: 0
    }));

    if (this.cards.length > 0) {
      this.hint.setEnabled(true);
      this.hint.setConfig({ mode: 'tap', x1: this.cards[0].x, y1: this.cards[0].y });
    }
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as MemoryMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }

    for (const card of this.cards) {
      const target = card.flipped || card.matched ? 1 : 0;
      if (card.flipProgress < target) {
        card.flipProgress = Math.min(target, card.flipProgress + dt * 6);
      } else if (card.flipProgress > target) {
        card.flipProgress = Math.max(target, card.flipProgress - dt * 6);
      }
      if (card.bounce > 0) {
        card.bounce = Math.max(0, card.bounce - dt * 3);
      }
    }

    if (this.mismatchTimer > 0) {
      this.mismatchTimer -= dt;
      if (this.mismatchTimer <= 0) {
        if (this.firstPickId !== null) this.cards[this.firstPickId].flipped = false;
        if (this.secondPickId !== null) this.cards[this.secondPickId].flipped = false;
        this.firstPickId = null;
        this.secondPickId = null;
        audio.playFlip();
      }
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

    if (this.phase !== 'playing' || this.mismatchTimer > 0) return;

    for (const card of this.cards) {
      if (card.matched || card.flipped) continue;
      if (Math.abs(p.x - card.x) <= card.w * 0.52 && Math.abs(p.y - card.y) <= card.h * 0.52) {
        card.flipped = true;
        card.bounce = 0.6;
        audio.playFlip();
        this.hint.setConfig(null);

        if (this.firstPickId === null) {
          this.firstPickId = card.id;
        } else {
          this.secondPickId = card.id;
          const first = this.cards[this.firstPickId];
          if (first.sprite === card.sprite) {
            first.matched = true;
            card.matched = true;
            first.bounce = 1;
            card.bounce = 1;
            this.firstPickId = null;
            this.secondPickId = null;
            audio.playDing();
            if (card.sprite.startsWith('car-') || card.sprite === 'puzzle-rocket') audio.playHonk();
            else audio.playChirp(1.1);
            this.particles.burst(first.x, first.y, 12, ['#FFD54F', '#66BB6A'], { shape: 'star', minSize: 7, maxSize: 12 });
            this.particles.burst(card.x, card.y, 12, ['#FFD54F', '#66BB6A'], { shape: 'star', minSize: 7, maxSize: 12 });

            if (this.cards.every((c) => c.matched)) {
              this.phase = 'celebrate';
              audio.playFanfare();
              this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 72);
            }
          } else {
            this.mismatchTimer = 0.85;
          }
        }
        return;
      }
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
      skyTop: '#EDE7F6',
      skyBottom: '#F8F6FF',
      hillColor: '#D1C4E9',
      groundTop: '#C5CAE9',
      groundBottom: '#9FA8DA'
    }, 520);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.3 + i) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x - 16, c.y - 6 + bob);
        const miniW = 24;
        const miniH = 26;
        const gap = 6;
        const gw = c.cols * miniW + (c.cols - 1) * gap;
        const gh = c.rows * miniH + (c.rows - 1) * gap;
        for (let r = 0; r < c.rows; r++) {
          for (let col = 0; col < c.cols; col++) {
            const mx = -gw * 0.5 + col * (miniW + gap);
            const my = -gh * 0.5 + r * (miniH + gap);
            ctx.fillStyle = (r + col) % 2 === 0 ? c.border : '#FFFFFF';
            ctx.strokeStyle = c.border;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(mx, my, miniW, miniH, 5);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawMemoryIcon);
      this.homeButton.render(ctx);
      return;
    }

    for (const card of this.cards) {
      const flipCos = Math.cos(card.flipProgress * Math.PI);
      const scaleX = Math.max(0.06, Math.abs(flipCos));
      const showFront = card.flipProgress >= 0.5;
      const bounceScale = 1 + Math.sin(card.bounce * Math.PI) * 0.1;

      ctx.save();
      ctx.translate(card.x, card.y);
      ctx.scale(scaleX * bounceScale, bounceScale);

      ctx.fillStyle = 'rgba(40, 45, 80, 0.18)';
      ctx.beginPath();
      ctx.roundRect(-card.w * 0.5, -card.h * 0.5 + 8, card.w, card.h, 22);
      ctx.fill();

      if (showFront) {
        ctx.fillStyle = card.matched ? '#F1F8E9' : '#FFFDF8';
        ctx.strokeStyle = card.matched ? '#66BB6A' : '#FFB300';
        ctx.lineWidth = card.matched ? 6 : 4.5;
        ctx.beginPath();
        ctx.roundRect(-card.w * 0.5, -card.h * 0.5, card.w, card.h, 22);
        ctx.fill();
        ctx.stroke();

        drawSpriteContained(ctx, card.sprite, 0, 0, card.w * 0.76, card.h * 0.76);
      } else {
        ctx.fillStyle = '#5C6BC0';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-card.w * 0.5, -card.h * 0.5, card.w, card.h, 22);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-card.w * 0.5 + 10, -card.h * 0.5 + 10, card.w - 20, card.h - 20, 14);
        ctx.stroke();

        drawMiniStar(ctx, 0, 0, Math.min(card.w, card.h) * 0.24, '#FFD54F', '#FFFFFF');
      }
      ctx.restore();
    }

    this.homeButton.render(ctx);
  }
}
