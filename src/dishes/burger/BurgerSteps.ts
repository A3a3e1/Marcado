import { audio } from '../../engine/audio';
import { TastingCharacter } from '../../engine/character';
import {
  drawEndDishButtons,
  drawFlame,
  END_HOME_BTN,
  END_REPLAY_BTN,
  hitTestCircle
} from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { getSprite } from '../../engine/sprites';
import { DishStep, FlowContext } from '../shared/StepTypes';
import { drawBurgerIcon, drawBurgerIngredientSlice, drawBurgerStack } from './burgerRenderer';
import { BURGER_LAYERS, BurgerLayerType, BurgerState } from './burgerState';

const PAN_X = 640;
const PAN_Y = 415;

export class FryPattyStep implements DishStep {
  private readonly state: BurgerState;
  private ctx!: FlowContext;

  private cookTimer = 0;
  private flipAnim = 0; // 0 = in pan, >0 = airborne spin
  private isFlipping = false;
  private sizzleTimer = 0;
  private steamTimer = 0;
  private time = 0;
  private autoAdvanceTimer = 0;
  private swipeStartY: number | null = null;

  constructor(state: BurgerState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.cookTimer = 0;
    this.flipAnim = 0;
    this.isFlipping = false;
    this.sizzleTimer = 0;
    this.steamTimer = 0;
    this.time = 0;
    this.autoAdvanceTimer = 0;
    this.swipeStartY = null;
    this.state.pattyFlipped = false;
    this.state.pattyCooked = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: PAN_X, y1: PAN_Y - 15 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.pattyFlipped && this.state.pattyCooked >= 0.95;
  }

