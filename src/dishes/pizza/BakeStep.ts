import { audio } from '../../engine/audio';
import { drawFlame } from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { drawPizza } from './pizzaRenderer';
import { PizzaStep, StepContext } from './PizzaStep';

type BakePhase = 'waiting' | 'sliding_in' | 'baking' | 'sliding_out' | 'done';

const PEEL_START_X = 305;
const PEEL_START_Y = 435;
const OVEN_X = 825;
const OVEN_Y = 360;
const BAKE_DURATION = 4.5;

export class BakeStep implements PizzaStep {
  private ctx!: StepContext;
  private phase: BakePhase = 'waiting';
  private pizzaX = PEEL_START_X;
  private pizzaY = PEEL_START_Y;
  private pizzaScale = 0.78;
  private isDragging = false;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  private bakeTimer = 0;
  private sizzleTimer = 0;
  private steamTimer = 0;
  private doorClosed = 0; // 0 = open, 1 = closed
  private doneTimer = 0;
  private time = 0;

  public enter(ctx: StepContext): void {
    this.ctx = ctx;
    this.phase = 'waiting';
    this.pizzaX = PEEL_START_X;
    this.pizzaY = PEEL_START_Y;
    this.pizzaScale = 0.78;
    this.isDragging = false;
    this.bakeTimer = 0;
    this.sizzleTimer = 0;
    this.steamTimer = 0;
    this.doorClosed = 0;
    this.doneTimer = 0;
    this.time = 0;
    this.ctx.state.bakeProgress = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'drag',
      x1: PEEL_START_X,
      y1: PEEL_START_Y,
      x2: OVEN_X,
      y2: OVEN_Y + 40
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false; // Auto-advances once baked!
  }

  public update(dt: number): void {
    this.time += dt;

    if (this.phase === 'sliding_in') {
      this.pizzaX += (OVEN_X - this.pizzaX) * Math.min(1, dt * 6);
      this.pizzaY += (OVEN_Y + 45 - this.pizzaY) * Math.min(1, dt * 6);
      this.pizzaScale += (0.58 - this.pizzaScale) * Math.min(1, dt * 6);

      if (Math.hypot(this.pizzaX - OVEN_X, this.pizzaY - (OVEN_Y + 45)) < 8) {
        this.pizzaX = OVEN_X;
        this.pizzaY = OVEN_Y + 45;
        this.phase = 'baking';
        audio.playSizzle();
      }
    } else if (this.phase === 'baking') {
      this.doorClosed = Math.min(1, this.doorClosed + dt * 4);
      this.bakeTimer += dt;
      this.ctx.state.bakeProgress = Math.min(1, this.bakeTimer / BAKE_DURATION);

      this.sizzleTimer += dt;
      if (this.sizzleTimer >= 1.15) {
        this.sizzleTimer = 0;
        audio.playSizzle();
      }

      if (this.bakeTimer >= BAKE_DURATION) {
        this.phase = 'sliding_out';
        this.ctx.state.bakeProgress = 1;
        audio.playDing();
        this.ctx.particles.burst(OVEN_X, OVEN_Y, 18, ['#FFD166', '#FF9F1C', '#FFFFFF'], {
          shape: 'star',
          minSpeed: 90,
          maxSpeed: 240,
          minSize: 7,
          maxSize: 14
        });
      }
    } else if (this.phase === 'sliding_out') {
      this.doorClosed = Math.max(0, this.doorClosed - dt * 4.5);
      if (this.doorClosed < 0.25) {
        this.pizzaX += (PEEL_START_X + 60 - this.pizzaX) * Math.min(1, dt * 5);
        this.pizzaY += (PEEL_START_Y - this.pizzaY) * Math.min(1, dt * 5);
        this.pizzaScale += (0.88 - this.pizzaScale) * Math.min(1, dt * 5);
      }
      this.steamTimer += dt;
      if (this.steamTimer >= 0.14) {
        this.steamTimer = 0;
        this.ctx.particles.spawnSteam(this.pizzaX, this.pizzaY - 70, 90);
      }

      if (Math.hypot(this.pizzaX - (PEEL_START_X + 60), this.pizzaY - PEEL_START_Y) < 12) {
        this.phase = 'done';
        this.doneTimer = 0;
      }
    } else if (this.phase === 'done') {
      this.steamTimer += dt;
      if (this.steamTimer >= 0.14) {
        this.steamTimer = 0;
        this.ctx.particles.spawnSteam(this.pizzaX, this.pizzaY - 70, 100);
      }
      this.doneTimer += dt;
      if (this.doneTimer >= 1.1) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // Draw cozy cartoon brick pizza oven
    drawBrickOven(ctx, OVEN_X, OVEN_Y, this.phase === 'baking', this.time, this.doorClosed);

    // Draw pizza inside oven if baking or sliding behind door
    if (this.phase === 'baking' || (this.phase === 'sliding_in' && this.pizzaX > 650)) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(OVEN_X - 155, OVEN_Y - 15, 310, 155, [130, 130, 16, 16]);
      ctx.clip();
      drawPizza(ctx, this.ctx.state, this.pizzaX, this.pizzaY, 210, { scale: this.pizzaScale });
      ctx.restore();

      // Re-draw oven door glass/overlay when closed
      if (this.doorClosed > 0.05) {
        drawOvenDoor(ctx, OVEN_X, OVEN_Y, this.doorClosed, this.ctx.state.bakeProgress, this.time);
      }
    } else {
      // Draw wooden pizza peel under pizza
      drawWoodenPeel(ctx, this.pizzaX, this.pizzaY, this.pizzaScale);
      drawPizza(ctx, this.ctx.state, this.pizzaX, this.pizzaY, 210, { scale: this.pizzaScale });
    }

    // Progress ring during baking
    if (this.phase === 'baking') {
      drawBakeProgressRing(ctx, OVEN_X, OVEN_Y - 190, this.ctx.state.bakeProgress);
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.phase !== 'waiting') return;

    const distToPizza = Math.hypot(p.x - this.pizzaX, p.y - this.pizzaY);
    if (distToPizza <= 190) {
      this.isDragging = true;
      this.dragOffsetX = this.pizzaX - p.x;
      this.dragOffsetY = this.pizzaY - p.y;
      audio.playPop(1.0);
      return;
    }

    // Tapping the oven mouth also sends the pizza in!
    if (Math.hypot(p.x - OVEN_X, p.y - (OVEN_Y + 35)) <= 170) {
      this.startBaking();
    }
  }

