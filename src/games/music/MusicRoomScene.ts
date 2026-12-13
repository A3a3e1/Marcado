import { audio } from '../../engine/audio';
import { HomeHoldButton } from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { getSprite, SpriteKey } from '../../engine/sprites';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

type MelodicInstrument = 'xylophone' | 'piano' | 'guitar' | 'trumpet';
type PercussionKind = 'bongo' | 'kick' | 'tambourine' | 'triangle' | 'cymbal';

interface MelodicItem {
  index: number;
  x: number;
  w: number;
  h: number;
  freq: number;
  color: string;
  shade: string;
  bounce: number;
}

interface GuitarString {
  index: number;
  y: number;
  freq: number;
  color: string;
  bounce: number;
}

interface DrumPad {
  kind: PercussionKind;
  x: number;
  y: number;
  r: number;
  color: string;
  rim: string;
  bounce: number;
}

interface SwitcherButton {
  instrument: MelodicInstrument;
  spriteKey: SpriteKey;
  x: number;
  y: number;
  r: number;
  color: string;
}

interface FloatingNote {
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
  wobble: number;
}

const NOTE_SPECS = [
  { freq: 523.25, color: '#FF595E', shade: '#D63238' },
  { freq: 587.33, color: '#FF924C', shade: '#D8671E' },
  { freq: 659.25, color: '#FFCA3A', shade: '#D19D08' },
  { freq: 698.46, color: '#8AC926', shade: '#60980E' },
  { freq: 783.99, color: '#38B000', shade: '#237B00' },
  { freq: 880.0, color: '#1982C4', shade: '#0E5B8F' },
  { freq: 987.77, color: '#6A4C93', shade: '#482F6B' },
  { freq: 1046.5, color: '#F15BB5', shade: '#BF2C84' }
];

const GUITAR_SPECS = [
  { freq: 329.63, color: '#FF595E' },
  { freq: 392.0, color: '#FF924C' },
  { freq: 440.0, color: '#FFCA3A' },
  { freq: 493.88, color: '#8AC926' },
  { freq: 587.33, color: '#1982C4' },
  { freq: 659.25, color: '#C77DFF' }
];