  public update(dt: number): void {
    this.time += dt;
    this.cookTimer += dt;
    this.state.pattyCooked = Math.min(1, this.cookTimer / 3.4);

    if (this.isFlipping) {
      this.flipAnim += dt * 1.9;
      if (this.flipAnim >= 1) {
        this.flipAnim = 0;
        this.isFlipping = false;
        this.state.pattyFlipped = true;
        audio.playSizzle();
        this.ctx.particles.burst(PAN_X, PAN_Y - 15, 10, ['#FFD166', '#A1522B'], {
          shape: 'crumb',
          minSpeed: 70,
          maxSpeed: 190,
          minSize: 5,
          maxSize: 10,
          life: 0.45
        });
      }
    } else {
      this.sizzleTimer += dt;
      if (this.sizzleTimer >= 1.1) {
        this.sizzleTimer = 0;
        audio.playSizzle();
      }
      this.steamTimer += dt;
      if (this.steamTimer >= 0.22) {
        this.steamTimer = 0;
        this.ctx.particles.spawnSteam(PAN_X, PAN_Y - 55, 110);
      }
    }

    if (this.state.pattyFlipped && this.state.pattyCooked >= 1 && !this.isFlipping) {
      this.autoAdvanceTimer += dt;
      if (this.autoAdvanceTimer >= 1.1) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // Stove burner base + dancing flames
    ctx.save();
    ctx.fillStyle = '#455A64';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(PAN_X - 210, PAN_Y + 95, 420, 48, 18);
    ctx.fill();
    ctx.stroke();

    for (const fx of [-120, -40, 40, 120]) {
      drawFlame(ctx, PAN_X + fx, PAN_Y + 92, 0.85, this.time + fx * 0.02);
    }
    ctx.restore();

    // Frying pan handle
    ctx.save();
    ctx.fillStyle = '#37474F';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(PAN_X + 185, PAN_Y - 18, 210, 38, 18);
    ctx.fill();
    ctx.stroke();

    // Pan body
    ctx.fillStyle = '#546E7A';
    ctx.beginPath();
    ctx.ellipse(PAN_X, PAN_Y + 12, 225, 112, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#37474F';
    ctx.beginPath();
    ctx.ellipse(PAN_X, PAN_Y - 4, 200, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Patty (airborne flip arc + spin or sizzling in pan)
    const arcY = this.isFlipping ? Math.sin(this.flipAnim * Math.PI) * 210 : 0;
    const scaleY = this.isFlipping ? Math.cos(this.flipAnim * Math.PI * 2) : 1;
    const pattyColor = this.state.pattyFlipped
      ? '#6D351E'
      : this.state.pattyCooked > 0.4
        ? '#9B563A'
        : '#C96B59';

    ctx.save();
    ctx.translate(PAN_X, PAN_Y - 8 - arcY);
    ctx.scale(1, Math.max(0.25, Math.abs(scaleY)));

    const pattySprite = getSprite('ing-patty');
    if (pattySprite) {
      ctx.drawImage(pattySprite, -125, -82, 250, 164);
      if (!this.state.pattyFlipped && this.state.pattyCooked < 0.7) {
        ctx.fillStyle = `rgba(255, 165, 150, ${(0.7 - this.state.pattyCooked) * 0.32})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 112, 56, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = pattyColor;
      ctx.strokeStyle = '#4A2212';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 122, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (this.state.pattyFlipped) {
        ctx.strokeStyle = '#3B180B';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        for (const sx of [-55, 0, 55]) {
          ctx.beginPath();
          ctx.moveTo(sx - 18, -32);
          ctx.lineTo(sx + 18, 32);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  public onPointerDown(p: PointerState): void {
    if (Math.hypot(p.x - PAN_X, p.y - PAN_Y) <= 230) {
      this.swipeStartY = p.y;
    }
  }

  public onPointerMove(p: PointerState): void {
    if (this.swipeStartY !== null && this.swipeStartY - p.y > 40) {
      this.swipeStartY = null;
      this.triggerFlip();
    }
  }

  public onPointerUp(_p: PointerState): void {
    if (this.swipeStartY !== null) {
      this.swipeStartY = null;
      this.triggerFlip();
    }
  }

  private triggerFlip(): void {
    if (this.isFlipping) return;
    this.isFlipping = true;
    this.flipAnim = 0;
    audio.playFlip();
    this.ctx.hint.setConfig(null);
  }
}

const STACK_X = 640;
const STACK_Y = 400;

interface StackBowl {
  type: BurgerLayerType;
  x: number;
  y: number;
  r: number;
}

const STACK_BOWLS: StackBowl[] = BURGER_LAYERS.map((type, idx) => ({
  type,
  x: 160 + idx * 166,
  y: 568,
  r: 58
}));

interface DragLayer {
  type: BurgerLayerType;
  x: number;
  y: number;
  startX: number;
  startY: number;
  moved: boolean;
}

export class BurgerStackStep implements DishStep {
  private readonly state: BurgerState;
  private ctx!: FlowContext;
  private dragging: DragLayer | null = null;
  private closingBun = false;
  private topBunOffsetY = -260;
  private pendingAdvanceDone: (() => void) | null = null;

  constructor(state: BurgerState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.dragging = null;
    this.closingBun = false;
    this.topBunOffsetY = -260;
    this.pendingAdvanceDone = null;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'tap',
      x1: STACK_BOWLS[0].x,
      y1: STACK_BOWLS[0].y
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.layers.length >= 3 && !this.closingBun;
  }

  public onBeforeAdvance(done: () => void): boolean {
    if (this.closingBun) return true;
    this.closingBun = true;
    this.topBunOffsetY = -260;
    this.pendingAdvanceDone = done;
    return true;
  }

  public update(dt: number): void {
    for (const l of this.state.layers) {
      if (l.bounce > 0) l.bounce = Math.max(0, l.bounce - dt * 3);
    }
    if (this.closingBun) {
      this.topBunOffsetY += (0 - this.topBunOffsetY) * Math.min(1, dt * 11);
      if (Math.abs(this.topBunOffsetY) < 4) {
        this.topBunOffsetY = 0;
        this.closingBun = false;
        audio.playPop(1.25);
        this.ctx.particles.burst(STACK_X, STACK_Y - this.state.layers.length * 22, 12, ['#FFD166', '#FFFFFF'], {
          shape: 'star',
          minSize: 6,
          maxSize: 12,
          life: 0.5
        });
        const done = this.pendingAdvanceDone;
        this.pendingAdvanceDone = null;
        done?.();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawBurgerStack(ctx, this.state, STACK_X, STACK_Y, 1, {
      showTopBun: this.closingBun,
      topBunOffsetY: this.topBunOffsetY
    });

    for (const bowl of STACK_BOWLS) {
      ctx.save();
      ctx.translate(bowl.x, bowl.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E0B489';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBurgerIngredientSlice(ctx, bowl.type, 0, 0, 1.05, 0);
      ctx.restore();
    }

    if (this.dragging) {
      drawBurgerIngredientSlice(ctx, this.dragging.type, this.dragging.x, this.dragging.y, 1.8, 0);
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.closingBun) return;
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

const BURGER_EAT_X = 515;

export class BurgerEatStep implements DishStep {
  private readonly state: BurgerState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();
  private ctx!: FlowContext;

  private bitesTaken = 0;
  private bounce = 0;
  private finished = false;
  private time = 0;

  constructor(state: BurgerState, onReplay: () => void, onGoHome: () => void) {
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
    this.ctx.hint.setConfig({ mode: 'tap', x1: BURGER_EAT_X, y1: 380 });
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
      // Plate
      ctx.save();
      ctx.translate(BURGER_EAT_X, 480);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 230, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, 225, 72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const scale = 1.12 + Math.sin(this.bounce * Math.PI * 3) * 0.06 * this.bounce;
      drawBurgerStack(ctx, this.state, BURGER_EAT_X, 455, scale, {
        showTopBun: true,
        bitesTaken: this.bitesTaken
      });
    } else {
      drawEndDishButtons(ctx, this.time, drawBurgerIcon, 'dish-burger');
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

    if (Math.hypot(p.x - BURGER_EAT_X, p.y - 380) > 280) return;

    this.bitesTaken++;
    this.bounce = 1;
    this.character.triggerEat();
    audio.playCrunch();
    this.ctx.particles.burst(p.x, p.y, 12, ['#F2B56B', '#7A3E24', '#FFD15C', '#6BCB54'], {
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
