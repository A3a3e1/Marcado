import { audio } from '../../engine/audio';
import { HomeHoldButton } from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

interface Balloon {
  id: number;
  x: number;
  baseX: number;
  y: number;
  r: number;
  color: string;
  highlight: string;
  speed: number;
  swayPhase: number;
  swayAmp: number;
  hasStar: boolean;
}

const BALLOON_PALETTE: { color: string; highlight: string }[] = [
  { color: '#FF5C77', highlight: '#FFB3C0' },
  { color: '#FFB830', highlight: '#FFE39E' },
  { color: '#42B7FF', highlight: '#B5E4FF' },
  { color: '#58D670', highlight: '#B8F2C3' },
  { color: '#A87BFF', highlight: '#DFCCFF' },
  { color: '#FF7D45', highlight: '#FFC5AA' }
];

const STARS_PER_RAINBOW = 10;

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke?: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBalloonIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  const items = [
    { bx: -24, by: 4, rx: 18, ry: 22, c: '#42B7FF', h: '#B5E4FF' },
    { bx: 24, by: 6, rx: 18, ry: 22, c: '#FFB830', h: '#FFE39E' },
    { bx: 0, by: -8, rx: 22, ry: 27, c: '#FF5C77', h: '#FFB3C0' }
  ];

  for (const b of items) {
    ctx.strokeStyle = '#90A4AE';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(b.bx, b.by + b.ry);
    ctx.quadraticCurveTo(b.bx - 6, b.by + b.ry + 16, b.bx + 2, b.by + b.ry + 30);
    ctx.stroke();

    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.ellipse(b.bx, b.by, b.rx, b.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = b.h;
    ctx.beginPath();
    ctx.ellipse(b.bx - b.rx * 0.35, b.by - b.ry * 0.3, b.rx * 0.24, b.ry * 0.3, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export class BalloonPopScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly homeButton: HomeHoldButton;

  private balloons: Balloon[] = [];
  private nextId = 1;
  private spawnTimer = 0;
  private time = 0;
  private stars = 0;
  private combo = 0;
  private rainbowGlow = 0;
  private clouds: { x: number; y: number; scale: number; speed: number }[] = [];

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onBack: () => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.homeButton = new HomeHoldButton(onBack);
  }

  public enter(): void {
    this.time = 0;
    this.stars = 0;
    this.combo = 0;
    this.rainbowGlow = 0;
    this.spawnTimer = 0;
    this.balloons = [];
    this.homeButton.reset();
    this.particles.clear();

    this.clouds = [
      { x: 180, y: 120, scale: 0.95, speed: 14 },
      { x: 580, y: 92, scale: 1.15, speed: 10 },
      { x: 1020, y: 132, scale: 0.85, speed: 16 }
    ];

    // Seed initial balloons at staggered heights so toddlers can pop immediately
    for (let i = 0; i < 6; i++) {
      this.spawnBalloon(240 + (i % 3) * 140 + Math.random() * 60);
    }

    this.updateHintTarget();
  }

  public exit(): void {
    this.hint.setEnabled(false);
  }

  private spawnBalloon(initialY = VIRTUAL_HEIGHT + 70): void {
    const pal = BALLOON_PALETTE[Math.floor(Math.random() * BALLOON_PALETTE.length)];
    const baseX = 165 + Math.random() * (VIRTUAL_WIDTH - 330);
    const r = 52 + Math.random() * 14;
    this.balloons.push({
      id: this.nextId++,
      x: baseX,
      baseX,
      y: initialY,
      r,
      color: pal.color,
      highlight: pal.highlight,
      speed: 58 + Math.random() * 44,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 16 + Math.random() * 20,
      hasStar: Math.random() < 0.34
    });
  }

  private updateHintTarget(): void {
    const visible = this.balloons.filter((b) => b.y > 140 && b.y < 570);
    if (visible.length === 0) {
      this.hint.setEnabled(false);
      this.hint.setConfig(null);
      return;
    }
    visible.sort((a, b) => Math.abs(a.x - 640) - Math.abs(b.x - 640));
    const pick = visible[0];
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: pick.x, y1: pick.y });
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.particles.update(dt);
    this.hint.update(dt);

    if (this.rainbowGlow > 0) {
      this.rainbowGlow = Math.max(0, this.rainbowGlow - dt * 0.45);
    }

    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > VIRTUAL_WIDTH + 180) c.x = -180;
    }

    let removed = false;
    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i];
      b.y -= b.speed * dt;
      b.x = b.baseX + Math.sin(this.time * 1.9 + b.swayPhase) * b.swayAmp;
      if (b.y < -120) {
        this.balloons.splice(i, 1);
        removed = true;
      }
    }

    this.spawnTimer += dt;
    if (this.balloons.length < 7 && this.spawnTimer > 0.65) {
      this.spawnTimer = 0;
      this.spawnBalloon();
    }
    if (removed) {
      this.updateHintTarget();
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    // Top-most balloon first (later in array)
    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i];
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      if (dx * dx + dy * dy <= (b.r + 26) * (b.r + 26)) {
        this.balloons.splice(i, 1);
        const pitch = 0.95 + (this.combo % 5) * 0.14;
        this.combo++;
        audio.playPop(pitch);
        if (b.hasStar) {
          audio.playDing();
        }
        this.particles.burst(
          b.x,
          b.y,
          b.hasStar ? 26 : 18,
          [b.color, b.highlight, '#FFFFFF', '#FFD54F'],
          { shape: b.hasStar ? 'star' : 'confetti', minSpeed: 100, maxSpeed: 310 }
        );

        this.stars += b.hasStar ? 2 : 1;
        if (this.stars >= STARS_PER_RAINBOW) {
          this.stars -= STARS_PER_RAINBOW;
          this.rainbowGlow = 1;
          audio.playFanfare();
          this.particles.confetti(VIRTUAL_WIDTH / 2, 240, 65);
        }
        this.updateHintTarget();
        return;
      }
    }

    // Playful bubble puff if child taps open sky
    audio.playBubble();
    this.particles.burst(p.x, p.y, 6, ['#FFFFFF', '#B5E4FF'], {
      shape: 'circle',
      minSpeed: 40,
      maxSpeed: 110,
      gravity: -80
    });
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D): void {
    const bounds = this.viewport.getVisibleWorldBounds();
    const sky = ctx.createLinearGradient(0, bounds.top, 0, VIRTUAL_HEIGHT);
    sky.addColorStop(0, '#6BC8FF');
    sky.addColorStop(0.76, '#DDF4FF');
    sky.addColorStop(1, '#FFF4DC');
    ctx.fillStyle = sky;
    ctx.fillRect(
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top
    );

    // Rainbow arc across sky (brightens when 10 stars are reached)
    const rainbowAlpha = 0.24 + this.rainbowGlow * 0.6;
    const rainbowColors = [
      '#FF6B6B',
      '#FFA94D',
      '#FFD43B',
      '#69DB7C',
      '#4DABF7',
      '#9775FA'
    ];
    ctx.save();
    ctx.globalAlpha = rainbowAlpha;
    for (let i = 0; i < rainbowColors.length; i++) {
      ctx.strokeStyle = rainbowColors[i];
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(VIRTUAL_WIDTH / 2, 580, 490 - i * 18, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.restore();

    // Clouds
    for (const c of this.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(-28, 8, 24, 0, Math.PI * 2);
      ctx.arc(0, -6, 34, 0, Math.PI * 2);
      ctx.arc(32, 8, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant soft green hills
    ctx.fillStyle = '#9DE072';
    ctx.beginPath();
    ctx.ellipse(260, 725, 420, 120, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8AD160';
    ctx.beginPath();
    ctx.ellipse(980, 730, 480, 130, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  private drawTopStars(ctx: CanvasRenderingContext2D): void {
    const startX = VIRTUAL_WIDTH / 2 - 216;
    const y = 52;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.strokeStyle = '#60B7EB';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(startX - 36, y - 28, 504, 56, 28);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < STARS_PER_RAINBOW; i++) {
      const sx = startX + i * 48;
      const filled = i < this.stars || this.rainbowGlow > 0.25;
      drawStarShape(
        ctx,
        sx,
        y,
        filled ? 17 : 13,
        filled ? '#FFD43B' : '#DFEBF4',
        filled ? '#E69B00' : '#BDD1E0'
      );
    }
    ctx.restore();
  }

  private drawBalloon(ctx: CanvasRenderingContext2D, b: Balloon): void {
    ctx.save();
    ctx.translate(b.x, b.y);

    // String
    ctx.strokeStyle = '#7C8B99';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, b.r * 1.15);
    const wave = Math.sin(this.time * 4 + b.swayPhase) * 8;
    ctx.quadraticCurveTo(wave, b.r * 1.15 + 34, -wave * 0.6, b.r * 1.15 + 72);
    ctx.stroke();

    // Knot
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(-7, b.r * 1.15 + 4);
    ctx.lineTo(7, b.r * 1.15 + 4);
    ctx.lineTo(0, b.r * 1.1);
    ctx.closePath();
    ctx.fill();

    // Balloon body
    const rx = b.r * 0.92;
    const ry = b.r * 1.12;
    const grad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, 8, 0, 0, ry * 1.1);
    grad.addColorStop(0, b.highlight);
    grad.addColorStop(0.55, b.color);
    grad.addColorStop(1, b.color);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.36, -ry * 0.34, rx * 0.22, ry * 0.28, -0.35, 0, Math.PI * 2);
    ctx.fill();

    if (b.hasStar) {
      drawStarShape(ctx, 0, 4, b.r * 0.36, '#FFE066', '#E59900');
    }

    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.drawBackdrop(ctx);
    this.drawTopStars(ctx);

    for (const b of this.balloons) {
      this.drawBalloon(ctx, b);
    }

    this.particles.render(ctx);
    this.hint.render(ctx);
    this.homeButton.render(ctx);
  }
}
