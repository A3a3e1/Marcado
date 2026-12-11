export type ParticleShape = 'circle' | 'star' | 'heart' | 'crumb' | 'steam' | 'flour' | 'confetti';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  rotation: number;
  vr: number;
  shape: ParticleShape;
}

export class ParticleSystem {
  private particles: Particle[] = [];

  public clear(): void {
    this.particles = [];
  }

  public burst(
    x: number,
    y: number,
    count: number,
    colors: string[],
    options?: {
      shape?: ParticleShape;
      minSpeed?: number;
      maxSpeed?: number;
      minSize?: number;
      maxSize?: number;
      gravity?: number;
      life?: number;
      upwardBias?: number;
    }
  ): void {
    const shape = options?.shape ?? 'circle';
    const minSpeed = options?.minSpeed ?? 60;
    const maxSpeed = options?.maxSpeed ?? 240;
    const minSize = options?.minSize ?? 6;
    const maxSize = options?.maxSize ?? 14;
    const gravity = options?.gravity ?? 320;
    const baseLife = options?.life ?? 0.75;
    const upwardBias = options?.upwardBias ?? 80;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      const maxLife = baseLife * (0.75 + Math.random() * 0.5);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - upwardBias,
        size: minSize + Math.random() * (maxSize - minSize),
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: 0,
        maxLife,
        gravity,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        shape
      });
    }
  }

  public spawnSteam(x: number, y: number, spreadX = 60): void {
    this.particles.push({
      x: x + (Math.random() - 0.5) * spreadX,
      y,
      vx: (Math.random() - 0.5) * 24,
      vy: -45 - Math.random() * 35,
      size: 14 + Math.random() * 14,
      color: '#FFFFFF',
      alpha: 0.55,
      life: 0,
      maxLife: 1.4 + Math.random() * 0.6,
      gravity: -12,
      rotation: 0,
      vr: 0,
      shape: 'steam'
    });
  }

  public confetti(centerX: number, centerY: number, count = 48): void {
    const colors = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#FF7B54', '#C77DFF'];
    this.burst(centerX, centerY, count, colors, {
      shape: 'confetti',
      minSpeed: 160,
      maxSpeed: 460,
      minSize: 9,
      maxSize: 16,
      gravity: 420,
      life: 1.6,
      upwardBias: 240
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vr * dt;
      if (p.shape === 'steam') {
        p.size += dt * 16;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = p.alpha * (1 - t * t);
      if (alpha <= 0.01) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      switch (p.shape) {
        case 'circle':
        case 'flour': {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (p.shape === 'flour' ? 1 + t * 0.5 : 1), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'steam': {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'crumb': {
          ctx.beginPath();
          ctx.roundRect(-p.size * 0.5, -p.size * 0.4, p.size, p.size * 0.8, 3);
          ctx.fill();
          break;
        }
        case 'confetti': {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
          break;
        }
        case 'star': {
          drawStarPath(ctx, 0, 0, 5, p.size, p.size * 0.45);
          ctx.fill();
          break;
        }
        case 'heart': {
          drawHeartPath(ctx, p.size);
          ctx.fill();
          break;
        }
      }

      ctx.restore();
    }
  }
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
}

function drawHeartPath(ctx: CanvasRenderingContext2D, size: number): void {
  const s = size * 0.65;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.8);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.8, -s * 1.2, 0, -s * 0.4);
  ctx.bezierCurveTo(s * 0.8, -s * 1.2, s * 1.4, -s * 0.2, 0, s * 0.8);
  ctx.closePath();
}
