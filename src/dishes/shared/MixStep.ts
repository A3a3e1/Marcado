import { audio } from '../../engine/audio';
import { PointerState } from '../../engine/input';
import { DishStep, FlowContext } from './StepTypes';

const BOWL_X = 640;
const BOWL_Y = 415;
const BOWL_R = 205;

export interface MixConfig {
  batterColorStart: string;
  batterColorEnd: string;
  rimColor?: string;
}

export class MixStep implements DishStep {
  private readonly config: MixConfig;
  private ctx!: FlowContext;

  private progress = 0;
  private displayProgress = 0;
  private swirlAngle = 0;
  private whiskX = BOWL_X + 70;
  private whiskY = BOWL_Y - 30;
  private isStirring = false;
  private autoWhirlTimer = 0;
  private dragAccum = 0;
  private wobble = 0;
  private completed = false;
  private autoAdvanceTimer = 0;

  constructor(config: MixConfig) {
    this.config = config;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.progress = 0;
    this.displayProgress = 0;
    this.swirlAngle = 0;
    this.whiskX = BOWL_X + 75;
    this.whiskY = BOWL_Y - 35;
    this.isStirring = false;
    this.autoWhirlTimer = 0;
    this.dragAccum = 0;
    this.wobble = 0;
    this.completed = false;
    this.autoAdvanceTimer = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'rub',
      x1: BOWL_X - 90,
      y1: BOWL_Y - 25,
      x2: BOWL_X + 90,
      y2: BOWL_Y + 25
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.progress >= 1;
  }

  public update(dt: number): void {
    this.displayProgress += (this.progress - this.displayProgress) * Math.min(1, dt * 8);
    if (this.wobble > 0) {
      this.wobble = Math.max(0, this.wobble - dt * 3);
    }

    if (this.autoWhirlTimer > 0) {
      this.autoWhirlTimer = Math.max(0, this.autoWhirlTimer - dt);
      const t = 1 - this.autoWhirlTimer / 0.35;
      const a = t * Math.PI * 2;
      this.whiskX = BOWL_X + Math.cos(a) * 85;
      this.whiskY = BOWL_Y + Math.sin(a) * 60;
      this.swirlAngle += dt * 9;
    } else if (!this.isStirring) {
      this.whiskX += (BOWL_X + 95 - this.whiskX) * Math.min(1, dt * 8);
      this.whiskY += (BOWL_Y - 40 - this.whiskY) * Math.min(1, dt * 8);
    }

    if (this.completed) {
      this.autoAdvanceTimer += dt;
      if (this.autoAdvanceTimer >= 0.95) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const p = this.displayProgress;
    const bounce = 1 + Math.sin(this.wobble * Math.PI * 4) * 0.04 * this.wobble;

    ctx.save();
    ctx.translate(BOWL_X, BOWL_Y);
    ctx.scale(bounce, 2 - bounce);

    // Bowl drop shadow
    ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
    ctx.beginPath();
    ctx.arc(0, 14, BOWL_R + 6, 0, Math.PI * 2);
    ctx.fill();

    // Ceramic bowl outer rim
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = this.config.rimColor ?? '#F48FB1';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, BOWL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Batter inside
    ctx.fillStyle = lerpColor(this.config.batterColorStart, this.config.batterColorEnd, p);
    ctx.beginPath();
    ctx.arc(0, 0, BOWL_R - 22, 0, Math.PI * 2);
    ctx.fill();

    // Unmixed floating ingredients (fade out as p approaches 1)
    if (p < 0.95) {
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.rotate(this.swirlAngle * 0.6);

      // Egg yolk
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.arc(-45, -30, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(-53, -38, 8, 0, Math.PI * 2);
      ctx.fill();

      // Flour cloud
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(52, 24, 34, 0, Math.PI * 2);
      ctx.arc(28, 42, 24, 0, Math.PI * 2);
      ctx.fill();

      // Milk pool
      ctx.fillStyle = '#F7FBFF';
      ctx.beginPath();
      ctx.ellipse(-28, 52, 42, 24, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Creamy swirl lines
    ctx.save();
    ctx.rotate(this.swirlAngle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, 62 + i * 28, a, a + 1.4);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();

    // Whisk
    drawWhisk(ctx, this.whiskX, this.whiskY);
  }

  public onPointerDown(p: PointerState): void {
    if (Math.hypot(p.x - BOWL_X, p.y - BOWL_Y) > BOWL_R + 70) return;
    this.isStirring = true;
    this.dragAccum = 0;
    this.whiskX = p.x;
    this.whiskY = p.y;
    this.autoWhirlTimer = 0.35;
    this.applyMix(0.16, p.x, p.y);
  }

  public onPointerMove(p: PointerState): void {
    if (!this.isStirring) return;
    this.whiskX = p.x;
    this.whiskY = p.y;
    const dist = Math.hypot(p.dx, p.dy);
    this.swirlAngle += dist * 0.025;
    this.dragAccum += dist;
    if (this.dragAccum >= 52) {
      this.dragAccum = 0;
      this.applyMix(0.1, p.x, p.y);
    }
  }

  public onPointerUp(_p: PointerState): void {
    this.isStirring = false;
  }

  private applyMix(amount: number, fx: number, fy: number): void {
    if (this.completed) {
      this.wobble = 0.5;
      audio.playSplash();
      return;
    }

    this.progress = Math.min(1, this.progress + amount);
    this.wobble = 1;
    audio.playSplash();

    this.ctx.particles.burst(fx, fy, 6, ['#FFFFFF', '#FFE082'], {
      shape: 'circle',
      minSpeed: 40,
      maxSpeed: 130,
      minSize: 4,
      maxSize: 9,
      life: 0.45
    });

    if (this.progress >= 1 && !this.completed) {
      this.completed = true;
      this.autoAdvanceTimer = 0;
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.burst(BOWL_X, BOWL_Y, 20, ['#FFD166', '#66BB6A', '#FF7B54'], {
        shape: 'star',
        minSpeed: 100,
        maxSpeed: 280,
        minSize: 8,
        maxSize: 16,
        life: 0.9
      });
    }
  }
}

function drawWhisk(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);

  // Wire loops
  ctx.strokeStyle = '#90A4AE';
  ctx.lineWidth = 4;
  for (const w of [14, 24, 32]) {
    ctx.beginPath();
    ctx.ellipse(0, -18, w * 0.5, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Handle going up-right
  ctx.save();
  ctx.translate(0, -48);
  ctx.rotate(0.45);
  ctx.fillStyle = '#FF7B54';
  ctx.strokeStyle = '#9E371B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-12, -95, 24, 95, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * c);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * c);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * c);
  return `rgb(${r}, ${g}, ${bl})`;
}
