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

const SOUR_CREAM_BTN = { x: 165, y: 295, r: 64 };
const DILL_BTN = { x: 165, y: 475, r: 64 };
const BOWL_EAT_X = 555;
const BOWL_EAT_Y = 420;
const BORSCHT_CHAR_X = 1045;
const BORSCHT_CHAR_Y = 415;

export class BorschtEatStep implements DishStep {
  private readonly state: BorschtState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();
  private ctx!: FlowContext;

  private spoonfulsEaten = 0;
  private bounce = 0;
  private steamTimer = 0;
  private spoonAnim = 0; // 0 = resting, >0 = scooping to mouth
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
    this.spoonAnim = 0;
    this.finished = false;
    this.time = 0;
    this.character.reset();
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: BOWL_EAT_X, y1: 400 });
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
    if (this.spoonAnim > 0) {
      this.spoonAnim = Math.max(0, this.spoonAnim - dt * 1.65);
    }
    if (!this.finished) {
      this.steamTimer += dt;
      if (this.steamTimer >= 0.25) {
        this.steamTimer = 0;
        this.ctx.particles.spawnSteam(BOWL_EAT_X, 340, 140);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.character.render(ctx, BORSCHT_CHAR_X, BORSCHT_CHAR_Y, 0.95);

    if (!this.finished) {
      const scale = 1.0 + Math.sin(this.bounce * Math.PI * 3) * 0.05 * this.bounce;
      drawBorschtBowl(ctx, this.state, BOWL_EAT_X, BOWL_EAT_Y, scale, this.spoonfulsEaten);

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
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E0E0E0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0.2, Math.PI * 1.6);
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

      // Animated wooden spoon scooping borscht to character's mouth
      drawEatingSpoon(ctx, this.spoonAnim);
    } else {
      drawEndDishButtons(ctx, this.time, drawBorschtIcon, 'dish-borscht');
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
      this.ctx.particles.burst(BOWL_EAT_X, BOWL_EAT_Y - 10, 10, ['#FFFFFF', '#FFF8E1'], {
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
      return;
    }

    if (hitTestCircle(DILL_BTN, p.x, p.y, 12)) {
      this.state.hasDill = true;
      audio.playPop(1.2);
      this.ctx.particles.burst(BOWL_EAT_X, BOWL_EAT_Y - 10, 10, ['#52B788', '#95D5B2'], {
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
      return;
    }

    if (Math.hypot(p.x - BOWL_EAT_X, p.y - BOWL_EAT_Y) > 250) return;

    this.spoonfulsEaten++;
    this.bounce = 1;
    this.spoonAnim = 1;
    this.character.triggerEat();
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
      this.character.celebrate();
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.confetti(640, 340, 64);
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}

function drawEatingSpoon(ctx: CanvasRenderingContext2D, anim: number): void {
  // anim goes 1 -> 0: 1..0.25 arcs from bowl to bear mouth, 0.25..0 returns
  let sx = BOWL_EAT_X + 150;
  let sy = BOWL_EAT_Y - 85;
  let angle = -0.35;
  let hasSoup = false;

  if (anim > 0) {
    const progress = 1 - anim;
    if (progress < 0.72) {
      const t = progress / 0.72;
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      sx = BOWL_EAT_X + (BORSCHT_CHAR_X - 42 - BOWL_EAT_X) * ease;
      sy = BOWL_EAT_Y - 10 + (BORSCHT_CHAR_Y + 2 - (BOWL_EAT_Y - 10)) * ease - Math.sin(t * Math.PI) * 110;
      angle = -0.25 + ease * 0.25;
      hasSoup = t < 0.85;
    } else {
      const t = (progress - 0.72) / 0.28;
      sx = BORSCHT_CHAR_X - 42 + (BOWL_EAT_X + 150 - (BORSCHT_CHAR_X - 42)) * t;
      sy = BORSCHT_CHAR_Y + 2 + (BOWL_EAT_Y - 85 - (BORSCHT_CHAR_Y + 2)) * t;
      angle = -0.35 * t;
    }
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angle);

  // Wooden handle
  ctx.fillStyle = '#D69E68';
  ctx.strokeStyle = '#8A5224';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(14, -9, 108, 18, 9);
  ctx.fill();
  ctx.stroke();

  // Spoon bowl
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (hasSoup) {
    ctx.fillStyle = '#B71C3C';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
