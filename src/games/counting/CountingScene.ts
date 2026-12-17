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
  drawModeCardBase,
  drawPastelBackdrop,
  drawRoundDots,
  drawSpriteContained,
  shuffleCopy
} from '../shared/gameUi';

type CountingMode = 'dots_5' | 'dots_10' | 'free_10';
type ScenePhase = 'mode_pick' | 'entering' | 'playing' | 'departing' | 'celebrate';

interface SupplyItem {
  id: number;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  used: boolean;
}

interface FloatingBubble {
  num: number;
  x: number;
  y: number;
  life: number;
}

const MODE_CARDS: { id: CountingMode; x: number; y: number; w: number; h: number; bg: string; border: string; stars: number }[] = [
  { id: 'dots_5', x: 280, y: 365, w: 310, h: 245, bg: '#F2FAED', border: '#66BB6A', stars: 1 },
  { id: 'dots_10', x: 640, y: 365, w: 310, h: 245, bg: '#FFF8EB', border: '#FFB300', stars: 2 },
  { id: 'free_10', x: 1000, y: 365, w: 310, h: 245, bg: '#EFF6FF', border: '#42A5F5', stars: 3 }
];

const CARGO_SPRITES: SpriteKey[] = [
  'ing-strawberry',
  'ing-carrot',
  'ing-banana',
  'ing-blueberry',
  'ing-tomato'
];

const SCALE_NOTES = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];
const TOTAL_ROUNDS = 5;
const CHECK_BTN = { x: 1105, y: 400, r: 54 };

export function drawCountingIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  // Bright wooden number block "1 2 3"
  ctx.fillStyle = '#FFF8EC';
  ctx.strokeStyle = '#FF9800';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-48, -40, 96, 80, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF7043';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1 2 3', 0, -10);

  drawSpriteContained(ctx, 'ing-strawberry', -26, 20, 28, 28);
  drawSpriteContained(ctx, 'ing-strawberry', 0, 20, 28, 28);
  drawSpriteContained(ctx, 'ing-strawberry', 26, 20, 28, 28);
  ctx.restore();
}

