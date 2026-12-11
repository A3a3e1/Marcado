export type HintMode = 'tap' | 'rub' | 'swipe' | 'drag';

export interface HintConfig {
  mode: HintMode;
  x1: number;
  y1: number;
  x2?: number;
  y2?: number;
}

export class IdleHint {
  private idleTimer = 0;
  private animTime = 0;
  private readonly delaySeconds = 4.5;
  private config: HintConfig | null = null;
  private enabled = true;

  public setConfig(config: HintConfig | null): void {
    this.config = config;
    this.idleTimer = 0;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.idleTimer = 0;
    }
  }

  public notifyActivity(): void {
    this.idleTimer = 0;
  }

  public update(dt: number): void {
    if (!this.enabled || !this.config) return;
    this.idleTimer += dt;
    this.animTime += dt;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    if (!this.enabled || !this.config || this.idleTimer < this.delaySeconds) return;

    const fadeIn = Math.min(1, (this.idleTimer - this.delaySeconds) / 0.45);
    const { mode, x1, y1 } = this.config;
    const x2 = this.config.x2 ?? x1;
    const y2 = this.config.y2 ?? y1;

    let hx = x1;
    let hy = y1;
    let press = 0;

    const cycle = (this.animTime * 1.15) % 1;

    if (mode === 'tap') {
      const pulse = Math.sin(this.animTime * 5.2);
      press = Math.max(0, pulse);
      hy = y1 - (1 - press) * 14;
    } else if (mode === 'rub') {
      const wave = (Math.sin(this.animTime * 4.5) + 1) * 0.5;
      hx = x1 + (x2 - x1) * wave;
      hy = y1 + (y2 - y1) * wave;
      press = 0.7;
    } else if (mode === 'swipe' || mode === 'drag') {
      const eased = easeInOut(Math.min(1, cycle / 0.75));
      hx = x1 + (x2 - x1) * eased;
      hy = y1 + (y2 - y1) * eased;
      press = cycle < 0.8 ? 0.85 : 0;
    }

    ctx.save();
    ctx.globalAlpha = fadeIn * 0.92;

    if (mode === 'tap' && press > 0.5) {
      ctx.beginPath();
      ctx.arc(x1, y1, 22 + press * 18, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    drawCartoonHand(ctx, hx, hy, 1 - press * 0.12);
    ctx.restore();
  }
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function drawCartoonHand(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft drop shadow
  ctx.fillStyle = 'rgba(70, 40, 20, 0.22)';
  ctx.beginPath();
  ctx.ellipse(8, 22, 22, 16, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // White cartoon glove / pointing hand
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#4A3525';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  // Index finger pointing up-left towards target (0,0)
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(10, -4, 15, 8);
  ctx.lineTo(20, 22);
  // Curled fingers
  ctx.quadraticCurveTo(32, 18, 34, 28);
  ctx.quadraticCurveTo(42, 28, 40, 38);
  ctx.quadraticCurveTo(44, 44, 34, 52);
  // Palm & wrist
  ctx.quadraticCurveTo(16, 62, 2, 48);
  ctx.lineTo(-10, 34);
  ctx.quadraticCurveTo(-18, 26, -8, 20);
  ctx.lineTo(0, 24);
  ctx.lineTo(-6, 8);
  ctx.quadraticCurveTo(-8, -2, 0, 0);
  ctx.closePath();

  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
