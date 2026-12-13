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
import { drawSaladBowl, drawSaladIcon, drawSaladItem } from './saladRenderer';
import { SALAD_ITEMS, SaladItemType, SaladState } from './saladState';

const BOWL_X = 640;
const BOWL_Y = 345;

const SALAD_BOWLS: { type: SaladItemType; x: number; y: number; r: number }[] = SALAD_ITEMS.map(
  (type, idx) => ({
    type,
    x: 160 + idx * 166,
    y: 568,
    r: 58
  })
);

export class SaladBowlStep implements DishStep {
  private readonly state: SaladState;
  private ctx!: FlowContext;
  private dragging: {
    type: SaladItemType;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  constructor(state: SaladState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.dragging = null;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: SALAD_BOWLS[0].x, y1: SALAD_BOWLS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.inBowl.length >= 4;
  }

  public update(dt: number): void {
    for (const item of this.state.inBowl) {
      if (item.bounce > 0) item.bounce = Math.max(0, item.bounce - dt * 3);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawSaladBowl(ctx, this.state, BOWL_X, BOWL_Y, 1.0, 0);

    for (const bowl of SALAD_BOWLS) {
      ctx.save();
      ctx.translate(bowl.x, bowl.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#81C784';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawSaladItem(ctx, bowl.type, 0, 0, 1.45, 0);
      ctx.restore();
    }

    if (this.dragging) {
      drawSaladItem(ctx, this.dragging.type, this.dragging.x, this.dragging.y, 1.85, 0);
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const bowl of SALAD_BOWLS) {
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

    if (!d.moved || Math.hypot(p.x - BOWL_X, p.y - BOWL_Y) < 260) {
      if (this.state.inBowl.length >= 22) {
        this.state.inBowl.shift();
      }
      this.state.inBowl.push({
        type: d.type,
        angle: Math.random() * Math.PI * 2,
        dist: 0.15 + Math.random() * 0.72,
        rot: Math.random() * Math.PI * 2,
        bounce: 1
      });
      audio.playPop(1.1 + (this.state.inBowl.length % 5) * 0.06);
      this.ctx.particles.burst(BOWL_X, BOWL_Y - 25, 8, ['#6BCB54', '#EF473A', '#FFD15C'], {
        shape: 'star',
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
    }
  }
}

export class SaladTossStep implements DishStep {
  private readonly state: SaladState;
  private ctx!: FlowContext;
  private progress = 0;
  private swirlAngle = 0;
  private spoonX = BOWL_X + 75;
  private spoonY = BOWL_Y - 60;
  private isTossing = false;
  private autoWhirl = 0;
  private dragAccum = 0;
  private completed = false;
  private autoAdvance = 0;

  constructor(state: SaladState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.progress = 0;
    this.swirlAngle = 0;
    this.spoonX = BOWL_X + 75;
    this.spoonY = BOWL_Y - 60;
    this.isTossing = false;
    this.autoWhirl = 0;
    this.dragAccum = 0;
    this.completed = false;
    this.autoAdvance = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'rub',
      x1: BOWL_X - 95,
      y1: BOWL_Y - 30,
      x2: BOWL_X + 95,
      y2: BOWL_Y + 20
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.progress >= 1;
  }

  public update(dt: number): void {
    if (this.autoWhirl > 0) {
      this.autoWhirl = Math.max(0, this.autoWhirl - dt);
      const t = 1 - this.autoWhirl / 0.35;
      const a = t * Math.PI * 2;
      this.spoonX = BOWL_X + Math.cos(a) * 90;
      this.spoonY = BOWL_Y - 20 + Math.sin(a) * 32;
      this.swirlAngle += dt * 7.5;
    } else if (!this.isTossing) {
      this.spoonX += (BOWL_X + 95 - this.spoonX) * Math.min(1, dt * 8);
      this.spoonY += (BOWL_Y - 65 - this.spoonY) * Math.min(1, dt * 8);
    }

    if (this.completed) {
      this.autoAdvance += dt;
      if (this.autoAdvance >= 0.9) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawSaladBowl(ctx, this.state, BOWL_X, BOWL_Y + 45, 1.05, this.swirlAngle);

    // Pair of wooden salad servers
    for (const [offsetX, rot] of [
      [-18, -0.25],
      [18, 0.35]
    ]) {
      ctx.save();
      ctx.translate(this.spoonX + offsetX, this.spoonY);
      ctx.rotate(rot);
      ctx.fillStyle = '#D9934C';
      ctx.strokeStyle = '#7A441A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-7, -110, 14, 115, 7);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 12, 18, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  public onPointerDown(p: PointerState): void {
    if (Math.hypot(p.x - BOWL_X, p.y - (BOWL_Y + 25)) > 260) return;
    this.isTossing = true;
    this.dragAccum = 0;
    this.spoonX = p.x;
    this.spoonY = p.y;
    this.autoWhirl = 0.35;
    this.applyToss(0.18, p.x, p.y);
  }

  public onPointerMove(p: PointerState): void {
    if (!this.isTossing) return;
    this.spoonX = p.x;
    this.spoonY = p.y;
    const dist = Math.hypot(p.dx, p.dy);
    this.swirlAngle += dist * 0.022;
    this.dragAccum += dist;
    if (this.dragAccum >= 50) {
      this.dragAccum = 0;
      this.applyToss(0.11, p.x, p.y);
    }
  }

  public onPointerUp(_p: PointerState): void {
    this.isTossing = false;
  }

  private applyToss(amount: number, fx: number, fy: number): void {
    if (this.completed) {
      audio.playSquish();
      return;
    }

    this.progress = Math.min(1, this.progress + amount);
    if (this.progress > 0.3) {
      this.state.hasOil = true;
    }
    audio.playSquish();
    this.ctx.particles.burst(fx, fy, 6, ['#6BCB54', '#FFD166', '#EF473A'], {
      shape: 'star',
      minSpeed: 40,
      maxSpeed: 130,
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });

    if (this.progress >= 1 && !this.completed) {
      this.completed = true;
      this.autoAdvance = 0;
      this.state.hasOil = true;
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.burst(BOWL_X, BOWL_Y, 18, ['#FFD166', '#66BB6A', '#FFFFFF'], {
        shape: 'star',
        minSize: 8,
        maxSize: 15
      });
    }
  }
}

const SALAD_EAT_X = 525;
const SALAD_EAT_Y = 415;
const SALAD_CHAR_X = 1045;
const SALAD_CHAR_Y = 415;

export class SaladEatStep implements DishStep {
  private readonly state: SaladState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();
  private ctx!: FlowContext;

  private forkfulsEaten = 0;
  private bounce = 0;
  private forkAnim = 0;
  private pickedType: SaladItemType = 'tomato';
  private finished = false;
  private time = 0;

  constructor(state: SaladState, onReplay: () => void, onGoHome: () => void) {
    this.state = state;
    this.onReplay = onReplay;
    this.onGoHome = onGoHome;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.forkfulsEaten = 0;
    this.bounce = 0;
    this.forkAnim = 0;
    this.pickedType = this.state.inBowl[0]?.type ?? 'tomato';
    this.finished = false;
    this.time = 0;
    this.character.reset();
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: SALAD_EAT_X, y1: 395 });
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
    if (this.forkAnim > 0) this.forkAnim = Math.max(0, this.forkAnim - dt * 1.65);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.character.render(ctx, SALAD_CHAR_X, SALAD_CHAR_Y, 0.95);

    if (!this.finished) {
      const scale = 1.0 + Math.sin(this.bounce * Math.PI * 3) * 0.05 * this.bounce;
      drawSaladBowl(ctx, this.state, SALAD_EAT_X, SALAD_EAT_Y, scale, 0, this.forkfulsEaten);
      drawEatingFork(ctx, this.forkAnim, this.pickedType);
    } else {
      drawEndDishButtons(ctx, this.time, drawSaladIcon, 'dish-salad');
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

    if (Math.hypot(p.x - SALAD_EAT_X, p.y - SALAD_EAT_Y) > 250) return;

    const item = this.state.inBowl[this.forkfulsEaten % Math.max(1, this.state.inBowl.length)];
    this.pickedType = item?.type ?? 'tomato';

    this.forkfulsEaten++;
    this.bounce = 1;
    this.forkAnim = 1;
    this.character.triggerEat();
    audio.playCrunch();
    this.ctx.particles.burst(p.x, p.y - 10, 8, ['#6BCB54', '#EF473A', '#FFD15C'], {
      shape: 'heart',
      minSpeed: 50,
      maxSpeed: 160,
      minSize: 7,
      maxSize: 13,
      gravity: -70,
      life: 0.85
    });

    if (this.forkfulsEaten >= 12) {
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

function drawEatingFork(
  ctx: CanvasRenderingContext2D,
  anim: number,
  pickedType: SaladItemType
): void {
  let fx = SALAD_EAT_X + 150;
  let fy = SALAD_EAT_Y - 85;
  let angle = -0.35;
  let hasVeggie = false;

  if (anim > 0) {
    const progress = 1 - anim;
    if (progress < 0.72) {
      const t = progress / 0.72;
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      fx = SALAD_EAT_X + (SALAD_CHAR_X - 42 - SALAD_EAT_X) * ease;
      fy = SALAD_EAT_Y - 10 + (SALAD_CHAR_Y + 2 - (SALAD_EAT_Y - 10)) * ease - Math.sin(t * Math.PI) * 110;
      angle = -0.25 + ease * 0.25;
      hasVeggie = t < 0.85;
    } else {
      const t = (progress - 0.72) / 0.28;
      fx = SALAD_CHAR_X - 42 + (SALAD_EAT_X + 150 - (SALAD_CHAR_X - 42)) * t;
      fy = SALAD_CHAR_Y + 2 + (SALAD_EAT_Y - 85 - (SALAD_CHAR_Y + 2)) * t;
      angle = -0.35 * t;
    }
  }

  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(angle);

  // Wooden handle
  ctx.fillStyle = '#D69E68';
  ctx.strokeStyle = '#8A5224';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, -9, 108, 18, 9);
  ctx.fill();
  ctx.stroke();

  // Fork tines
  ctx.strokeStyle = '#CFD8DC';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const ty of [-10, 0, 10]) {
    ctx.beginPath();
    ctx.moveTo(12, ty);
    ctx.lineTo(-24, ty);
    ctx.stroke();
  }

  if (hasVeggie) {
    drawSaladItem(ctx, pickedType, -16, 0, 0.9, 0.2);
  }

  ctx.restore();
}