export class CountingScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: CountingMode = 'dots_5';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private modePress: Record<CountingMode, number> = { dots_5: 0, dots_10: 0, free_10: 0 };

  private targets: number[] = [];
  private roundIndex = 0;
  private targetCount = 3;
  private cargoSprite: SpriteKey = 'ing-strawberry';

  private trainOffsetX = 0;
  private loadedIds: number[] = [];
  private supplies: SupplyItem[] = [];
  private bubbles: FloatingBubble[] = [];
  private badgeShake = 0;

  private draggingId: number | null = null;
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
    this.bubbles = [];
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: MODE_CARDS[0].x, y1: MODE_CARDS[0].y });
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private startMode(selected: CountingMode): void {
    this.mode = selected;
    this.roundIndex = 0;
    this.particles.clear();
    if (selected === 'dots_5') {
      this.targets = shuffleCopy([1, 2, 3, 4, 5]);
    } else if (selected === 'dots_10') {
      this.targets = shuffleCopy([4, 5, 6, 7, 8, 9, 10]).slice(0, 5);
    } else {
      this.targets = shuffleCopy([2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 5);
    }
    this.setupRound();
  }

  private setupRound(): void {
    this.phase = 'entering';
    this.trainOffsetX = 1150;
    this.targetCount = this.targets[this.roundIndex];
    this.cargoSprite = CARGO_SPRITES[this.roundIndex % CARGO_SPRITES.length];
    this.loadedIds = [];
    this.bubbles = [];
    this.badgeShake = 0;
    this.draggingId = null;

    const supplyCount = this.mode === 'free_10' ? Math.min(12, this.targetCount + 2) : this.targetCount;
    const cols = Math.min(6, supplyCount);
    const rows = supplyCount > 6 ? 2 : 1;
    const spacing = 118;
    this.supplies = [];

    for (let i = 0; i < supplyCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const rowCols = row === 0 ? cols : supplyCount - cols;
      const rowStartX = VIRTUAL_WIDTH * 0.5 - ((rowCols - 1) * spacing) * 0.5;
      const sx = rowStartX + col * spacing;
      const sy = rows === 1 ? 535 : row === 0 ? 485 : 570;
      this.supplies.push({ id: i, x: sx, y: sy, homeX: sx, homeY: sy, used: false });
    }

    audio.playHonk();
  }

  private getSlotPos(idx: number, totalDots: number): { x: number; y: number } {
    const perRow = totalDots <= 5 ? totalDots : 5;
    const rows = totalDots <= 5 ? 1 : 2;
    const row = Math.floor(idx / 5);
    const col = idx % 5;
    const rowCols = row === 0 ? perRow : totalDots - 5;
    const spacing = 74;
    const centerX = 505 + this.trainOffsetX;
    const startX = centerX - ((rowCols - 1) * spacing) * 0.5;
    const baseY = rows === 1 ? 265 : row === 0 ? 232 : 292;
    return { x: startX + col * spacing, y: baseY };
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as CountingMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }
    if (this.badgeShake > 0) this.badgeShake = Math.max(0, this.badgeShake - dt * 3.5);

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      this.bubbles[i].life -= dt;
      this.bubbles[i].y -= dt * 52;
      if (this.bubbles[i].life <= 0) this.bubbles.splice(i, 1);
    }

    if (this.phase === 'entering') {
      this.trainOffsetX = Math.max(0, this.trainOffsetX - dt * 1300);
      if (this.trainOffsetX <= 0) {
        this.trainOffsetX = 0;
        this.phase = 'playing';
        if (this.roundIndex === 0 && this.supplies.length > 0) {
          this.hint.setEnabled(true);
          this.hint.setConfig({ mode: 'tap', x1: this.supplies[0].homeX, y1: this.supplies[0].homeY });
        }
      }
    } else if (this.phase === 'departing') {
      this.trainOffsetX -= dt * 960;
      if (this.trainOffsetX < -1250) {
        this.roundIndex++;
        if (this.roundIndex < TOTAL_ROUNDS) {
          this.setupRound();
        } else {
          this.phase = 'celebrate';
          this.hint.setConfig(null);
          audio.playFanfare();
          this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 70);
        }
      }
    }
  }

  private loadSupplyItem(item: SupplyItem): void {
    if (item.used || this.phase !== 'playing') return;
    if (this.mode !== 'free_10' && this.loadedIds.length >= this.targetCount) return;
    if (this.loadedIds.length >= 10) return;

    item.used = true;
    this.loadedIds.push(item.id);
    this.hint.setConfig(null);

    const count = this.loadedIds.length;
    const note = SCALE_NOTES[Math.min(SCALE_NOTES.length - 1, count - 1)];
    audio.playXylophoneNote(note);

    const pos = this.getSlotPos(count - 1, Math.max(this.targetCount, count));
    this.bubbles.push({ num: count, x: pos.x, y: pos.y - 25, life: 0.95 });
    this.particles.burst(pos.x, pos.y, 10, ['#FFD54F', '#66BB6A'], { shape: 'star', minSize: 6, maxSize: 11 });

    if (this.mode !== 'free_10' && count >= this.targetCount) {
      this.finishRound();
    }
  }

  private finishRound(): void {
    this.phase = 'departing';
    audio.playDing();
    audio.playHonk();
    this.particles.confetti(520, 260, 32);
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

    // Free-10 mode: Checkmark button + tap loaded item in trailer to unload
    if (this.mode === 'free_10') {
      if (this.loadedIds.length >= 1 && hitTestCircle(CHECK_BTN, p.x, p.y, 12)) {
        if (this.loadedIds.length === this.targetCount) {
          this.finishRound();
        } else {
          this.badgeShake = 1;
          audio.playBubble();
        }
        return;
      }
      for (let idx = this.loadedIds.length - 1; idx >= 0; idx--) {
        const pos = this.getSlotPos(idx, Math.max(this.targetCount, this.loadedIds.length));
        if (Math.hypot(p.x - pos.x, p.y - pos.y) <= 36) {
          const removedId = this.loadedIds.splice(idx, 1)[0];
          const sup = this.supplies.find((s) => s.id === removedId);
          if (sup) {
            sup.used = false;
            sup.x = sup.homeX;
            sup.y = sup.homeY;
          }
          audio.playPop(0.85);
          return;
        }
      }
    }

    for (const sup of this.supplies) {
      if (sup.used) continue;
      if (Math.hypot(p.x - sup.x, p.y - sup.y) <= 52) {
        this.draggingId = sup.id;
        this.dragOffsetX = sup.x - p.x;
        this.dragOffsetY = sup.y - p.y;
        this.dragStart = { x: p.x, y: p.y };
        this.dragMoved = false;
        audio.playPop(1.1);
        return;
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.phase !== 'playing' || this.draggingId === null || !p.isDown) return;

    const sup = this.supplies.find((s) => s.id === this.draggingId);
    if (!sup || sup.used) return;
    sup.x = p.x + this.dragOffsetX;
    sup.y = p.y + this.dragOffsetY;
    if (this.dragStart && Math.hypot(p.x - this.dragStart.x, p.y - this.dragStart.y) > 18) {
      this.dragMoved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (this.phase !== 'playing' || this.draggingId === null) {
      this.draggingId = null;
      return;
    }

    const sup = this.supplies.find((s) => s.id === this.draggingId);
    this.draggingId = null;
    if (!sup || sup.used) return;

    const overTrailer = Math.abs(sup.x - 505) < 250 && Math.abs(sup.y - 265) < 130;
    if (!this.dragMoved || overTrailer) {
      this.loadSupplyItem(sup);
    } else {
      sup.x = sup.homeX;
      sup.y = sup.homeY;
    }
  }

  private renderTractorAndTrailer(ctx: CanvasRenderingContext2D): void {
    const ox = this.trainOffsetX;

    // Hitch
    ctx.strokeStyle = '#455A64';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(715 + ox, 338);
    ctx.lineTo(790 + ox, 338);
    ctx.stroke();

    // Trailer bed
    ctx.save();
    ctx.translate(505 + ox, 265);
    ctx.fillStyle = '#FFF8E1';
    ctx.strokeStyle = '#FFB300';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-225, -80, 450, 152, 24);
    ctx.fill();
    ctx.stroke();

    for (const wx of [-150, 150]) {
      ctx.fillStyle = '#37474F';
      ctx.beginPath();
      ctx.arc(wx, 82, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      ctx.arc(wx, 82, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Dotted hint slots in dots_5 / dots_10
    if (this.mode !== 'free_10') {
      for (let i = 0; i < this.targetCount; i++) {
        const pos = this.getSlotPos(i, this.targetCount);
        ctx.save();
        ctx.strokeStyle = '#FFCA28';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Loaded cargo
    for (let i = 0; i < this.loadedIds.length; i++) {
      const pos = this.getSlotPos(i, Math.max(this.targetCount, this.loadedIds.length));
      drawSpriteContained(ctx, this.cargoSprite, pos.x, pos.y, 58, 58);
    }

    // Tractor sprite & target numeral badge
    drawSpriteContained(ctx, 'car-tractor', 865 + ox, 268, 200, 155);

    const shakeRot = this.badgeShake > 0 ? Math.sin(this.badgeShake * Math.PI * 6) * 0.14 : 0;
    ctx.save();
    ctx.translate(185 + ox, 255);
    ctx.rotate(shakeRot);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#FF7043';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF7043';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.targetCount), 0, 4);
    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#C5EBFE',
      skyBottom: '#F1FAFF',
      hillColor: '#AED581',
      groundTop: '#9CCC65',
      groundBottom: '#7CB342'
    }, 390);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.3 + i) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x, c.y - 8 + bob);
        ctx.fillStyle = c.border;
        ctx.font = 'bold 54px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.id === 'dots_5' ? '1..5' : '1..10', 0, -14);
        if (c.id !== 'free_10') {
          for (let d = -2; d <= 2; d++) {
            ctx.beginPath();
            ctx.arc(d * 24, 34, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          drawSpriteContained(ctx, 'car-tractor', 0, 34, 72, 54);
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    drawRoundDots(ctx, this.phase === 'celebrate' ? TOTAL_ROUNDS : this.roundIndex, TOTAL_ROUNDS);

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawCountingIcon);
      this.homeButton.render(ctx);
      return;
    }

    this.renderTractorAndTrailer(ctx);

    // Supply pads
    for (const sup of this.supplies) {
      if (sup.used) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = '#DCE7DC';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sup.homeX, sup.homeY, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (this.draggingId !== sup.id) {
        drawSpriteContained(ctx, this.cargoSprite, sup.x, sup.y, 64, 64);
      }
    }

    if (this.draggingId !== null) {
      const dragged = this.supplies.find((s) => s.id === this.draggingId && !s.used);
      if (dragged) {
        drawSpriteContained(ctx, this.cargoSprite, dragged.x, dragged.y, 76, 76);
      }
    }

    // Checkmark submit button in free_10 mode
    if (this.mode === 'free_10' && this.phase === 'playing' && this.loadedIds.length >= 1) {
      const pulse = 1 + Math.sin(this.time * 5) * 0.06;
      ctx.save();
      ctx.translate(CHECK_BTN.x, CHECK_BTN.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#58B957';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, CHECK_BTN.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.lineTo(-4, 16);
      ctx.lineTo(20, -14);
      ctx.stroke();
      ctx.restore();
    }

    // Floating number bubbles on load
    for (const b of this.bubbles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.life * 1.6);
      ctx.fillStyle = '#FF7043';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(String(b.num), b.x, b.y);
      ctx.fillText(String(b.num), b.x, b.y);
      ctx.restore();
    }

    this.homeButton.render(ctx);
  }
}
