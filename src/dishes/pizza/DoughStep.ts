import { audio } from '../../engine/audio';
import { drawWoodenBoard } from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { PizzaStep, StepContext } from './PizzaStep';

const BOARD_X = 640;
const BOARD_Y = 395;
const START_RADIUS = 96;
const END_RADIUS = 220;

export class DoughStep implements PizzaStep {
  private ctx!: StepContext;
  private progress = 0;
  private displayProgress = 0;
  private wobble = 0;
  private wobblePhase = 0;
  private completed = false;
  private autoAdvanceTimer = 0;

  private isRolling = false;
  private pinX = 870;
  private pinY = 270;
  private pinTargetX = 870;
  private pinTargetY = 270;
  private pinAngle = -0.32;
  private tapRollTimer = 0;
  private dragAccum = 0;

  public enter(ctx: StepContext): void {
    this.ctx = ctx;
    this.progress = 0;
    this.displayProgress = 0;
    this.wobble = 0;
    this.wobblePhase = 0;
    this.completed = false;
    this.autoAdvanceTimer = 0;
    this.isRolling = false;
    this.pinX = 885;
    this.pinY = 265;
    this.pinTargetX = 885;
    this.pinTargetY = 265;
    this.pinAngle = -0.32;
    this.tapRollTimer = 0;
    this.dragAccum = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'rub',
      x1: BOARD_X - 95,
      y1: BOARD_Y - 25,
      x2: BOARD_X + 95,
      y2: BOARD_Y + 25
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.progress >= 1;
  }

