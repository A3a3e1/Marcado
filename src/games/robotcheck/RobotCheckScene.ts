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
import { SpriteKey, getSprite } from '../../engine/sprites';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  drawModeCardBase,
  drawPastelBackdrop,
  drawRoundDots,
  drawSpriteContained,
  shuffleCopy
} from '../shared/gameUi';

type CheckMode = 'food_mix' | 'habitat_mix' | 'count_mix';
type ScenePhase = 'mode_pick' | 'spot_bug' | 'fix_bug' | 'round_clear' | 'celebrate';

interface CheckCard {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  isBug: boolean;
  confirmedOk: boolean;
  fixed: boolean;
  bounce: number;
  shake: number;
  // food_mix / habitat_mix
  bgSprite?: SpriteKey;
  topSprite?: SpriteKey;
  shownItem?: SpriteKey;
  rightItem?: SpriteKey;
  // count_mix
  targetNum?: number;
  shownNum?: number;
  countSprite?: SpriteKey;
}

interface FixChoice {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  isCorrect: boolean;
  shake: number;
  sprite?: SpriteKey;
  countNum?: number;
  countSprite?: SpriteKey;
}

const MODE_CARDS: { id: CheckMode; x: number; y: number; w: number; h: number; bg: string; border: string; stars: number }[] = [
  { id: 'food_mix', x: 280, y: 365, w: 310, h: 245, bg: '#FFF7EA', border: '#FF9800', stars: 1 },
  { id: 'habitat_mix', x: 640, y: 365, w: 310, h: 245, bg: '#EFF8FF', border: '#42A5F5', stars: 2 },
  { id: 'count_mix', x: 1000, y: 365, w: 310, h: 245, bg: '#F2FAED', border: '#66BB6A', stars: 2 }
];

const FOOD_PAIRS: { animal: SpriteKey; food: SpriteKey }[] = [
  { animal: 'hide-bunny', food: 'ing-carrot' },
  { animal: 'hide-cat', food: 'assoc-fish' },
  { animal: 'hide-puppy', food: 'assoc-bone' },
  { animal: 'teddy-chef', food: 'ing-syrup' },
  { animal: 'hide-frog', food: 'assoc-bug' },
  { animal: 'hide-fox', food: 'ing-cheese' }
];

const SILLY_ITEMS: SpriteKey[] = [
  'car-firetruck',
  'car-tractor',
  'puzzle-rocket',
  'car-police',
  'puzzle-train',
  'car-dumptruck'
];

const HABITAT_PAIRS: { bg: SpriteKey; subject: SpriteKey; silly: SpriteKey }[] = [
  { bg: 'hab-sky', subject: 'puzzle-airplane', silly: 'puzzle-boat' },
  { bg: 'hab-ocean', subject: 'puzzle-whale', silly: 'car-firetruck' },
  { bg: 'hab-tracks', subject: 'puzzle-train', silly: 'puzzle-whale' },
  { bg: 'hab-road', subject: 'car-police', silly: 'puzzle-submarine' },
  { bg: 'hab-forest', subject: 'hide-owl', silly: 'puzzle-boat' },
  { bg: 'hab-pond', subject: 'hide-frog', silly: 'puzzle-rocket' }
];

const COUNT_SPRITES: SpriteKey[] = ['ing-strawberry', 'ing-carrot', 'ing-blueberry', 'ing-banana'];
const TOTAL_ROUNDS = 5;

export function drawRobotCheckIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);
  drawSpriteContained(ctx, 'robot-helper', -14, 4, 68, 74);

  ctx.fillStyle = '#58B957';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(28, -14, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(19, -14);
  ctx.lineTo(26, -7);
  ctx.lineTo(38, -21);
  ctx.stroke();
  ctx.restore();
}