const SWITCHER_SPECS: SwitcherButton[] = [
  { instrument: 'xylophone', spriteKey: 'hub-music', x: 490, y: 58, r: 36, color: '#FF595E' },
  { instrument: 'piano', spriteKey: 'inst-piano', x: 590, y: 58, r: 36, color: '#EC4899' },
  { instrument: 'guitar', spriteKey: 'inst-guitar', x: 690, y: 58, r: 36, color: '#F59E0B' },
  { instrument: 'trumpet', spriteKey: 'inst-trumpet', x: 790, y: 58, r: 36, color: '#3B82F6' }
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

  private activeInstrument: MelodicInstrument = 'xylophone';
  private bars: MelodicItem[] = [];
  private strings: GuitarString[] = [];
  private drums: DrumPad[] = [];
  private notes: FloatingNote[] = [];
  private lastMelodicHit: number | null = null;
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
    this.activeInstrument = 'xylophone';
    this.lastMelodicHit = null;
    this.notes = [];
    this.homeButton.reset();
    this.particles.clear();
    audio.stopMusic();

    this.drums = [
      { kind: 'bongo', x: 240, y: 196, r: 66, color: '#4ECDC4', rim: '#2A9D8F', bounce: 0 },
      { kind: 'kick', x: 440, y: 192, r: 74, color: '#FF6B6B', rim: '#C92A2A', bounce: 0 },
      { kind: 'tambourine', x: 640, y: 194, r: 68, color: '#F59E0B', rim: '#B45309', bounce: 0 },
      { kind: 'triangle', x: 840, y: 194, r: 66, color: '#60A5FA', rim: '#1D4ED8', bounce: 0 },
      { kind: 'cymbal', x: 1040, y: 196, r: 68, color: '#FFD93D', rim: '#E09F1F', bounce: 0 }
    ];

    const startX = 185;
    const stepX = 112;
    this.bars = NOTE_SPECS.map((spec, idx) => ({
      index: idx,
      x: startX + idx * stepX,
      w: 94,
      h: 224 - idx * 10,
      freq: spec.freq,
      color: spec.color,
      shade: spec.shade,
      bounce: 0
    }));

    this.strings = GUITAR_SPECS.map((spec, idx) => ({
      index: idx,
      y: 356 + idx * 38,
      freq: spec.freq,
      color: spec.color,
      bounce: 0
    }));

    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: 640, y1: 194 });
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
      wobble: Math.random() * Math.PI * 2
    });
  }

  private hitMelodicItem(item: MelodicItem): void {
    item.bounce = 1;
    audio.playMelodicNote(this.activeInstrument, item.freq);
    const cx = item.x + item.w * 0.5;
    const noteY = this.activeInstrument === 'xylophone' ? 448 - item.h * 0.5 : 370;
    this.spawnNote(cx, noteY, item.color);
    this.particles.burst(cx, 445, 10, [item.color, '#FFFFFF', '#FFD54F'], {
      shape: 'star',
      minSpeed: 60,
      maxSpeed: 180
    });
  }

  private hitGuitarString(str: GuitarString, hitX: number): void {
    str.bounce = 1;
    audio.playMelodicNote('guitar', str.freq);
    this.spawnNote(hitX, str.y - 16, str.color);
    this.particles.burst(hitX, str.y, 8, [str.color, '#FFFFFF', '#FFD54F'], {
      shape: 'star',
      minSpeed: 50,
      maxSpeed: 160
    });
  }

  private hitDrum(drum: DrumPad): void {
    drum.bounce = 1;
    audio.playDrum(drum.kind);
    this.spawnNote(drum.x, drum.y - drum.r * 0.65, drum.color);
    this.particles.burst(drum.x, drum.y, 14, [drum.color, '#FFFFFF', '#FFD54F'], {
      shape: 'circle',
      minSpeed: 80,
      maxSpeed: 220
    });
  }

  private findBarOrKeyAt(px: number, py: number): MelodicItem | null {
    if (this.activeInstrument === 'xylophone') {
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

    if (this.activeInstrument === 'piano' || this.activeInstrument === 'trumpet') {
      for (const item of this.bars) {
        if (px >= item.x - 10 && px <= item.x + item.w + 10 && py >= 325 && py <= 575) {
          return item;
        }
      }
    }
    return null;
  }

  private findGuitarStringAt(px: number, py: number): GuitarString | null {
    if (px < 165 || px > 1115) return null;
    for (const str of this.strings) {
      if (Math.abs(py - str.y) <= 18) {
        return str;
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
    for (const s of this.strings) {
      if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - dt * 2.8);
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

    // Check top instrument switcher buttons
    for (const btn of SWITCHER_SPECS) {
      if (Math.hypot(p.x - btn.x, p.y - btn.y) <= btn.r + 8) {
        if (this.activeInstrument !== btn.instrument) {
          this.activeInstrument = btn.instrument;
          this.lastMelodicHit = null;
          audio.playPop(1.2);
          audio.playMelodicNote(btn.instrument, 523.25);
          this.particles.burst(btn.x, btn.y, 12, [btn.color, '#FFD54F', '#FFFFFF'], {
            shape: 'star',
            minSpeed: 60,
            maxSpeed: 180
          });
        } else {
          audio.playMelodicNote(btn.instrument, 659.25);
        }
        return;
      }
    }

    for (const d of this.drums) {
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      if (dx * dx + dy * dy <= (d.r + 16) * (d.r + 16)) {
        this.hitDrum(d);
        return;
      }
    }

    if (this.activeInstrument === 'guitar') {
      const str = this.findGuitarStringAt(p.x, p.y);
      if (str) {
        this.lastMelodicHit = str.index;
        this.hitGuitarString(str, p.x);
      }
      return;
    }

    const item = this.findBarOrKeyAt(p.x, p.y);
    if (item) {
      this.lastMelodicHit = item.index;
      this.hitMelodicItem(item);
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (!p.isDown) return;

    if (this.activeInstrument === 'guitar') {
      const str = this.findGuitarStringAt(p.x, p.y);
      if (str && str.index !== this.lastMelodicHit) {
        this.lastMelodicHit = str.index;
        this.hitGuitarString(str, p.x);
      } else if (!str) {
        this.lastMelodicHit = null;
      }
      return;
    }

    const item = this.findBarOrKeyAt(p.x, p.y);
    if (item && item.index !== this.lastMelodicHit) {
      this.lastMelodicHit = item.index;
      this.hitMelodicItem(item);
    } else if (!item) {
      this.lastMelodicHit = null;
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    this.lastMelodicHit = null;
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

    ctx.fillStyle = 'rgba(255, 245, 220, 0.25)';
    ctx.beginPath();
    ctx.ellipse(VIRTUAL_WIDTH / 2, 460, 560, 140, 0, 0, Math.PI * 2);
    ctx.fill();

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

  private drawSwitcherBar(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 250, 240, 0.9)';
    ctx.strokeStyle = '#D4B07A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(435, 14, 410, 88, 44);
    ctx.fill();
    ctx.stroke();

    for (const btn of SWITCHER_SPECS) {
      const active = this.activeInstrument === btn.instrument;
      const scale = active ? 1.08 : 0.94;
      ctx.save();
      ctx.translate(btn.x, btn.y);
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.arc(0, 0, btn.r, 0, Math.PI * 2);
      ctx.fillStyle = active ? '#FFF3D1' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = active ? 5 : 3;
      ctx.strokeStyle = active ? btn.color : '#D0C4B4';
      ctx.stroke();

      const sprite = getSprite(btn.spriteKey);
      if (sprite) {
        ctx.drawImage(sprite, -btn.r * 0.72, -btn.r * 0.72, btn.r * 1.44, btn.r * 1.44);
      } else {
        ctx.fillStyle = btn.color;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawDrums(ctx: CanvasRenderingContext2D): void {
    const drumSprites: Record<PercussionKind, SpriteKey> = {
      bongo: 'drum-bongo',
      kick: 'drum-kick',
      tambourine: 'inst-tambourine',
      triangle: 'inst-triangle',
      cymbal: 'drum-cymbal'
    };

    for (const d of this.drums) {
      const s = 1 + Math.sin(d.bounce * Math.PI) * 0.15;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(s, s);

      const sprite = getSprite(drumSprites[d.kind]);
      if (sprite) {
        if (d.kind === 'cymbal' || d.kind === 'tambourine' || d.kind === 'triangle') {
          ctx.rotate(Math.sin(d.bounce * Math.PI * 3) * 0.12);
        }
        const mult = d.kind === 'bongo' ? 2.4 : 2.15;
        const drawSize = d.r * mult;
        ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        ctx.restore();
        continue;
      }

      if (d.kind === 'cymbal' || d.kind === 'triangle') {
        const tilt = Math.sin(d.bounce * Math.PI * 3) * 0.1;
        ctx.rotate(tilt);
        ctx.fillStyle = d.kind === 'triangle' ? '#E2E8F0' : '#FFE875';
        ctx.strokeStyle = d.rim;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = d.color;
        ctx.strokeStyle = d.rim;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, 0, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFF9EC';
        ctx.beginPath();
        ctx.arc(0, 0, d.r * 0.76, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawXylophone(ctx: CanvasRenderingContext2D): void {
    const centerY = 448;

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

      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.roundRect(-bar.w / 2 + 4, -bar.h / 2 + 7, bar.w, bar.h, 22);
      ctx.fill();

      ctx.fillStyle = bar.color;
      ctx.strokeStyle = bar.shade;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-bar.w / 2, -bar.h / 2, bar.w, bar.h, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.roundRect(-bar.w / 2 + 12, -bar.h / 2 + 10, bar.w - 24, 24, 12);
      ctx.fill();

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

  private drawPiano(ctx: CanvasRenderingContext2D): void {
    // Cozy red wooden toy piano casing around keys
    ctx.save();
    ctx.fillStyle = '#E04F5F';
    ctx.strokeStyle = '#9E2A3B';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(145, 315, 990, 265, 30);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (const key of this.bars) {
      const dip = Math.sin(key.bounce * Math.PI) * 10;
      const cx = key.x + key.w / 2;
      ctx.save();
      ctx.translate(cx, 452 + dip * 0.5);

      ctx.fillStyle = 'rgba(40, 20, 20, 0.2)';
      ctx.beginPath();
      ctx.roundRect(-key.w / 2 + 2, -108 + 8, key.w - 4, 216, 16);
      ctx.fill();

      ctx.fillStyle = key.bounce > 0.15 ? '#FFF3D6' : '#FFFFFF';
      ctx.strokeStyle = '#D5C7B8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-key.w / 2 + 2, -108, key.w - 4, 216, 16);
      ctx.fill();
      ctx.stroke();

      // Colorful dot at bottom of each key for toddler visual mapping
      ctx.fillStyle = key.color;
      ctx.beginPath();
      ctx.arc(0, 74, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Decorative black keys between C-D, D-E, F-G, G-A, A-B
    const blackIndices = [0, 1, 3, 4, 5];
    ctx.save();
    for (const idx of blackIndices) {
      const k = this.bars[idx];
      const bx = k.x + k.w + 9;
      ctx.fillStyle = '#2B2D42';
      ctx.strokeStyle = '#111322';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx - 22, 336, 44, 118, [0, 0, 12, 12]);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGuitar(ctx: CanvasRenderingContext2D): void {
    // Warm honey-wood guitar soundboard & rosette soundhole
    ctx.save();
    ctx.fillStyle = '#D9934C';
    ctx.strokeStyle = '#8D5524';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(145, 315, 990, 265, 42);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E8AE68';
    ctx.beginPath();
    ctx.roundRect(172, 335, 936, 225, 28);
    ctx.fill();

    // Soundhole ring
    ctx.fillStyle = '#4E2A14';
    ctx.strokeStyle = '#42A5F5';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(640, 448, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bridge pegs on left & right
    ctx.fillStyle = '#5D3615';
    ctx.beginPath();
    ctx.roundRect(172, 336, 26, 224, 10);
    ctx.roundRect(1082, 336, 26, 224, 10);
    ctx.fill();
    ctx.restore();

    for (const str of this.strings) {
      const vib = Math.sin(this.time * 48) * str.bounce * 11;
      ctx.save();
      ctx.strokeStyle = str.color;
      ctx.lineWidth = 8 + str.bounce * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(192, str.y);
      ctx.quadraticCurveTo(640, str.y + vib, 1088, str.y);
      ctx.stroke();

      // White tuning peg circles at left & right
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(185, str.y, 7, 0, Math.PI * 2);
      ctx.arc(1095, str.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawTrumpetStage(ctx: CanvasRenderingContext2D): void {
    // 8 golden brass bells + colorful pearl valves
    for (const item of this.bars) {
      const pop = 1 + Math.sin(item.bounce * Math.PI) * 0.14;
      const cx = item.x + item.w / 2;
      const cy = 448;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pop, pop);

      // Golden horn pipe
      const hornGrad = ctx.createLinearGradient(-32, 0, 32, 0);
      hornGrad.addColorStop(0, '#D97706');
      hornGrad.addColorStop(0.45, '#FDE047');
      hornGrad.addColorStop(1, '#CA8A04');
      ctx.fillStyle = hornGrad;
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-40, -96);
      ctx.lineTo(40, -96);
      ctx.quadraticCurveTo(22, -20, 22, 92);
      ctx.lineTo(-22, 92);
      ctx.quadraticCurveTo(-22, -20, -40, -96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bell rim highlight
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.ellipse(0, -96, 36, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pearl valve button
      ctx.fillStyle = item.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 38, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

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
    this.drawSwitcherBar(ctx);
    this.drawDrums(ctx);

    if (this.activeInstrument === 'xylophone') {
      this.drawXylophone(ctx);
    } else if (this.activeInstrument === 'piano') {
      this.drawPiano(ctx);
    } else if (this.activeInstrument === 'guitar') {
      this.drawGuitar(ctx);
    } else {
      this.drawTrumpetStage(ctx);
    }

    this.drawFloatingNotes(ctx);
    this.particles.render(ctx);
    this.hint.render(ctx);
    this.homeButton.render(ctx);
  }
}
