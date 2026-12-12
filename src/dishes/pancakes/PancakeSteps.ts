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
  drawPancakeIcon,
  drawPancakeStack,
  drawPancakeToppingItem
} from './pancakeRenderer';
import { PANCAKE_TOPPINGS, PancakeState, PancakeToppingType } from './pancakeState';

const PAN_X = 435;
const PAN_Y = 430;
const PLATE_X = 935;
const PLATE_Y = 450;

export class PancakeFryStep implements DishStep {
  private readonly state: PancakeState;
  private ctx!: FlowContext;

  private cookTimer = 0;
  private flying = false;
  private flyT = 0;
  private time = 0;
  private sizzleTimer = 0;
  private autoAdvanceTimer = 0;
  private swipeStartY: number | null = null;

  constructor(state: PancakeState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.cookTimer = 0;
    this.flying = false;
    this.flyT = 0;
    this.time = 0;
    this.sizzleTimer = 0;
    this.autoAdvanceTimer = 0;
    this.swipeStartY = null;
    this.state.pancakesCooked = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: PAN_X, y1: PAN_Y - 15 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.pancakesCooked >= 2;
  }

  public update(dt: number): void {
    this.time += dt;

    if (this.flying) {
      this.flyT += dt * 1.8;
      if (this.flyT >= 1) {
        this.flying = false;
        this.flyT = 0;
        this.cookTimer = 0;
        this.state.pancakesCooked++;
        audio.playPop(1.1 + this.state.pancakesCooked * 0.1);
        this.ctx.particles.burst(PLATE_X, PLATE_Y - 25, 10, ['#FFD166', '#F7C873'], {
          shape: 'star',
          minSize: 6,
          maxSize: 12,
          life: 0.5
        });
      }
    } else if (this.state.pancakesCooked < 3) {
      this.cookTimer += dt;
      this.sizzleTimer += dt;
      if (this.sizzleTimer >= 1.2) {
        this.sizzleTimer = 0;
        audio.playSizzle();
      }
    }

    if (this.state.pancakesCooked >= 3) {
      this.autoAdvanceTimer += dt;
      if (this.autoAdvanceTimer >= 0.9) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // Burner + flames under pan
    for (const fx of [-85, 0, 85]) {
      drawFlame(ctx, PAN_X + fx, PAN_Y + 95, 0.8, this.time + fx * 0.02);
    }

    // Frying pan
    ctx.save();
    ctx.fillStyle = '#37474F';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(PAN_X - 310, PAN_Y - 18, 150, 36, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#546E7A';
    ctx.beginPath();
    ctx.ellipse(PAN_X, PAN_Y + 12, 185, 88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#37474F';
    ctx.beginPath();
    ctx.ellipse(PAN_X, PAN_Y - 4, 162, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Plate stack on right
    drawPancakeStack(ctx, this.state, PLATE_X, PLATE_Y, 0.92);

    // Pancake currently in pan or flying onto plate
    if (this.flying) {
      const t = this.flyT;
      const x = PAN_X + (PLATE_X - PAN_X) * t;
      const arc = Math.sin(t * Math.PI) * 240;
      const y = PAN_Y + (PLATE_Y - 30 - PAN_Y) * t - arc;
      const sy = Math.max(0.25, Math.abs(Math.cos(t * Math.PI * 2)));
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, sy);
      ctx.fillStyle = '#F7C873';
      ctx.strokeStyle = '#9C5C24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 128, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (this.state.pancakesCooked < 3) {
      const cookedRatio = Math.min(1, this.cookTimer / 1.4);
      const isReady = this.cookTimer >= 0.7;

      // Golden readiness halo on pan once ready to flip
      if (isReady) {
        const glowPulse = 0.35 + Math.sin(this.time * 7) * 0.2;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 209, 102, ${glowPulse})`;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(PAN_X, PAN_Y - 6, 138, 52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(PAN_X, PAN_Y - 6);
      ctx.fillStyle = cookedRatio > 0.5 ? '#F7C873' : '#FFF1C2';
      ctx.strokeStyle = '#B87A4B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 128, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute bubbles appearing as it cooks
      if (cookedRatio > 0.35) {
        ctx.fillStyle = 'rgba(217, 138, 60, 0.45)';
        for (const [bx, by] of [
          [-45, -10],
          [30, 8],
          [10, -14],
          [-20, 14]
        ]) {
          ctx.beginPath();
          ctx.arc(bx, by, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Cooking progress ring above pan
      const ringR = 34;
      ctx.save();
      ctx.translate(PAN_X, PAN_Y - 125);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, ringR + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FFE0B2';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isReady ? '#66BB6A' : '#F59E0B';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + cookedRatio * Math.PI * 2);
      ctx.stroke();

      // Little upward flip arrow inside ring once ready
      if (isReady) {
        ctx.strokeStyle = '#43A047';
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(0, -12);
        ctx.moveTo(-9, -3);
        ctx.lineTo(0, -12);
        ctx.lineTo(9, -3);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.state.pancakesCooked >= 3 || this.flying) return;
    if (Math.hypot(p.x - PAN_X, p.y - PAN_Y) <= 210) {
      this.swipeStartY = p.y;
    }
  }

  public onPointerMove(p: PointerState): void {
    if (this.swipeStartY !== null && this.swipeStartY - p.y > 38) {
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
    if (this.flying || this.state.pancakesCooked >= 3) return;
    if (this.cookTimer < 0.7) {
      audio.playPop(0.85);
      return;
    }
    this.flying = true;
    this.flyT = 0;
    audio.playFlip();
    this.ctx.hint.setConfig(null);
  }
}

const TOP_BOWLS: { type: PancakeToppingType; x: number; y: number; r: number }[] =
  PANCAKE_TOPPINGS.map((type, idx) => ({
    type,
    x: 225 + idx * 185,
    y: 605,
    r: 66
  }));

export class PancakeTopStep implements DishStep {
  private readonly state: PancakeState;
  private ctx!: FlowContext;
  private dragging: {
    type: PancakeToppingType;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  constructor(state: PancakeState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.dragging = null;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: TOP_BOWLS[0].x, y1: TOP_BOWLS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.hasSyrup || this.state.hasButter || this.state.toppings.length >= 1;
  }

  public update(dt: number): void {
    for (const t of this.state.toppings) {
      if (t.bounce > 0) t.bounce = Math.max(0, t.bounce - dt * 3);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPancakeStack(ctx, this.state, 640, 385, 1.05);

    for (const bowl of TOP_BOWLS) {
      ctx.save();
      ctx.translate(bowl.x, bowl.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawPancakeToppingItem(ctx, bowl.type, 0, 0, 1.3);
      ctx.restore();
    }

    if (this.dragging) {
      drawPancakeToppingItem(ctx, this.dragging.type, this.dragging.x, this.dragging.y, 1.5);
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const bowl of TOP_BOWLS) {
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

    if (d.moved && Math.hypot(p.x - 640, p.y - 340) > 250) return;

    if (d.type === 'syrup') {
      this.state.hasSyrup = true;
      audio.playSplash();
      this.ctx.particles.burst(640, 290, 10, ['#D97706', '#FBBF24'], {
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
      return;
    }

    if (d.type === 'butter') {
      this.state.hasButter = true;
      audio.playPop(1.15);
      this.ctx.particles.burst(640, 280, 8, ['#FFE066', '#FFFFFF'], {
        shape: 'star',
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
      return;
    }

    if (this.state.toppings.length >= 18) {
      this.state.toppings.shift();
    }
    this.state.toppings.push({
      type: d.type,
      nx: (Math.random() - 0.5) * 1.5,
      ny: (Math.random() - 0.5) * 0.9,
      rot: (Math.random() - 0.5) * 0.5,
      bounce: 1
    });
    audio.playPop(1.2);
    this.ctx.particles.burst(640, 290, 7, ['#FFD166', '#EF473A', '#3B5BDB'], {
      shape: 'star',
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });
  }
}

const PANCAKE_EAT_X = 515;

export class PancakeEatStep implements DishStep {
  private readonly state: PancakeState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();
  private ctx!: FlowContext;

  private bitesTaken = 0;
  private bounce = 0;
  private finished = false;
  private time = 0;

  constructor(state: PancakeState, onReplay: () => void, onGoHome: () => void) {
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
    this.ctx.hint.setConfig({ mode: 'tap', x1: PANCAKE_EAT_X, y1: 380 });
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
      const scale = 1.12 + Math.sin(this.bounce * Math.PI * 3) * 0.06 * this.bounce;
      drawPancakeStack(ctx, this.state, PANCAKE_EAT_X, 445, scale, {
        bitesTaken: this.bitesTaken
      });
    } else {
      drawEndDishButtons(ctx, this.time, drawPancakeIcon, 'dish-pancakes');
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

    if (Math.hypot(p.x - PANCAKE_EAT_X, p.y - 385) > 270) return;

    this.bitesTaken++;
    this.bounce = 1;
    this.character.triggerEat();
    audio.playCrunch();
    this.ctx.particles.burst(p.x, p.y, 12, ['#F7C873', '#D97706', '#EF473A'], {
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

    if (this.bitesTaken >= 5) {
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
