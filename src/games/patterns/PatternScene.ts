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
  GeometricShape,
  drawModeCardBase,
  drawPastelBackdrop,
  drawRoundDots,
  drawShape,
  drawSpriteContained,
  shuffleCopy
} from '../shared/gameUi';

type PatternMode = 'abab' | 'aabb' | 'abc';
type ScenePhase = 'mode_pick' | 'playing' | 'round_clear' | 'celebrate';

interface PatternToken {
  id: string;
  shape?: GeometricShape;
  color?: string;
  sprite?: SpriteKey;
}

interface ChoiceCard {
  token: PatternToken;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  w: number;
  h: number;
  shake: number;
}

const MODE_CARDS: { id: PatternMode; x: number; y: number; w: number; h: number; bg: string; border: string; stars: number }[] = [
  { id: 'abab', x: 280, y: 365, w: 310, h: 245, bg: '#FFF4F3', border: '#EF5350', stars: 1 },
  { id: 'aabb', x: 640, y: 365, w: 310, h: 245, bg: '#FFF9EB', border: '#FFB300', stars: 2 },
  { id: 'abc', x: 1000, y: 365, w: 310, h: 245, bg: '#EEFAF2', border: '#4CAF50', stars: 3 }
];

const SHAPE_TOKENS: PatternToken[] = [
  { id: 'red_circle', shape: 'circle', color: '#EF5350' },
  { id: 'blue_square', shape: 'square', color: '#42A5F5' },
  { id: 'yellow_star', shape: 'star', color: '#FFD54F' },
  { id: 'green_tri', shape: 'triangle', color: '#66BB6A' },
  { id: 'pink_heart', shape: 'heart', color: '#EC4899' }
];

const SPRITE_TOKENS: PatternToken[] = [
  { id: 'bunny', sprite: 'hide-bunny' },
  { id: 'duck', sprite: 'hide-duck' },
  { id: 'frog', sprite: 'hide-frog' },
  { id: 'fox', sprite: 'hide-fox' },
  { id: 'strawberry', sprite: 'ing-strawberry' },
  { id: 'banana', sprite: 'ing-banana' },
  { id: 'carrot', sprite: 'ing-carrot' },
  { id: 'firetruck', sprite: 'car-firetruck' },
  { id: 'tractor', sprite: 'car-tractor' }
];

const TOTAL_ROUNDS = 6;
const SEG_X = [240, 400, 560, 720, 880, 1040];
const SEG_Y = 275;

function drawToken(ctx: CanvasRenderingContext2D, tok: PatternToken, x: number, y: number, scale = 1): void {
  if (tok.sprite) {
    drawSpriteContained(ctx, tok.sprite, x, y, 76 * scale, 76 * scale);
  } else if (tok.shape) {
    drawShape(ctx, tok.shape, x, y, 30 * scale, tok.color ?? '#EF5350', '#FFFFFF');
  }
}

export function drawPatternIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);
  drawShape(ctx, 'circle', -36, 0, 16, '#EF5350', '#FFFFFF');
  drawShape(ctx, 'star', -4, 0, 17, '#FFD54F', '#FFFFFF');
  drawShape(ctx, 'circle', 28, 0, 16, '#EF5350', '#FFFFFF');
  ctx.fillStyle = '#42A5F5';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 52, 2);
  ctx.restore();
}