  public update(dt: number): void {
    this.displayProgress += (this.progress - this.displayProgress) * Math.min(1, dt * 10);

    if (this.wobble > 0) {
      this.wobble = Math.max(0, this.wobble - dt * 2.6);
      this.wobblePhase += dt * 22;
    }

    if (this.tapRollTimer > 0) {
      this.tapRollTimer = Math.max(0, this.tapRollTimer - dt);
      const t = 1 - this.tapRollTimer / 0.28;
      this.pinTargetX = BOARD_X + Math.sin(t * Math.PI * 2) * 95;
      this.pinTargetY = BOARD_Y - 12 + Math.cos(t * Math.PI * 2) * 28;
      this.pinAngle = -0.15 + Math.sin(t * Math.PI * 2) * 0.14;
    } else if (!this.isRolling) {
      this.pinTargetX = 910;
      this.pinTargetY = 265;
      this.pinAngle = -0.32;
    }

    this.pinX += (this.pinTargetX - this.pinX) * Math.min(1, dt * 16);
    this.pinY += (this.pinTargetY - this.pinY) * Math.min(1, dt * 16);

    if (this.completed) {
      this.autoAdvanceTimer += dt;
      if (this.autoAdvanceTimer >= 1.0) {
        this.ctx.advance();
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawWoodenBoard(ctx, BOARD_X, BOARD_Y, 640, 460, 48);

    // Flour dusting on the board
    ctx.save();
    ctx.fillStyle = 'rgba(255, 252, 245, 0.55)';
    for (const [fx, fy, fr] of [
      [BOARD_X - 180, BOARD_Y - 120, 48],
      [BOARD_X + 170, BOARD_Y + 130, 56],
      [BOARD_X - 150, BOARD_Y + 135, 38],
      [BOARD_X + 185, BOARD_Y - 105, 42]
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Dough ball -> flat pizza circle
    const p = this.displayProgress;
    const radius = START_RADIUS + (END_RADIUS - START_RADIUS) * p;
    const stretch = 1 + Math.sin(this.wobblePhase) * 0.09 * this.wobble;
    const squash = 1 / stretch;

    ctx.save();
    ctx.translate(BOARD_X, BOARD_Y);
    ctx.scale(stretch, squash);

    // Shadow
    ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 10, radius + 4, 0, Math.PI * 2);
    ctx.fill();

    // Outer dough crust with radial 3D shading
    const doughGrad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, radius * 0.12, 0, 0, radius);
    doughGrad.addColorStop(0, '#FFF5DC');
    doughGrad.addColorStop(0.7, '#F7DBA7');
    doughGrad.addColorStop(1, '#E5BE7E');
    ctx.fillStyle = doughGrad;
    ctx.strokeStyle = '#DFB36E';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft inner highlight (fades from puffy mound to flat pizza base)
    if (p < 0.85) {
      ctx.fillStyle = `rgba(255, 252, 244, ${(1 - p) * 0.65})`;
      ctx.beginPath();
      ctx.ellipse(-radius * 0.2, -radius * 0.22, radius * 0.45, radius * 0.32, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#FFF0CC';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.83, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Cute wooden rolling pin
    drawRollingPin(ctx, this.pinX, this.pinY, this.pinAngle);
  }

  public onPointerDown(p: PointerState): void {
    const dist = Math.hypot(p.x - BOARD_X, p.y - BOARD_Y);
    if (dist > 280) return;

    this.isRolling = true;
    this.dragAccum = 0;
    this.pinTargetX = p.x;
    this.pinTargetY = p.y;
    this.pinAngle = -0.15;

    // Reward immediate tap as well so toddler can either tap OR drag
    this.tapRollTimer = 0.28;
    this.applyKnead(0.14, p.x, p.y);
  }

  public onPointerMove(p: PointerState): void {
    if (!this.isRolling) return;
    this.pinTargetX = p.x;
    this.pinTargetY = p.y;
    const moveDist = Math.hypot(p.dx, p.dy);
    this.pinAngle = Math.max(-0.45, Math.min(0.45, p.dx * 0.015));
    this.dragAccum += moveDist;

    if (this.dragAccum >= 52) {
      this.dragAccum = 0;
      this.applyKnead(0.085, p.x, p.y);
    }
  }

  public onPointerUp(_p: PointerState): void {
    this.isRolling = false;
  }

  private applyKnead(amount: number, fx: number, fy: number): void {
    if (this.completed) {
      this.wobble = 0.5;
      audio.playSquish();
      return;
    }

    this.progress = Math.min(1, this.progress + amount);
    this.wobble = 1;
    audio.playSquish();

    this.ctx.particles.burst(fx, fy, 10, ['#FFFFFF', '#FFF8E7', '#F9EAD1'], {
      shape: 'flour',
      minSpeed: 35,
      maxSpeed: 135,
      minSize: 6,
      maxSize: 13,
      gravity: 75,
      life: 0.65,
      upwardBias: 35
    });

    if (this.progress >= 1 && !this.completed) {
      this.completed = true;
      this.autoAdvanceTimer = 0;
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.burst(BOARD_X, BOARD_Y, 20, ['#FFD166', '#66BB6A', '#FF7B54'], {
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

function drawRollingPin(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Shadow
  ctx.fillStyle = 'rgba(70, 40, 20, 0.2)';
  ctx.beginPath();
  ctx.roundRect(-86, -16, 172, 44, 18);
  ctx.fill();

  // Handles
  ctx.fillStyle = '#E05A47';
  ctx.strokeStyle = '#7A271C';
  ctx.lineWidth = 3.5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(side === -1 ? -114 : 74, -12, 40, 24, 12);
    ctx.fill();
    ctx.stroke();
  }

  // Wooden cylinder
  const grad = ctx.createLinearGradient(0, -24, 0, 24);
  grad.addColorStop(0, '#F6D19E');
  grad.addColorStop(0.5, '#E3AC6B');
  grad.addColorStop(1, '#C48445');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#8A5224';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-78, -24, 156, 48, 16);
  ctx.fill();
  ctx.stroke();

  // Highlight stripe
  ctx.fillStyle = 'rgba(255, 250, 235, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-68, -16, 136, 10, 5);
  ctx.fill();

  ctx.restore();
}
