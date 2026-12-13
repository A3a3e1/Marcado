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
import { drawCake, drawCakeDecorItem, drawCakeIcon } from './cakeRenderer';
import {
  CAKE_DECORS,
  CakeDecorType,
  CakeState,
  FROSTING_FLAVORS,
  FrostingFlavor,
  getFrostingColor
} from './cakeState';

export class CakeBakeStep implements DishStep {
  private readonly state: CakeState;
  private ctx!: FlowContext;
  private started = false;
  private timer = 0;
  private time = 0;
  private doneTimer = 0;

  constructor(state: CakeState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.started = false;
    this.timer = 0;
    this.time = 0;
    this.doneTimer = 0;
    this.state.bakeRise = 0;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: 640, y1: 420 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false;
  }

  public update(dt: number): void {
    this.time += dt;
    if (!this.started) return;

    if (this.timer < 3.8) {
      this.timer += dt;
      this.state.bakeRise = Math.min(1, this.timer / 3.8);
      if (this.timer >= 3.8) {
        audio.playDing();
        this.ctx.particles.burst(640, 370, 18, ['#FFD166', '#FF8FAB', '#FFFFFF'], {
          shape: 'star',
          minSpeed: 90,
          maxSpeed: 240,
          minSize: 7,
          maxSize: 14
        });
      }
    } else {
      this.doneTimer += dt;
      if (this.doneTimer >= 1.0) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const ox = 640;
    const oy = 395;

    ctx.save();
    ctx.translate(ox, oy);

    // Pastel pink baking oven
    ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
    ctx.beginPath();
    ctx.roundRect(-245, -180, 490, 395, 42);
    ctx.fill();

    ctx.fillStyle = '#FFCAD4';
    ctx.strokeStyle = '#D87A90';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-240, -190, 480, 390, 42);
    ctx.fill();
    ctx.stroke();

    // Knobs at top
    for (const kx of [-120, 0, 120]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(kx, -145, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Oven window
    ctx.fillStyle = this.started ? '#5D352A' : '#3E2723';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-180, -95, 360, 235, 26);
    ctx.fill();
    ctx.stroke();

    // Warm glow inside when baking
    if (this.started) {
      const glow = 0.45 + Math.sin(this.time * 8) * 0.12;
      ctx.fillStyle = `rgba(255, 185, 80, ${glow})`;
      ctx.beginPath();
      ctx.roundRect(-174, -89, 348, 223, 22);
      ctx.fill();
    }

    // Cake rising inside pan
    const riseH = 44 + this.state.bakeRise * 62;
    ctx.fillStyle = '#F7C59F';
    ctx.strokeStyle = '#B87A4B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-115, 70 - riseH, 230, riseH + 22, [34, 34, 12, 12]);
    ctx.fill();
    ctx.stroke();

    // Baking tin
    ctx.fillStyle = '#90A4AE';
    ctx.strokeStyle = '#546E7A';
    ctx.beginPath();
    ctx.roundRect(-125, 48, 250, 48, 12);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Circular baking progress ring above oven
    if (this.started && this.timer < 3.8) {
      const r = 40;
      ctx.save();
      ctx.translate(ox, 145);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FCE4EC';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#F06292';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + this.state.bakeRise * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FF9800';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.started) return;
    if (Math.hypot(p.x - 640, p.y - 395) <= 280) {
      this.started = true;
      this.ctx.hint.setConfig(null);
      audio.playPop(1.1);
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}

const FROST_BOWLS: { flavor: FrostingFlavor; x: number; y: number; r: number }[] =
  FROSTING_FLAVORS.map((flavor, idx) => ({
    flavor,
    x: 190,
    y: 195 + idx * 125,
    r: 56
  }));

export class CakeFrostStep implements DishStep {
  private readonly state: CakeState;
  private ctx!: FlowContext;
  private isSpreading = false;
  private dragAccum = 0;
  private spatulaX = 870;
  private spatulaY = 270;
  private fanfarePlayed = false;
  private time = 0;

  constructor(state: CakeState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.isSpreading = false;
    this.dragAccum = 0;
    this.spatulaX = 890;
    this.spatulaY = 270;
    this.fanfarePlayed = false;
    this.time = 0;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'rub', x1: 580, y1: 350, x2: 780, y2: 350 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.frostingProgress >= 0.45;
  }

  public update(dt: number): void {
    this.time += dt;
    if (!this.isSpreading) {
      this.spatulaX += (920 - this.spatulaX) * Math.min(1, dt * 8);
      this.spatulaY += (275 - this.spatulaY) * Math.min(1, dt * 8);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawCake(ctx, this.state, 685, 415, 1.05, this.time);

    for (const b of FROST_BOWLS) {
      const selected = this.state.frostingFlavor === b.flavor;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = selected ? '#66BB6A' : '#D7B99D';
      ctx.lineWidth = selected ? 6 : 4;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = getFrostingColor(b.flavor);
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Spatula
    ctx.save();
    ctx.translate(this.spatulaX, this.spatulaY);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#ECEFF1';
    ctx.strokeStyle = '#607D8B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-22, -16, 85, 32, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = getFrostingColor(this.state.frostingFlavor);
    ctx.beginPath();
    ctx.roundRect(-14, -10, 34, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#FF7B54';
    ctx.beginPath();
    ctx.roundRect(62, -11, 75, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  public onPointerDown(p: PointerState): void {
    for (const b of FROST_BOWLS) {
      if (hitTestCircle(b, p.x, p.y, 12)) {
        this.state.frostingFlavor = b.flavor;
        audio.playPop(1.1);
        return;
      }
    }
    if (Math.hypot(p.x - 685, p.y - 405) <= 240) {
      this.isSpreading = true;
      this.spatulaX = p.x;
      this.spatulaY = p.y;
      this.applyFrost(0.18, p.x, p.y);
    }
  }

  public onPointerMove(p: PointerState): void {
    if (!this.isSpreading) return;
    this.spatulaX = p.x;
    this.spatulaY = p.y;
    this.dragAccum += Math.hypot(p.dx, p.dy);
    if (this.dragAccum >= 44) {
      this.dragAccum = 0;
      this.applyFrost(0.11, p.x, p.y);
    }
  }

  public onPointerUp(_p: PointerState): void {
    this.isSpreading = false;
  }

  private applyFrost(amount: number, fx: number, fy: number): void {
    this.state.frostingProgress = Math.min(1, this.state.frostingProgress + amount);
    audio.playSpread();
    this.ctx.particles.burst(fx, fy, 5, [getFrostingColor(this.state.frostingFlavor), '#FFFFFF'], {
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });

    if (this.state.frostingProgress >= 0.65 && !this.fanfarePlayed) {
      this.state.frostingProgress = 1;
      this.fanfarePlayed = true;
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.burst(685, 360, 18, ['#FFD166', getFrostingColor(this.state.frostingFlavor)], {
        shape: 'star',
        minSize: 8,
        maxSize: 15
      });
    }
  }
}

const DECOR_BOWLS: { type: CakeDecorType; x: number; y: number; r: number }[] = CAKE_DECORS.map(
  (type, idx) => ({
    type,
    x: 225 + idx * 185,
    y: 565,
    r: 62
  })
);

export class CakeDecorateStep implements DishStep {
  private readonly state: CakeState;
  private ctx!: FlowContext;
  private time = 0;
  private dragging: {
    type: CakeDecorType;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  constructor(state: CakeState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.time = 0;
    this.dragging = null;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: DECOR_BOWLS[0].x, y1: DECOR_BOWLS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.decors.length >= 3;
  }

  public update(dt: number): void {
    this.time += dt;
    for (const d of this.state.decors) {
      if (d.bounce > 0) d.bounce = Math.max(0, d.bounce - dt * 2.8);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawCake(ctx, this.state, 640, 325, 0.98, this.time);

    for (const bowl of DECOR_BOWLS) {
      ctx.save();
      ctx.translate(bowl.x, bowl.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#F48FB1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawCakeDecorItem(ctx, bowl.type, 0, bowl.type === 'candle' ? 14 : 0, 1.25, 0, true, this.time);
      ctx.restore();
    }

    if (this.dragging) {
      drawCakeDecorItem(
        ctx,
        this.dragging.type,
        this.dragging.x,
        this.dragging.y,
        1.45,
        0,
        true,
        this.time
      );
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const bowl of DECOR_BOWLS) {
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

    let nx = (Math.random() - 0.5) * 1.5;
    let ny = (Math.random() - 0.5) * 0.9;
    if (d.moved) {
      if (Math.hypot(p.x - 640, p.y - 315) > 260) return;
      nx = Math.max(-0.88, Math.min(0.88, (p.x - 640) / 140));
      ny = Math.max(-0.6, Math.min(0.6, (p.y - 285) / 40));
    }

    if (this.state.decors.length >= 24) {
      this.state.decors.shift();
    }
    this.state.decors.push({
      type: d.type,
      nx,
      ny,
      rot: d.type === 'candle' ? 0 : (Math.random() - 0.5) * 0.4,
      bounce: 1
    });

    audio.playPop(1.2);
    this.ctx.particles.burst(640 + nx * 135, 280, 7, ['#FFD166', '#FF8FAB'], {
      shape: 'star',
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });
  }
}

const CAKE_EAT_X = 515;

export class CakeEatStep implements DishStep {
  private readonly state: CakeState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();
  private ctx!: FlowContext;

  private bitesTaken = 0;
  private bounce = 0;
  private finished = false;
  private time = 0;

  constructor(state: CakeState, onReplay: () => void, onGoHome: () => void) {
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
    const hasCandles = this.state.decors.some((d) => d.type === 'candle');
    this.state.candlesLit = hasCandles;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: CAKE_EAT_X, y1: 350 });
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
      drawCake(ctx, this.state, CAKE_EAT_X, 425, scale, this.time, {
        bitesTaken: this.bitesTaken
      });
    } else {
      drawEndDishButtons(ctx, this.time, drawCakeIcon, 'dish-cake');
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

    if (Math.hypot(p.x - CAKE_EAT_X, p.y - 380) > 290) return;

    // First tap blows out birthday candles if lit!
    if (this.state.candlesLit) {
      this.state.candlesLit = false;
      this.character.triggerBlow();
      audio.playBlow();
      for (const d of this.state.decors) {
        if (d.type === 'candle') {
          this.ctx.particles.spawnSteam(CAKE_EAT_X + d.nx * 150, 290, 20);
        }
      }
      this.ctx.particles.burst(CAKE_EAT_X, 300, 12, ['#FFFFFF', '#FFD166'], {
        shape: 'star',
        minSize: 6,
        maxSize: 12,
        life: 0.65
      });
      return;
    }

    this.bitesTaken++;
    this.bounce = 1;
    this.character.triggerEat();
    audio.playCrunch();
    this.ctx.particles.burst(p.x, p.y, 12, ['#F7C59F', '#FF8FAB', '#FFD166'], {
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