export class PatternScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: PatternMode = 'abab';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private phaseTimer = 0;
  private roundIndex = 0;
  private modePress: Record<PatternMode, number> = { abab: 0, aabb: 0, abc: 0 };

  private sequence: PatternToken[] = [];
  private answer!: PatternToken;
  private answered = false;
  private waveTimer = 0;
  private choices: ChoiceCard[] = [];
  private draggingIdx: number | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragStart: { x: number; y: number } | null = null;
  private dragMoved = false;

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

  private startMode(selected: PatternMode): void {
    this.mode = selected;
    this.roundIndex = 0;
    this.particles.clear();
    this.setupRound();
  }

  private setupRound(): void {
    this.phase = 'playing';
    this.phaseTimer = 0;
    this.answered = false;
    this.waveTimer = 0;
    this.draggingIdx = null;

    const useSprites = this.roundIndex % 2 === 1;
    const pool = shuffleCopy(useSprites ? SPRITE_TOKENS : SHAPE_TOKENS);
    const a = pool[0];
    const b = pool[1];
    const c = pool[2];

    if (this.mode === 'abab') {
      this.sequence = [a, b, a, b, a];
      this.answer = b;
    } else if (this.mode === 'aabb') {
      if (this.roundIndex % 2 === 0) {
        this.sequence = [a, a, b, b, a];
        this.answer = a;
      } else {
        this.sequence = [a, b, b, a, b];
        this.answer = b;
      }
    } else {
      this.sequence = [a, b, c, a, b];
      this.answer = c;
    }

    const distractors = pool.filter((t) => t.id !== this.answer.id).slice(0, 2);
    const choiceTokens = shuffleCopy([this.answer, ...distractors]);
    const xs = [370, 640, 910];
    this.choices = choiceTokens.map((token, idx) => ({
      token,
      x: xs[idx],
      y: 515,
      homeX: xs[idx],
      homeY: 515,
      w: 175,
      h: 135,
      shake: 0
    }));

    if (this.roundIndex === 0) {
      const rightChoice = this.choices.find((ch) => ch.token.id === this.answer.id);
      if (rightChoice) {
        this.hint.setEnabled(true);
        this.hint.setConfig({ mode: 'tap', x1: rightChoice.homeX, y1: rightChoice.homeY });
      }
    }
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as PatternMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }
    for (const c of this.choices) {
      if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 3.5);
    }

    if (this.phase === 'round_clear') {
      this.phaseTimer += dt;
      this.waveTimer += dt * 7;
      if (this.phaseTimer >= 1.2) {
        this.roundIndex++;
        if (this.roundIndex < TOTAL_ROUNDS) {
          this.setupRound();
        } else {
          this.phase = 'celebrate';
          this.hint.setConfig(null);
          audio.playFanfare();
          this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 72);
        }
      }
    }
  }

  private pickChoice(choice: ChoiceCard): void {
    if (choice.token.id === this.answer.id) {
      this.answered = true;
      this.phase = 'round_clear';
      this.phaseTimer = 0;
      this.hint.setConfig(null);
      audio.playDing();
      this.particles.burst(SEG_X[5], SEG_Y, 24, ['#FFD54F', '#66BB6A', '#FF80AB'], {
        shape: 'star',
        minSize: 8,
        maxSize: 15
      });
    } else {
      choice.shake = 1;
      choice.x = choice.homeX;
      choice.y = choice.homeY;
      audio.playBubble();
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

    if (this.phase !== 'playing') return;

    for (let i = 0; i < this.choices.length; i++) {
      const c = this.choices[i];
      if (Math.abs(p.x - c.x) <= c.w * 0.54 && Math.abs(p.y - c.y) <= c.h * 0.54) {
        this.draggingIdx = i;
        this.dragOffsetX = c.x - p.x;
        this.dragOffsetY = c.y - p.y;
        this.dragStart = { x: p.x, y: p.y };
        this.dragMoved = false;
        audio.playPop(1.1);
        return;
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.phase !== 'playing' || this.draggingIdx === null || !p.isDown) return;

    const c = this.choices[this.draggingIdx];
    c.x = p.x + this.dragOffsetX;
    c.y = p.y + this.dragOffsetY;
    if (this.dragStart && Math.hypot(p.x - this.dragStart.x, p.y - this.dragStart.y) > 20) {
      this.dragMoved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (this.phase !== 'playing' || this.draggingIdx === null) {
      this.draggingIdx = null;
      return;
    }

    const c = this.choices[this.draggingIdx];
    this.draggingIdx = null;

    if (!this.dragMoved || Math.hypot(c.x - SEG_X[5], c.y - SEG_Y) < 130) {
      this.pickChoice(c);
    } else {
      c.x = c.homeX;
      c.y = c.homeY;
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#FCE4EC',
      skyBottom: '#FFF9FB',
      hillColor: '#DCEDC8',
      groundTop: '#C5E1A5',
      groundBottom: '#9CCC65'
    }, 435);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.3 + i) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x, c.y - 10 + bob);
        if (c.id === 'abab') {
          drawShape(ctx, 'circle', -62, 0, 20, '#EF5350');
          drawShape(ctx, 'star', -14, 0, 22, '#FFD54F');
          drawShape(ctx, 'circle', 34, 0, 20, '#EF5350');
          drawShape(ctx, 'star', 82, 0, 22, '#FFD54F');
        } else if (c.id === 'aabb') {
          drawShape(ctx, 'square', -66, 0, 18, '#42A5F5');
          drawShape(ctx, 'square', -22, 0, 18, '#42A5F5');
          drawShape(ctx, 'triangle', 26, 0, 20, '#FFB300');
          drawShape(ctx, 'triangle', 74, 0, 20, '#FFB300');
        } else {
          drawShape(ctx, 'circle', -60, 0, 20, '#EF5350');
          drawShape(ctx, 'square', 0, 0, 20, '#42A5F5');
          drawShape(ctx, 'star', 60, 0, 22, '#FFD54F');
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    drawRoundDots(ctx, this.phase === 'celebrate' ? TOTAL_ROUNDS : this.roundIndex, TOTAL_ROUNDS);

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawPatternIcon);
      this.homeButton.render(ctx);
      return;
    }

    // Caterpillar antennae on first segment
    ctx.save();
    ctx.strokeStyle = '#66BB6A';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(SEG_X[0] - 24, SEG_Y - 58);
    ctx.quadraticCurveTo(SEG_X[0] - 46, SEG_Y - 102, SEG_X[0] - 60, SEG_Y - 96);
    ctx.moveTo(SEG_X[0] + 18, SEG_Y - 58);
    ctx.quadraticCurveTo(SEG_X[0] + 34, SEG_Y - 104, SEG_X[0] + 48, SEG_Y - 96);
    ctx.stroke();
    ctx.fillStyle = '#FF7043';
    ctx.beginPath();
    ctx.arc(SEG_X[0] - 60, SEG_Y - 96, 8, 0, Math.PI * 2);
    ctx.arc(SEG_X[0] + 48, SEG_Y - 96, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Caterpillar 6 segments
    for (let i = 0; i < 6; i++) {
      const wave = this.answered ? Math.sin(this.waveTimer - i * 0.7) * 14 : Math.sin(this.time * 2.5 + i * 0.6) * 4;
      const sx = SEG_X[i];
      const sy = SEG_Y + wave;
      const isMystery = i === 5 && !this.answered;

      ctx.save();
      ctx.translate(sx, sy);

      // Cute caterpillar feet
      ctx.fillStyle = '#8D6E63';
      ctx.beginPath();
      ctx.ellipse(-20, 66, 12, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(20, 66, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isMystery ? '#FFF9C4' : '#FFFFFF';
      ctx.strokeStyle = isMystery ? '#FFB300' : '#81C784';
      ctx.lineWidth = isMystery ? 6 : 5;
      if (isMystery) ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      if (i < 5) {
        drawToken(ctx, this.sequence[i], 0, 0, 1);
      } else if (this.answered) {
        drawToken(ctx, this.answer, 0, 0, 1.08);
      } else {
        const pulse = 1 + Math.sin(this.time * 5) * 0.1;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#FF8A3D';
        ctx.font = 'bold 58px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 4);
      }
      ctx.restore();
    }

    // Choice cards at bottom
    for (let i = 0; i < this.choices.length; i++) {
      const c = this.choices[i];
      const shakeRot = c.shake > 0 ? Math.sin(c.shake * Math.PI * 5) * 0.1 : 0;

      ctx.save();
      ctx.translate(c.homeX, c.homeY);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.roundRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h, 28);
      ctx.fill();
      ctx.restore();

      if (this.draggingIdx !== i) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(shakeRot);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#90CAF9';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h, 28);
        ctx.fill();
        ctx.stroke();
        drawToken(ctx, c.token, 0, 0, 1.08);
        ctx.restore();
      }
    }

    if (this.draggingIdx !== null) {
      const dragged = this.choices[this.draggingIdx];
      ctx.save();
      ctx.translate(dragged.x, dragged.y);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFB300';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-dragged.w * 0.5, -dragged.h * 0.5, dragged.w, dragged.h, 28);
      ctx.fill();
      ctx.stroke();
      drawToken(ctx, dragged.token, 0, 0, 1.15);
      ctx.restore();
    }

    this.homeButton.render(ctx);
  }
}
