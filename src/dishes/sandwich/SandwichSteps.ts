import { audio } from '../../engine/audio';
import { TastingCharacter } from '../../engine/character';
import {
  drawEndDishButtons,
  END_HOME_BTN,
  END_REPLAY_BTN,
  hitTestCircle
} from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { DishStep, FlowContext } from '../shared/StepTypes';
import {
  drawSandwichIcon,
  drawSandwichLayer,
  drawSandwichStack,
  drawToastSlice
} from './sandwichRenderer';
import { SANDWICH_LAYERS, SandwichLayerType, SandwichState } from './sandwichState';

const TOASTER_X = 640;
const TOASTER_Y = 420;

export class ToastBreadStep implements DishStep {
  private readonly state: SandwichState;
  private ctx!: FlowContext;
  private toasting = false;
  private toastTimer = 0;
  private popped = false;
  private popOffset = 0;
  private doneTimer = 0;

  constructor(state: SandwichState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.toasting = false;
    this.toastTimer = 0;
    this.popped = false;
    this.popOffset = 0;
    this.doneTimer = 0;
    this.state.toasted = false;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: TOASTER_X, y1: TOASTER_Y - 30 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false;
  }

  public update(dt: number): void {
    if (this.toasting && !this.popped) {
      this.toastTimer += dt;
      if (this.toastTimer >= 2.8) {
        this.popped = true;
        this.state.toasted = true;
        audio.playDing();
        this.ctx.particles.burst(TOASTER_X, TOASTER_Y - 120, 18, ['#FFD166', '#E8A85C', '#FFFFFF'], {
          shape: 'star',
          minSpeed: 90,
          maxSpeed: 240,
          minSize: 7,
          maxSize: 14
        });
      }
    } else if (this.popped) {
      this.popOffset += (1 - this.popOffset) * Math.min(1, dt * 12);
      this.doneTimer += dt;
      if (this.doneTimer >= 1.0) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const progress = Math.min(1, this.toastTimer / 2.8);
    const breadY = this.toasting && !this.popped
      ? TOASTER_Y - 38
      : this.popped
        ? TOASTER_Y - 135 - Math.sin(this.popOffset * Math.PI) * 35
        : TOASTER_Y - 110;

    // Two bread slices behind toaster front
    drawToastSlice(ctx, TOASTER_X - 48, breadY, 130, 135, this.popped ? 1 : progress * 0.7);
    drawToastSlice(ctx, TOASTER_X + 48, breadY + 6, 130, 135, this.popped ? 1 : progress * 0.7);

    // Cute mint-pastel toaster body
    ctx.save();
    ctx.translate(TOASTER_X, TOASTER_Y);

    ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
    ctx.beginPath();
    ctx.roundRect(-185, -45, 370, 200, 38);
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(0, -55, 0, 145);
    bodyGrad.addColorStop(0, '#98E2C6');
    bodyGrad.addColorStop(1, '#58B899');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#2D7D63';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-180, -55, 360, 195, 38);
    ctx.fill();
    ctx.stroke();

    // Glossy highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.roundRect(-155, -36, 220, 24, 12);
    ctx.fill();

    // Toaster lever on right side
    const leverY = this.toasting && !this.popped ? 68 : -10;
    ctx.fillStyle = '#FF7B54';
    ctx.strokeStyle = '#8D371B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(178, leverY, 34, 24, 12);
    ctx.fill();
    ctx.stroke();

    // Glowing indicator light
    ctx.fillStyle = this.toasting && !this.popped ? '#FF6D00' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-115, 78, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Circular progress ring while toasting
    if (this.toasting && !this.popped) {
      const r = 38;
      ctx.save();
      ctx.translate(TOASTER_X, 145);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFE0B2';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FF7B54';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.toasting || this.popped) return;
    if (Math.hypot(p.x - TOASTER_X, p.y - TOASTER_Y) <= 260) {
      this.toasting = true;
      this.ctx.hint.setConfig(null);
      audio.playPop(0.95);
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}

const STACK_X = 640;
const STACK_Y = 400;

const STACK_BOWLS: { type: SandwichLayerType; x: number; y: number; r: number }[] =
  SANDWICH_LAYERS.map((type, idx) => ({
    type,
    x: 160 + idx * 166,
    y: 568,
    r: 58
  }));

export class SandwichStackStep implements DishStep {
  private readonly state: SandwichState;
  private ctx!: FlowContext;
  private closingToast = false;
  private topToastOffsetY = -260;
  private pendingDone: (() => void) | null = null;
  private dragging: {
    type: SandwichLayerType;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  constructor(state: SandwichState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.closingToast = false;
    this.topToastOffsetY = -260;
    this.pendingDone = null;
    this.dragging = null;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: STACK_BOWLS[0].x, y1: STACK_BOWLS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.layers.length >= 3 && !this.closingToast;
  }

  public onBeforeAdvance(done: () => void): boolean {
    if (this.closingToast) return true;
    this.closingToast = true;
    this.topToastOffsetY = -260;
    this.pendingDone = done;
    return true;
  }

  public update(dt: number): void {
    for (const l of this.state.layers) {
      if (l.bounce > 0) l.bounce = Math.max(0, l.bounce - dt * 3);
    }
    if (this.closingToast) {
      this.topToastOffsetY += (0 - this.topToastOffsetY) * Math.min(1, dt * 11);
      if (Math.abs(this.topToastOffsetY) < 4) {
        this.topToastOffsetY = 0;
        this.closingToast = false;
        audio.playPop(1.25);
        this.ctx.particles.burst(STACK_X, STACK_Y - this.state.layers.length * 22, 12, ['#FFD166', '#FFFFFF'], {
          shape: 'star',
          minSize: 6,
          maxSize: 12,
          life: 0.5
        });
        const done = this.pendingDone;
        this.pendingDone = null;
        done?.();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawSandwichStack(ctx, this.state, STACK_X, STACK_Y, 1, {
      showTopToast: this.closingToast,
      topToastOffsetY: this.topToastOffsetY
    });

    for (const bowl of STACK_BOWLS) {
      ctx.save();
      ctx.translate(bowl.x, bowl.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#98E2C6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawSandwichLayer(ctx, bowl.type, 0, 0, 1.0, false);
      ctx.restore();
    }

    if (this.dragging) {
      drawSandwichLayer(ctx, this.dragging.type, this.dragging.x, this.dragging.y, 1.4, false);
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.closingToast) return;
    for (const bowl of STACK_BOWLS) {
      if (hitTestCircle(bowl, p.x, p.y, 12)) {
        this.dragging = {
          type: bowl.type,
          x: p.x,
          y: p.y,
          startX: p.x,
          startY: p.y,
          moved: false
        };
        audio.playPop(1.0);
        return;
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    if (!this.dragging) return;
    this.dragging.x = p.x;
    this.dragging.y = p.y;
    if (Math.hypot(p.x - this.dragging.startX, p.y - this.dragging.startY) > 18) {
      this.dragging.moved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    if (!this.dragging) return;
    const d = this.dragging;
    this.dragging = null;

    if (!d.moved || Math.hypot(p.x - STACK_X, p.y - (STACK_Y - 80)) < 250) {
      if (this.state.layers.length >= 7) {
        this.state.layers.shift();
      }
      this.state.layers.push({ type: d.type, bounce: 1 });
      audio.playPop(1.1 + this.state.layers.length * 0.05);
      this.ctx.particles.burst(STACK_X, STACK_Y - this.state.layers.length * 20, 8, ['#FFD166', '#FFFFFF'], {
        shape: 'star',
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
    }
  }
}

const SANDWICH_EAT_X = 515;

export class SandwichEatStep implements DishStep {
  private readonly state: SandwichState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();
  private ctx!: FlowContext;

  private bitesTaken = 0;
  private bounce = 0;
  private finished = false;
  private time = 0;

  constructor(state: SandwichState, onReplay: () => void, onGoHome: () => void) {
    this.state = state;
    this.onReplay = onReplay;
    this.onGoHome = onGoHome;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.bitesTaken = 0;
    this.bounce = 0;
    this.finished = false;
    this.time = 0;
    this.character.reset();
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: SANDWICH_EAT_X, y1: 380 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false;
  }

  public update(dt: number): void {
    this.time += dt;
    this.character.update(dt);
    if (this.bounce > 0) this.bounce = Math.max(0, this.bounce - dt * 3.5);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.character.render(ctx, 1045, 415, 0.95);

    if (!this.finished) {
      ctx.save();
      ctx.translate(SANDWICH_EAT_X, 480);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 230, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#98E2C6';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, 225, 72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const scale = 1.12 + Math.sin(this.bounce * Math.PI * 3) * 0.06 * this.bounce;
      drawSandwichStack(ctx, this.state, SANDWICH_EAT_X, 455, scale, {
        showTopToast: true,
        bitesTaken: this.bitesTaken
      });
    } else {
      drawEndDishButtons(ctx, this.time, drawSandwichIcon, 'dish-sandwich');
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.finished) {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y, 12)) {
        audio.playPop(1.15);
        this.onReplay();
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y, 12)) {
        audio.playPop(1.0);
        this.onGoHome();
      }
      return;
    }

    if (Math.hypot(p.x - SANDWICH_EAT_X, p.y - 380) > 280) return;

    this.bitesTaken++;
    this.bounce = 1;
    this.character.triggerEat();
    audio.playCrunch();
    this.ctx.particles.burst(p.x, p.y, 12, ['#E8A85C', '#FFD15C', '#6BCB54', '#EF473A'], {
      shape: 'crumb',
      minSpeed: 80,
      maxSpeed: 230,
      minSize: 6,
      maxSize: 13
    });
    this.ctx.particles.burst(p.x, p.y - 25, 5, ['#FF595E', '#FF85A1'], {
      shape: 'heart',
      minSpeed: 50,
      maxSpeed: 150,
      minSize: 8,
      maxSize: 14,
      gravity: -80,
      life: 0.9
    });

    if (this.bitesTaken >= 10) {
      this.finished = true;
      this.character.celebrate();
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.confetti(640, 340, 64);
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}
