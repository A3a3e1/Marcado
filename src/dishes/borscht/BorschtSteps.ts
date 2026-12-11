import { audio } from '../../engine/audio';
import {
  drawEndDishButtons,
  drawFlame,
  END_HOME_BTN,
  END_REPLAY_BTN,
  hitTestCircle
} from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { DishStep, FlowContext } from '../shared/StepTypes';
import {
  drawBorschtBowl,
  drawBorschtIcon,
  drawBorschtVeggieSlice,
  drawEnamelPot
} from './borschtRenderer';
import { BORSCHT_VEGGIES, BorschtState, BorschtVeggieType } from './borschtState';

const POT_X = 640;
const POT_Y = 365;

const VEGGIE_BOWLS: { type: BorschtVeggieType; x: number; y: number; r: number }[] =
  BORSCHT_VEGGIES.map((type, idx) => ({
    type,
    x: 225 + idx * 185,
    y: 605,
    r: 64
  }));

export class BorschtPotStep implements DishStep {
  private readonly state: BorschtState;
  private ctx!: FlowContext;
  private time = 0;
  private bubbleTimer = 0;
  private dragging: {
    type: BorschtVeggieType;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  constructor(state: BorschtState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.time = 0;
    this.bubbleTimer = 0;
    this.dragging = null;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: VEGGIE_BOWLS[0].x, y1: VEGGIE_BOWLS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.inPot.length >= 4;
  }

  public update(dt: number): void {
    this.time += dt;
    this.bubbleTimer += dt;
    if (this.bubbleTimer >= 0.45) {
      this.bubbleTimer = 0;
      this.ctx.particles.spawnSteam(POT_X, POT_Y - 85, 160);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // Stove flame under pot
    for (const fx of [-90, 0, 90]) {
      drawFlame(ctx, POT_X + fx, POT_Y + 135, 0.75, this.time + fx * 0.02);
    }

    drawEnamelPot(ctx, this.state, POT_X, POT_Y, this.time * 0.4);

    for (const bowl of VEGGIE_BOWLS) {
      ctx.save();
      ctx.translate(bowl.x, bowl.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E57373';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawBorschtVeggieSlice(ctx, bowl.type, -12, 6, 1.05, -0.3);
      drawBorschtVeggieSlice(ctx, bowl.type, 14, -4, 1.05, 0.4);
      ctx.restore();
    }

    if (this.dragging) {
      drawBorschtVeggieSlice(ctx, this.dragging.type, this.dragging.x, this.dragging.y, 1.45, 0);
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const bowl of VEGGIE_BOWLS) {
      if (hitTestCircle(bowl, p.x, p.y, 14)) {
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

    if (d.moved && Math.hypot(p.x - POT_X, p.y - (POT_Y - 30)) > 260) return;

    this.state.inPot.push({
      type: d.type,
      angle: Math.random() * Math.PI * 2,
      dist: 0.2 + Math.random() * 0.68,
      rot: Math.random() * Math.PI * 2
    });
    if (d.type === 'beet' || d.type === 'tomato') {
      this.state.rubyLevel = Math.min(1, this.state.rubyLevel + 0.25);
    } else {
      this.state.rubyLevel = Math.min(1, this.state.rubyLevel + 0.08);
    }

    audio.playSplash();
    this.ctx.particles.burst(POT_X, POT_Y - 65, 10, ['#FFFFFF', '#FFCDD2', '#E53935'], {
      minSpeed: 60,
      maxSpeed: 190,
      minSize: 5,
      maxSize: 10,
      life: 0.5
    });
  }
}

export class BorschtStirStep implements DishStep {
  private readonly state: BorschtState;
  private ctx!: FlowContext;
  private progress = 0;
  private swirlAngle = 0;
  private spoonX = POT_X + 75;
  private spoonY = POT_Y - 95;
  private isStirring = false;
  private autoWhirl = 0;
  private dragAccum = 0;
  private steamTimer = 0;
  private completed = false;
  private autoAdvance = 0;
  private time = 0;

  constructor(state: BorschtState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.progress = 0;
    this.swirlAngle = 0;
    this.spoonX = POT_X + 75;
    this.spoonY = POT_Y - 95;
    this.isStirring = false;
    this.autoWhirl = 0;
    this.dragAccum = 0;
    this.steamTimer = 0;
    this.completed = false;
    this.autoAdvance = 0;
    this.time = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'rub',
      x1: POT_X - 90,
      y1: POT_Y - 75,
      x2: POT_X + 90,
      y2: POT_Y - 55
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.progress >= 1;
  }

  public update(dt: number): void {
    this.time += dt;
    this.steamTimer += dt;
    if (this.steamTimer >= 0.25) {
      this.steamTimer = 0;
      this.ctx.particles.spawnSteam(POT_X, POT_Y - 95, 170);
    }

    if (this.autoWhirl > 0) {
      this.autoWhirl = Math.max(0, this.autoWhirl - dt);
      const t = 1 - this.autoWhirl / 0.35;
      const a = t * Math.PI * 2;
      this.spoonX = POT_X + Math.cos(a) * 85;
      this.spoonY = POT_Y - 65 + Math.sin(a) * 28;
      this.swirlAngle += dt * 7;
    } else if (!this.isStirring) {
      this.spoonX += (POT_X + 90 - this.spoonX) * Math.min(1, dt * 8);
      this.spoonY += (POT_Y - 95 - this.spoonY) * Math.min(1, dt * 8);
    }

    if (this.completed) {
      this.autoAdvance += dt;
      if (this.autoAdvance >= 0.95) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    for (const fx of [-90, 0, 90]) {
      drawFlame(ctx, POT_X + fx, POT_Y + 135, 0.85, this.time + fx * 0.02);
    }

    drawEnamelPot(ctx, this.state, POT_X, POT_Y, this.swirlAngle);

    // Wooden stirring spoon
    ctx.save();
    ctx.translate(this.spoonX, this.spoonY);
    ctx.rotate(0.35);
    ctx.fillStyle = '#D69E68';
    ctx.strokeStyle = '#8A5224';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-8, -120, 16, 125, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 10, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  public onPointerDown(p: PointerState): void {
    if (Math.hypot(p.x - POT_X, p.y - POT_Y) > 260) return;
    this.isStirring = true;
    this.dragAccum = 0;
    this.spoonX = p.x;
    this.spoonY = p.y;
    this.autoWhirl = 0.35;
    this.applyStir(0.18, p.x, p.y);
  }

  public onPointerMove(p: PointerState): void {
    if (!this.isStirring) return;
    this.spoonX = p.x;
    this.spoonY = p.y;
    const dist = Math.hypot(p.dx, p.dy);
    this.swirlAngle += dist * 0.02;
    this.dragAccum += dist;
    if (this.dragAccum >= 52) {
      this.dragAccum = 0;
      this.applyStir(0.11, p.x, p.y);
    }
  }

  public onPointerUp(_p: PointerState): void {
    this.isStirring = false;
  }

  private applyStir(amount: number, fx: number, fy: number): void {
    if (this.completed) {
      audio.playBubble();
      return;
    }

    this.progress = Math.min(1, this.progress + amount);
    this.state.rubyLevel = Math.max(this.state.rubyLevel, Math.min(1, 0.35 + this.progress * 0.65));
    audio.playBubble();
    this.ctx.particles.burst(fx, fy, 5, ['#FFCDD2', '#FFFFFF'], {
      minSpeed: 30,
      maxSpeed: 110,
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });

    if (this.progress >= 1 && !this.completed) {
      this.completed = true;
      this.autoAdvance = 0;
      this.state.rubyLevel = 1;
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.burst(POT_X, POT_Y - 70, 18, ['#FFD166', '#E53935', '#FFFFFF'], {
        shape: 'star',
        minSize: 8,
        maxSize: 15
      });
    }
  }
}

const SOUR_CREAM_BTN = { x: 205, y: 295, r: 68 };
const DILL_BTN = { x: 205, y: 475, r: 68 };

export class BorschtEatStep implements DishStep {
  private readonly state: BorschtState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private ctx!: FlowContext;

  private spoonfulsEaten = 0;
  private bounce = 0;
  private steamTimer = 0;
  private finished = false;
  private time = 0;

  constructor(state: BorschtState, onReplay: () => void, onGoHome: () => void) {
    this.state = state;
    this.onReplay = onReplay;
    this.onGoHome = onGoHome;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.spoonfulsEaten = 0;
    this.bounce = 0;
    this.steamTimer = 0;
    this.finished = false;
    this.time = 0;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: 680, y1: 400 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false;
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.bounce > 0) this.bounce = Math.max(0, this.bounce - dt * 3.5);
    if (!this.finished) {
      this.steamTimer += dt;
      if (this.steamTimer >= 0.25) {
        this.steamTimer = 0;
        this.ctx.particles.spawnSteam(680, 340, 140);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    if (!this.finished) {
      const scale = 1.04 + Math.sin(this.bounce * Math.PI * 3) * 0.05 * this.bounce;
      drawBorschtBowl(ctx, this.state, 680, 415, scale, this.spoonfulsEaten);

      // Sour cream garnish bowl
      ctx.save();
      ctx.translate(SOUR_CREAM_BTN.x, SOUR_CREAM_BTN.y);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = this.state.hasSourCream ? '#66BB6A' : '#90CAF9';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, SOUR_CREAM_BTN.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E0E0E0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0.2, Math.PI * 1.6);
      ctx.stroke();
      ctx.restore();

      // Dill garnish bowl
      ctx.save();
      ctx.translate(DILL_BTN.x, DILL_BTN.y);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = this.state.hasDill ? '#66BB6A' : '#81C784';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, DILL_BTN.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#52B788';
      for (const [dx, dy, a] of [
        [-14, -6, 0.4],
        [12, 6, -0.5],
        [-4, 14, 0.2],
        [8, -12, 0.8]
      ]) {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else {
      drawEndDishButtons(ctx, this.time, drawBorschtIcon);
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

    if (hitTestCircle(SOUR_CREAM_BTN, p.x, p.y, 12)) {
      this.state.hasSourCream = true;
      audio.playSplash();
      this.ctx.particles.burst(680, 410, 10, ['#FFFFFF', '#FFF8E1'], {
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
      return;
    }

    if (hitTestCircle(DILL_BTN, p.x, p.y, 12)) {
      this.state.hasDill = true;
      audio.playPop(1.2);
      this.ctx.particles.burst(680, 410, 10, ['#52B788', '#95D5B2'], {
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
      return;
    }

    if (Math.hypot(p.x - 680, p.y - 415) > 250) return;

    this.spoonfulsEaten++;
    this.bounce = 1;
    audio.playSlurp();
    this.ctx.particles.burst(p.x, p.y - 10, 8, ['#B71C3C', '#FF8FAB', '#FFFDF7'], {
      shape: 'heart',
      minSpeed: 50,
      maxSpeed: 160,
      minSize: 7,
      maxSize: 13,
      gravity: -70,
      life: 0.85
    });

    if (this.spoonfulsEaten >= 6) {
      this.finished = true;
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.confetti(640, 340, 64);
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}
