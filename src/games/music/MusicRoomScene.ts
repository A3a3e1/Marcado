import { audio } from '../../engine/audio';
import { HomeHoldButton } from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { getSprite, SpriteKey } from '../../engine/sprites';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

interface XyloBar {
  index: number;
  x: number;
  w: number;
  h: number;
  freq: number;
  color: string;
  shade: string;
  bounce: number;
}

interface DrumPad {
  kind: 'bongo' | 'kick' | 'cymbal';
  x: number;
  y: number;
  r: number;
  color: string;
  rim: string;
  bounce: number;
}

interface FloatingNote {
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  wobble: number;
}

const XYLO_SPECS = [
  { freq: 523.25, color: '#FF595E', shade: '#D63238' },
  { freq: 587.33, color: '#FF924C', shade: '#D8671E' },
  { freq: 659.25, color: '#FFCA3A', shade: '#D19D08' },
  { freq: 698.46, color: '#8AC926', shade: '#60980E' },
  { freq: 783.99, color: '#38B000', shade: '#237B00' },
  { freq: 880.0, color: '#1982C4', shade: '#0E5B8F' },
  { freq: 987.77, color: '#6A4C93', shade: '#482F6B' },
  { freq: 1046.5, color: '#F15BB5', shade: '#BF2C84' }
];