  public onPointerMove(p: PointerState): void {
    if (!this.isDragging || this.phase !== 'waiting') return;
    this.pizzaX = p.x + this.dragOffsetX;
    this.pizzaY = p.y + this.dragOffsetY;

    if (this.pizzaX >= 560) {
      this.isDragging = false;
      this.startBaking();
    }
  }

  public onPointerUp(_p: PointerState): void {
    if (!this.isDragging || this.phase !== 'waiting') return;
    this.isDragging = false;
    // If toddler just tapped the pizza or dragged it slightly right, start baking!
    if (this.pizzaX > 360 || Math.hypot(this.pizzaX - PEEL_START_X, this.pizzaY - PEEL_START_Y) < 25) {
      this.startBaking();
    } else {
      this.pizzaX = PEEL_START_X;
      this.pizzaY = PEEL_START_Y;
    }
  }

  private startBaking(): void {
    this.phase = 'sliding_in';
    this.ctx.hint.setConfig(null);
    audio.playPop(1.15);
  }
}

function drawWoodenPeel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Handle extending left-down
  ctx.fillStyle = '#C98A52';
  ctx.strokeStyle = '#8A5224';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-360, -18, 170, 36, 16);
  ctx.fill();
  ctx.stroke();

  // Flat paddle
  ctx.fillStyle = '#E8B886';
  ctx.beginPath();
  ctx.arc(0, 0, 232, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawBrickOven(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isHot: boolean,
  time: number,
  _doorClosed: number
): void {
  ctx.save();
  ctx.translate(x, y);

  // Chimney
  ctx.fillStyle = '#D96B43';
  ctx.strokeStyle = '#7A331C';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-45, -275, 90, 110, 12);
  ctx.fill();
  ctx.stroke();

  // Base hearth
  ctx.fillStyle = '#A1887F';
  ctx.strokeStyle = '#5D4037';
  ctx.beginPath();
  ctx.roundRect(-245, 115, 490, 95, 22);
  ctx.fill();
  ctx.stroke();

  // Brick dome
  const domeGrad = ctx.createLinearGradient(0, -210, 0, 130);
  domeGrad.addColorStop(0, '#E8744F');
  domeGrad.addColorStop(1, '#C44D2D');
  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = '#7A2E1A';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 25, 225, Math.PI, 0);
  ctx.lineTo(225, 130);
  ctx.lineTo(-225, 130);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Decorative brick lines
  ctx.strokeStyle = 'rgba(255, 224, 190, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 25, 195, Math.PI + 0.25, -0.25);
  ctx.stroke();

  // Oven dark opening
  ctx.fillStyle = '#331D18';
  ctx.strokeStyle = '#8D4933';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(-155, -15, 310, 145, [130, 130, 14, 14]);
  ctx.fill();
  ctx.stroke();

  // Warm fire glow inside
  const glowIntensity = isHot ? 0.72 + Math.sin(time * 9) * 0.16 : 0.35;
  const fireGrad = ctx.createRadialGradient(0, 85, 10, 0, 75, 155);
  fireGrad.addColorStop(0, `rgba(255, 195, 65, ${glowIntensity})`);
  fireGrad.addColorStop(1, 'rgba(255, 90, 20, 0)');
  ctx.fillStyle = fireGrad;
  ctx.beginPath();
  ctx.roundRect(-148, -8, 296, 134, [120, 120, 12, 12]);
  ctx.fill();

  // Animated dancing flames inside the brick oven
  const flameScale = isHot ? 1.05 : 0.65;
  drawFlame(ctx, -95, 98, flameScale * 0.85, time);
  drawFlame(ctx, 0, 96, flameScale, time + 1.2);
  drawFlame(ctx, 95, 98, flameScale * 0.85, time + 2.4);

  ctx.restore();
}

function drawOvenDoor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  closedAmount: number,
  bakeProgress: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = closedAmount;

  // Warm glass door
  const pulse = 0.28 + Math.sin(time * 8) * 0.08 + bakeProgress * 0.12;
  ctx.fillStyle = `rgba(255, 145, 50, ${pulse})`;
  ctx.strokeStyle = '#4A3525';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-152, -12, 304, 140, [126, 126, 12, 12]);
  ctx.fill();
  ctx.stroke();

  // Door handle
  ctx.fillStyle = '#FFE082';
  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-42, 95, 84, 14, 7);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawBakeProgressRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number
): void {
  const r = 42;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFE0B2';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FF7043';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
  ctx.stroke();

  // Little flame center icon
  ctx.fillStyle = '#FF9800';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(14, 0, 10, 12);
  ctx.quadraticCurveTo(0, 20, -10, 12);
  ctx.quadraticCurveTo(-14, 0, 0, -16);
  ctx.fill();

  ctx.restore();
}