export class RobotCheckScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: CheckMode = 'food_mix';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private phaseTimer = 0;
  private roundIndex = 0;
  private modePress: Record<CheckMode, number> = { food_mix: 0, habitat_mix: 0, count_mix: 0 };

  private cards: CheckCard[] = [];
  private fixChoices: FixChoice[] = [];
  private robotBounce = 0;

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

  private startMode(selected: CheckMode): void {
    this.mode = selected;
    this.roundIndex = 0;
    this.particles.clear();
    this.setupRound();
  }

  private setupRound(): void {
    this.phase = 'spot_bug';
    this.phaseTimer = 0;
    this.fixChoices = [];
    this.robotBounce = 0.7;

    const xs = [340, 640, 940];
    const bugIdx = Math.floor(Math.random() * 3);

    if (this.mode === 'food_mix') {
      const picks = shuffleCopy(FOOD_PAIRS).slice(0, 3);
      const silly = SILLY_ITEMS[Math.floor(Math.random() * SILLY_ITEMS.length)];
      this.cards = picks.map((p, idx) => ({
        id: idx,
        x: xs[idx],
        y: 255,
        w: 250,
        h: 220,
        isBug: idx === bugIdx,
        confirmedOk: false,
        fixed: false,
        bounce: 0,
        shake: 0,
        topSprite: p.animal,
        shownItem: idx === bugIdx ? silly : p.food,
        rightItem: p.food
      }));
    } else if (this.mode === 'habitat_mix') {
      const picks = shuffleCopy(HABITAT_PAIRS).slice(0, 3);
      this.cards = picks.map((p, idx) => ({
        id: idx,
        x: xs[idx],
        y: 255,
        w: 250,
        h: 220,
        isBug: idx === bugIdx,
        confirmedOk: false,
        fixed: false,
        bounce: 0,
        shake: 0,
        bgSprite: p.bg,
        shownItem: idx === bugIdx ? p.silly : p.subject,
        rightItem: p.subject
      }));
    } else {
      const nums = shuffleCopy([2, 3, 4, 5]).slice(0, 3);
      const sp = COUNT_SPRITES[this.roundIndex % COUNT_SPRITES.length];
      this.cards = nums.map((num, idx) => {
        const wrongNum = num <= 2 ? num + 2 : num - 2;
        return {
          id: idx,
          x: xs[idx],
          y: 255,
          w: 250,
          h: 220,
          isBug: idx === bugIdx,
          confirmedOk: false,
          fixed: false,
          bounce: 0,
          shake: 0,
          targetNum: num,
          shownNum: idx === bugIdx ? wrongNum : num,
          countSprite: sp
        };
      });
    }

    if (this.roundIndex === 0) {
      const bugCard = this.cards[bugIdx];
      this.hint.setEnabled(true);
      this.hint.setConfig({ mode: 'tap', x1: bugCard.x, y1: bugCard.y });
    }
  }

  private buildFixChoices(bugCard: CheckCard): void {
    const choiceXs = [470, 725, 980];
    if (this.mode === 'food_mix' && bugCard.rightItem) {
      const distractors = shuffleCopy(
        FOOD_PAIRS.map((f) => f.food).filter((f) => f !== bugCard.rightItem)
      ).slice(0, 2);
      const list = shuffleCopy([bugCard.rightItem, ...distractors]);
      this.fixChoices = list.map((sp, idx) => ({
        id: idx,
        x: choiceXs[idx],
        y: 525,
        w: 205,
        h: 138,
        isCorrect: sp === bugCard.rightItem,
        shake: 0,
        sprite: sp
      }));
    } else if (this.mode === 'habitat_mix' && bugCard.rightItem) {
      const distractors = shuffleCopy(
        HABITAT_PAIRS.map((h) => h.subject).filter((s) => s !== bugCard.rightItem)
      ).slice(0, 2);
      const list = shuffleCopy([bugCard.rightItem, ...distractors]);
      this.fixChoices = list.map((sp, idx) => ({
        id: idx,
        x: choiceXs[idx],
        y: 525,
        w: 205,
        h: 138,
        isCorrect: sp === bugCard.rightItem,
        shake: 0,
        sprite: sp
      }));
    } else if (bugCard.targetNum !== undefined && bugCard.countSprite) {
      const target = bugCard.targetNum;
      const others = shuffleCopy([1, 2, 3, 4, 5, 6].filter((n) => n !== target && n !== bugCard.shownNum)).slice(0, 2);
      const nums = shuffleCopy([target, ...others]);
      this.fixChoices = nums.map((n, idx) => ({
        id: idx,
        x: choiceXs[idx],
        y: 525,
        w: 205,
        h: 138,
        isCorrect: n === target,
        shake: 0,
        countNum: n,
        countSprite: bugCard.countSprite
      }));
    }
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as CheckMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }
    if (this.robotBounce > 0) this.robotBounce = Math.max(0, this.robotBounce - dt * 3);

    for (const c of this.cards) {
      if (c.bounce > 0) c.bounce = Math.max(0, c.bounce - dt * 3);
      if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 3.5);
    }
    for (const ch of this.fixChoices) {
      if (ch.shake > 0) ch.shake = Math.max(0, ch.shake - dt * 3.5);
    }

    if (this.phase === 'round_clear') {
      this.phaseTimer += dt;
      if (this.phaseTimer >= 1.15) {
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

    if (this.phase === 'spot_bug') {
      for (const card of this.cards) {
        if (Math.abs(p.x - card.x) <= card.w * 0.52 && Math.abs(p.y - card.y) <= card.h * 0.52) {
          if (card.isBug) {
            card.shake = 0.9;
            this.phase = 'fix_bug';
            this.buildFixChoices(card);
            this.hint.setConfig(null);
            audio.playBubble();
            const correctChoice = this.fixChoices.find((f) => f.isCorrect);
            if (this.roundIndex === 0 && correctChoice) {
              this.hint.setEnabled(true);
              this.hint.setConfig({ mode: 'tap', x1: correctChoice.x, y1: correctChoice.y });
            }
          } else {
            card.confirmedOk = true;
            card.bounce = 0.9;
            audio.playDing();
          }
          return;
        }
      }
      return;
    }

    if (this.phase === 'fix_bug') {
      for (const ch of this.fixChoices) {
        if (Math.abs(p.x - ch.x) <= ch.w * 0.52 && Math.abs(p.y - ch.y) <= ch.h * 0.52) {
          if (ch.isCorrect) {
            const bugCard = this.cards.find((c) => c.isBug);
            if (bugCard) {
              bugCard.fixed = true;
              bugCard.bounce = 1;
              if (bugCard.rightItem) bugCard.shownItem = bugCard.rightItem;
              if (bugCard.targetNum !== undefined) bugCard.shownNum = bugCard.targetNum;
              this.particles.burst(bugCard.x, bugCard.y, 24, ['#FFD54F', '#66BB6A', '#FF80AB'], {
                shape: 'star',
                minSize: 8,
                maxSize: 15
              });
            }
            this.robotBounce = 1;
            this.phase = 'round_clear';
            this.phaseTimer = 0;
            this.hint.setConfig(null);
            audio.playDing();
            audio.playChirp(1.15);
          } else {
            ch.shake = 1;
            audio.playBubble();
          }
          return;
        }
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
  }

  private drawCountItems(ctx: CanvasRenderingContext2D, sprite: SpriteKey, count: number, cx: number, cy: number, maxSpread: number): void {
    const cols = count <= 3 ? count : 3;
    const rows = count > 3 ? 2 : 1;
    const spacing = Math.min(54, maxSpread / Math.max(1, cols));
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const rowCols = row === 0 ? cols : count - cols;
      const rx = cx - ((rowCols - 1) * spacing) * 0.5 + col * spacing;
      const ry = rows === 1 ? cy : row === 0 ? cy - 22 : cy + 22;
      drawSpriteContained(ctx, sprite, rx, ry, 44, 44);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#EDE7F6',
      skyBottom: '#F8F6FF',
      hillColor: '#C5E1A5',
      groundTop: '#AED581',
      groundBottom: '#8BC34A'
    }, 430);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.2 + i) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x, c.y - 8 + bob);
        if (c.id === 'food_mix') {
          drawSpriteContained(ctx, 'hide-bunny', -44, 0, 96, 96);
          drawSpriteContained(ctx, 'car-firetruck', 46, 8, 92, 78);
        } else if (c.id === 'habitat_mix') {
          drawSpriteContained(ctx, 'hab-ocean', 0, 0, 140, 108);
          drawSpriteContained(ctx, 'puzzle-airplane', 0, 0, 88, 72);
        } else {
          ctx.fillStyle = '#66BB6A';
          ctx.font = 'bold 54px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('3', -44, 2);
          drawSpriteContained(ctx, 'ing-strawberry', 34, 0, 62, 62);
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    drawRoundDots(ctx, this.phase === 'celebrate' ? TOTAL_ROUNDS : this.roundIndex, TOTAL_ROUNDS, 46);

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawRobotCheckIcon);
      this.homeButton.render(ctx);
      return;
    }

    // Cards on top
    for (const card of this.cards) {
      const s = 1 + Math.sin(card.bounce * Math.PI) * 0.08;
      const shakeAngle = card.shake > 0 ? Math.sin(card.shake * Math.PI * 5) * 0.08 : 0;
      const isHighlightedBug = this.phase === 'fix_bug' && card.isBug;

      ctx.save();
      ctx.translate(card.x, card.y);
      ctx.scale(s, s);
      ctx.rotate(shakeAngle);

      ctx.fillStyle = 'rgba(40, 50, 75, 0.16)';
      ctx.beginPath();
      ctx.roundRect(-card.w * 0.5, -card.h * 0.5 + 10, card.w, card.h, 28);
      ctx.fill();

      ctx.fillStyle = card.fixed || card.confirmedOk ? '#F1F8E9' : isHighlightedBug ? '#FFF3E0' : '#FFFFFF';
      ctx.strokeStyle = card.fixed || card.confirmedOk ? '#66BB6A' : isHighlightedBug ? '#FF7043' : '#B0BEC5';
      ctx.lineWidth = isHighlightedBug || card.fixed ? 7 : 4.5;
      ctx.beginPath();
      ctx.roundRect(-card.w * 0.5, -card.h * 0.5, card.w, card.h, 28);
      ctx.fill();
      ctx.stroke();

      if (card.bgSprite) {
        const bg = getSprite(card.bgSprite);
        if (bg) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(-card.w * 0.5 + 10, -card.h * 0.5 + 10, card.w - 20, card.h - 20, 20);
          ctx.clip();
          ctx.drawImage(bg, -card.w * 0.5 + 10, -card.h * 0.5 + 10, card.w - 20, card.h - 20);
          ctx.restore();
        }
        if (card.shownItem) {
          drawSpriteContained(ctx, card.shownItem, 0, 12, 118, 102);
        }
      } else if (card.topSprite && card.shownItem) {
        drawSpriteContained(ctx, card.topSprite, -42, 0, 104, 104);
        drawSpriteContained(ctx, card.shownItem, 52, 16, 94, 94);
      } else if (card.targetNum !== undefined && card.shownNum !== undefined && card.countSprite) {
        ctx.fillStyle = '#FF7043';
        ctx.font = 'bold 54px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(card.targetNum), 0, -64);
        this.drawCountItems(ctx, card.countSprite, card.shownNum, 0, 26, 170);
      }

      if (card.confirmedOk || card.fixed) {
        ctx.fillStyle = '#58B957';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(card.w * 0.5 - 22, -card.h * 0.5 + 22, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(card.w * 0.5 - 30, -card.h * 0.5 + 22);
        ctx.lineTo(card.w * 0.5 - 23, -card.h * 0.5 + 29);
        ctx.lineTo(card.w * 0.5 - 13, -card.h * 0.5 + 15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Robot helper at bottom-left
    const rbHop = Math.sin(this.robotBounce * Math.PI) * 20;
    drawSpriteContained(ctx, 'robot-helper', 180, 515 - rbHop, 160, 170);

    // Fix choices when bug spotted
    if (this.phase === 'fix_bug') {
      for (const ch of this.fixChoices) {
        const shakeAngle = ch.shake > 0 ? Math.sin(ch.shake * Math.PI * 5) * 0.1 : 0;
        ctx.save();
        ctx.translate(ch.x, ch.y);
        ctx.rotate(shakeAngle);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#42A5F5';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-ch.w * 0.5, -ch.h * 0.5, ch.w, ch.h, 26);
        ctx.fill();
        ctx.stroke();

        if (ch.sprite) {
          drawSpriteContained(ctx, ch.sprite, 0, 0, 112, 102);
        } else if (ch.countNum !== undefined && ch.countSprite) {
          this.drawCountItems(ctx, ch.countSprite, ch.countNum, 0, 0, 155);
        }
        ctx.restore();
      }
    }

    this.homeButton.render(ctx);
  }
}