export function drawMusicIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 56;
  ctx.scale(s, s);

  // Wooden base rails
  ctx.strokeStyle = '#A47148';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, -16);
  ctx.lineTo(36, -6);
  ctx.moveTo(-36, 16);
  ctx.lineTo(36, 6);
  ctx.stroke();

  const colors = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4'];
  for (let i = 0; i < 4; i++) {
    const bx = -30 + i * 20;
    const bh = 54 - i * 7;
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.roundRect(bx - 7, -bh / 2, 14, bh, 6);
    ctx.fill();
  }

  // Cute mallet
  ctx.strokeStyle = '#7F5539';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, 30);
  ctx.lineTo(32, -24);
  ctx.stroke();
  ctx.fillStyle = '#FF595E';
  ctx.beginPath();
  ctx.arc(33, -25, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export class MusicRoomScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly homeButton: HomeHoldButton;

  private bars: XyloBar[] = [];
  private drums: DrumPad[] = [];
  private notes: FloatingNote[] = [];
  private lastBarHit: number | null = null;
  private time = 0;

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
    this.lastBarHit = null;
    this.notes = [];
    this.homeButton.reset();
    this.particles.clear();
    audio.stopMusic();

    this.drums = [
      { kind: 'bongo', x: 350, y: 205, r: 80, color: '#4ECDC4', rim: '#2A9D8F', bounce: 0 },
      { kind: 'kick', x: 640, y: 196, r: 96, color: '#FF6B6B', rim: '#C92A2A', bounce: 0 },
      { kind: 'cymbal', x: 930, y: 205, r: 84, color: '#FFD93D', rim: '#E09F1F', bounce: 0 }
    ];

    const startX = 185;
    const stepX = 112;
    this.bars = XYLO_SPECS.map((spec, idx) => ({
      index: idx,
      x: startX + idx * stepX,
      w: 94,
      h: 224 - idx * 10,
      freq: spec.freq,
      color: spec.color,
      shade: spec.shade,
      bounce: 0
    }));

    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: 640, y1: 196 });
  }

  public exit(): void {
    this.hint.setEnabled(false);
    audio.startMusic();
  }

  private spawnNote(x: number, y: number, color: string): void {
    this.notes.push({
      x,
      y,
      vy: 75 + Math.random() * 35,
      color,
      life: 1.4,
      maxLife: 1.4,
      wobble: Math.random() * Math.PI * 2
    });
  }

  private hitBar(bar: XyloBar): void {
    bar.bounce = 1;
    audio.playXylophoneNote(bar.freq);
    this.spawnNote(bar.x + bar.w / 2, 445 - bar.h / 2, bar.color);
    this.particles.burst(
      bar.x + bar.w / 2,
      445,
      10,
      [bar.color, '#FFFFFF', '#FFD54F'],
      { shape: 'star', minSpeed: 60, maxSpeed: 180 }
    );
  }

  private hitDrum(drum: DrumPad): void {
    drum.bounce = 1;
    audio.playDrum(drum.kind);
    this.spawnNote(drum.x, drum.y - drum.r * 0.6, drum.color);
    this.particles.burst(
      drum.x,
      drum.y,
      14,
      [drum.color, '#FFFFFF', '#FFD54F'],
      { shape: 'circle', minSpeed: 80, maxSpeed: 220 }
    );
  }

  private findBarAt(px: number, py: number): XyloBar | null {
    const centerY = 448;
    for (const bar of this.bars) {
      const halfH = bar.h / 2 + 16;
      if (
        px >= bar.x - 10 &&
        px <= bar.x + bar.w + 10 &&
        py >= centerY - halfH &&
        py <= centerY + halfH
      ) {
        return bar;
      }
    }
    return null;
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.particles.update(dt);
    this.hint.update(dt);

    for (const d of this.drums) {
      if (d.bounce > 0) d.bounce = Math.max(0, d.bounce - dt * 4.5);
    }
    for (const b of this.bars) {
      if (b.bounce > 0) b.bounce = Math.max(0, b.bounce - dt * 4.5);
    }
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.life -= dt;
      n.y -= n.vy * dt;
      n.x += Math.sin(this.time * 5 + n.wobble) * 28 * dt;
      if (n.life <= 0) this.notes.splice(i, 1);
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    for (const d of this.drums) {
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      if (dx * dx + dy * dy <= (d.r + 18) * (d.r + 18)) {
        this.hitDrum(d);
        return;
      }
    }

    const bar = this.findBarAt(p.x, p.y);
    if (bar) {
      this.lastBarHit = bar.index;
      this.hitBar(bar);
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (!p.isDown) return;

    const bar = this.findBarAt(p.x, p.y);
    if (bar && bar.index !== this.lastBarHit) {
      this.lastBarHit = bar.index;
      this.hitBar(bar);
    } else if (!bar) {
      this.lastBarHit = null;
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    this.lastBarHit = null;
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D): void {
    const bounds = this.viewport.getVisibleWorldBounds();
    const bgSprite = getSprite('music-bg');
    if (bgSprite) {
      const bw = bounds.right - bounds.left;
      const bh = bounds.bottom - bounds.top;
      const scale = Math.max(bw / bgSprite.naturalWidth, bh / bgSprite.naturalHeight);
      const dw = bgSprite.naturalWidth * scale;
      const dh = bgSprite.naturalHeight * scale;
      const dx = bounds.left + (bw - dw) * 0.5;
      const dy = bounds.top + (bh - dh) * 0.5;
      ctx.drawImage(bgSprite, dx, dy, dw, dh);
      return;
    }

    const bg = ctx.createLinearGradient(0, bounds.top, 0, VIRTUAL_HEIGHT);
    bg.addColorStop(0, '#4F3B78');
    bg.addColorStop(0.55, '#6C529E');
    bg.addColorStop(0.56, '#E8C594');
    bg.addColorStop(1, '#D3A468');
    ctx.fillStyle = bg;
    ctx.fillRect(
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top
    );

    // Stage floor highlight
    ctx.fillStyle = 'rgba(255, 245, 220, 0.25)';
    ctx.beginPath();
    ctx.ellipse(VIRTUAL_WIDTH / 2, 460, 560, 140, 0, 0, Math.PI * 2);
    ctx.fill();

    // Festive bunting
    const flags = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#F15BB5'];
    for (let i = 0; i < 12; i++) {
      const fx = 160 + i * 88;
      ctx.fillStyle = flags[i % flags.length];
      ctx.beginPath();
      ctx.moveTo(fx - 26, 0);
      ctx.lineTo(fx + 26, 0);
      ctx.lineTo(fx, 44);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawDrums(ctx: CanvasRenderingContext2D): void {
    const drumSprites: Record<DrumPad['kind'], SpriteKey> = {
      bongo: 'drum-bongo',
      kick: 'drum-kick',
      cymbal: 'drum-cymbal'
    };

    for (const d of this.drums) {
      const s = 1 + Math.sin(d.bounce * Math.PI) * 0.14;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);

      const sprite = getSprite(drumSprites[d.kind]);
      if (sprite) {
        if (d.kind === 'cymbal') {
          ctx.rotate(Math.sin(d.bounce * Math.PI * 3) * 0.09);
        }
        const drawSize = d.kind === 'bongo' ? d.r * 2.55 : d.r * 2.24;
        ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        ctx.restore();
        continue;
      }

      if (d.kind === 'cymbal') {
        const tilt = Math.sin(d.bounce * Math.PI * 3) * 0.09;
        ctx.rotate(tilt);
        ctx.fillStyle = '#FFE875';
        ctx.strokeStyle = d.rim;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Concentric shimmer rings
        ctx.strokeStyle = 'rgba(224, 159, 31, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, d.r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Outer drum rim
        ctx.fillStyle = d.color;
        ctx.strokeStyle = d.rim;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, 0, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Drumhead
        ctx.fillStyle = '#FFF9EC';
        ctx.beginPath();
        ctx.arc(0, 0, d.r * 0.78, 0, Math.PI * 2);
        ctx.fill();

        // Cute star / spiral emblem on center
        ctx.fillStyle = d.color;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? d.r * 0.34 : d.r * 0.16;
          const ang = -Math.PI / 2 + (i * Math.PI) / 5;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawXylophone(ctx: CanvasRenderingContext2D): void {
    const centerY = 448;

    // Wooden frame rails behind bars
    ctx.save();
    ctx.strokeStyle = '#7F5539';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(160, centerY - 62);
    ctx.lineTo(1088, centerY - 40);
    ctx.moveTo(160, centerY + 62);
    ctx.lineTo(1088, centerY + 40);
    ctx.stroke();
    ctx.restore();

    for (const bar of this.bars) {
      const pop = 1 + Math.sin(bar.bounce * Math.PI) * 0.1;
      const cx = bar.x + bar.w / 2;
      ctx.save();
      ctx.translate(cx, centerY);
      ctx.scale(pop, pop);

      // Bar shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.roundRect(-bar.w / 2 + 4, -bar.h / 2 + 7, bar.w, bar.h, 22);
      ctx.fill();

      // Main colorful bar
      ctx.fillStyle = bar.color;
      ctx.strokeStyle = bar.shade;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-bar.w / 2, -bar.h / 2, bar.w, bar.h, 22);
      ctx.fill();
      ctx.stroke();

      // Glossy top highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.roundRect(-bar.w / 2 + 12, -bar.h / 2 + 10, bar.w - 24, 24, 12);
      ctx.fill();

      // Silver rivets
      ctx.fillStyle = '#ECEFF1';
      ctx.strokeStyle = '#90A4AE';
      ctx.lineWidth = 2;
      for (const ry of [-bar.h / 2 + 30, bar.h / 2 - 30]) {
        ctx.beginPath();
        ctx.arc(0, ry, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawFloatingNotes(ctx: CanvasRenderingContext2D): void {
    for (const n of this.notes) {
      const alpha = Math.min(1, n.life / 0.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-5, 6, 9, 7, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = n.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(2, 5);
      ctx.lineTo(2, -18);
      ctx.lineTo(14, -12);
      ctx.stroke();
      ctx.restore();
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.drawBackdrop(ctx);
    this.drawDrums(ctx);
    this.drawXylophone(ctx);
    this.drawFloatingNotes(ctx);
    this.particles.render(ctx);
    this.hint.render(ctx);
    this.homeButton.render(ctx);
  }
}
