import { audio } from '../../engine/audio';
import {
  END_HOME_BTN,
  END_REPLAY_BTN,
  HomeHoldButton,
  drawEndDishButtons,
  hitTestCircle
} from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { getSprite } from '../../engine/sprites';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

export type AnimalKind = 'teddy' | 'bunny' | 'cat' | 'duck' | 'frog';
type SpotKind = 'bush' | 'tree' | 'gift' | 'hay' | 'flowers';

interface HidingSpot {
  id: number;
  kind: SpotKind;
  x: number;
  y: number;
  r: number;
  animal: AnimalKind;
  found: boolean;
  popAnim: number;
  wiggleAnim: number;
  bounceAnim: number;
  peekPhase: number;
}

const ANIMAL_COLORS: Record<AnimalKind, string> = {
  teddy: '#C9854B',
  bunny: '#F48FB1',
  cat: '#FFAB40',
  duck: '#FFD54F',
  frog: '#66BB6A'
};

function drawRoundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawAnimal(
  ctx: CanvasRenderingContext2D,
  kind: AnimalKind,
  x: number,
  y: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (kind === 'teddy') {
    const sprite = getSprite('teddy-chef');
    if (sprite) {
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF8EC';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#E5B97E';
      ctx.stroke();
      ctx.drawImage(sprite, -50, -54, 100, 104);
      ctx.restore();
      return;
    }
    // Fallback vector teddy
    ctx.fillStyle = '#C9854B';
    ctx.beginPath();
    ctx.arc(-34, -36, 16, 0, Math.PI * 2);
    ctx.arc(34, -36, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F5D6B3';
    ctx.beginPath();
    ctx.ellipse(0, 12, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3E2723';
    ctx.beginPath();
    ctx.arc(-15, -10, 5, 0, Math.PI * 2);
    ctx.arc(15, -10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 5, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (kind === 'bunny') {
    // Ears
    ctx.fillStyle = '#FFF5F8';
    ctx.strokeStyle = '#E2A9BC';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 19, -46);
      ctx.rotate(side * 0.16);
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8BBD0';
      ctx.beginPath();
      ctx.ellipse(0, 2, 7, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF5F8';
      ctx.restore();
    }
    // Head
    ctx.fillStyle = '#FFF5F8';
    ctx.beginPath();
    ctx.arc(0, 4, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cheeks
    ctx.fillStyle = 'rgba(244, 143, 177, 0.45)';
    ctx.beginPath();
    ctx.arc(-22, 12, 9, 0, Math.PI * 2);
    ctx.arc(22, 12, 9, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#3B2C35';
    ctx.beginPath();
    ctx.arc(-15, -3, 5.5, 0, Math.PI * 2);
    ctx.arc(15, -3, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-17, -5, 2, 0, Math.PI * 2);
    ctx.arc(13, -5, 2, 0, Math.PI * 2);
    ctx.fill();
    // Pink nose + smile
    ctx.fillStyle = '#F06292';
    ctx.beginPath();
    ctx.ellipse(0, 7, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5D4037';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-5, 13, 5, 0, Math.PI);
    ctx.arc(5, 13, 5, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (kind === 'cat') {
    // Pointy ears
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#FFB74D';
      ctx.strokeStyle = '#D97B1E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(side * 12, -26);
      ctx.lineTo(side * 40, -52);
      ctx.lineTo(side * 38, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFCCBC';
      ctx.beginPath();
      ctx.moveTo(side * 18, -24);
      ctx.lineTo(side * 35, -42);
      ctx.lineTo(side * 34, -15);
      ctx.closePath();
      ctx.fill();
    }
    // Head
    ctx.fillStyle = '#FFB74D';
    ctx.strokeStyle = '#D97B1E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 6, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Forehead stripes
    ctx.strokeStyle = '#E65100';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const sx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(sx, -31);
      ctx.lineTo(sx, -19);
      ctx.stroke();
    }
    // Eyes
    ctx.fillStyle = '#3E2723';
    ctx.beginPath();
    ctx.arc(-16, 0, 5.5, 0, Math.PI * 2);
    ctx.arc(16, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-18, -2, 2, 0, Math.PI * 2);
    ctx.arc(14, -2, 2, 0, Math.PI * 2);
    ctx.fill();
    // Nose & whiskers
    ctx.fillStyle = '#F06292';
    ctx.beginPath();
    ctx.moveTo(-6, 9);
    ctx.lineTo(6, 9);
    ctx.lineTo(0, 15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5D4037';
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 22, 8);
      ctx.lineTo(side * 46, 4);
      ctx.moveTo(side * 22, 16);
      ctx.lineTo(side * 46, 18);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (kind === 'duck') {
    // Tuft
    ctx.fillStyle = '#FFD54F';
    ctx.strokeStyle = '#E09F1F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-6, -42, 8, 13, -0.3, 0, Math.PI * 2);
    ctx.ellipse(5, -44, 7, 14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Head
    ctx.beginPath();
    ctx.arc(0, 4, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Eyes
    ctx.fillStyle = '#2B2B2B';
    ctx.beginPath();
    ctx.arc(-16, -6, 5.5, 0, Math.PI * 2);
    ctx.arc(16, -6, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-18, -8, 2, 0, Math.PI * 2);
    ctx.arc(14, -8, 2, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = '#FF8A3D';
    ctx.strokeStyle = '#D95D14';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 13, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Frog
  ctx.fillStyle = '#7ED957';
  ctx.strokeStyle = '#4B9E29';
  ctx.lineWidth = 3;
  // Eye bumps
  ctx.beginPath();
  ctx.arc(-20, -28, 16, 0, Math.PI * 2);
  ctx.arc(20, -28, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Head
  ctx.beginPath();
  ctx.ellipse(0, 8, 46, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Eyes
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-20, -28, 10, 0, Math.PI * 2);
  ctx.arc(20, -28, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#23331D';
  ctx.beginPath();
  ctx.arc(-20, -27, 5.5, 0, Math.PI * 2);
  ctx.arc(20, -27, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Cheeks & big smile
  ctx.fillStyle = 'rgba(255, 138, 128, 0.55)';
  ctx.beginPath();
  ctx.arc(-26, 8, 8, 0, Math.PI * 2);
  ctx.arc(26, 8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2E6917';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 6, 22, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

export function drawHideSeekIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  // Peeking bunny ears
  ctx.fillStyle = '#FFF5F8';
  ctx.strokeStyle = '#E2A9BC';
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 16, -24);
    ctx.rotate(side * 0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8BBD0';
    ctx.beginPath();
    ctx.ellipse(0, 2, 5, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF5F8';
    ctx.restore();
  }

  // Leafy green bush in front
  ctx.fillStyle = '#4CAF50';
  ctx.strokeStyle = '#2E7D32';
  ctx.lineWidth = 3;
  const puffs = [
    { px: -28, py: 12, pr: 24 },
    { px: 28, py: 12, pr: 24 },
    { px: 0, py: -2, pr: 30 },
    { px: -14, py: 18, pr: 22 },
    { px: 14, py: 18, pr: 22 }
  ];
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.px, p.py, p.pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(-28, 12, 24, Math.PI * 0.65, Math.PI * 1.65);
  ctx.arc(0, -2, 30, Math.PI * 1.1, Math.PI * 1.9);
  ctx.arc(28, 12, 24, Math.PI * 1.35, Math.PI * 0.35);
  ctx.closePath();
  ctx.stroke();

  // Bright flowers on bush
  for (const fx of [-22, 18, 2]) {
    const fy = fx === 2 ? 18 : 6;
    ctx.fillStyle = fx === 18 ? '#FFD54F' : '#FF80AB';
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export class HideAndSeekScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private spots: HidingSpot[] = [];
  private time = 0;
  private activePeekIndex = 0;
  private peekTimer = 0;
  private allFoundTimer = 0;
  private celebrated = false;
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
    this.onBack = onBack;
    this.homeButton = new HomeHoldButton(onBack);
  }

  public enter(): void {
    this.time = 0;
    this.allFoundTimer = 0;
    this.celebrated = false;
    this.peekTimer = 0;
    this.homeButton.reset();
    this.particles.clear();

    this.clouds = [
      { x: 220, y: 95, scale: 0.9, speed: 12 },
      { x: 690, y: 78, scale: 1.15, speed: 9 },
      { x: 1090, y: 112, scale: 0.8, speed: 15 }
    ];

    const animals: AnimalKind[] = ['teddy', 'bunny', 'cat', 'duck', 'frog'];
    for (let i = animals.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = animals[i];
      animals[i] = animals[j];
      animals[j] = tmp;
    }

    const layout: { kind: SpotKind; x: number; y: number; r: number }[] = [
      { kind: 'bush', x: 270, y: 265, r: 95 },
      { kind: 'tree', x: 640, y: 255, r: 95 },
      { kind: 'gift', x: 1010, y: 265, r: 90 },
      { kind: 'hay', x: 435, y: 470, r: 95 },
      { kind: 'flowers', x: 845, y: 470, r: 95 }
    ];

    this.spots = layout.map((cfg, idx) => ({
      id: idx,
      kind: cfg.kind,
      x: cfg.x,
      y: cfg.y,
      r: cfg.r,
      animal: animals[idx],
      found: false,
      popAnim: 0,
      wiggleAnim: 0,
      bounceAnim: 0,
      peekPhase: idx * 1.1
    }));

    this.activePeekIndex = 0;
    this.updateHintTarget();
  }

  public exit(): void {
    this.hint.setEnabled(false);
  }

  private updateHintTarget(): void {
    const remaining = this.spots.filter((s) => !s.found);
    if (remaining.length === 0) {
      this.hint.setEnabled(false);
      this.hint.setConfig(null);
      return;
    }
    const target = remaining[0];
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: target.x, y1: target.y });
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.particles.update(dt);
    this.hint.update(dt);

    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > VIRTUAL_WIDTH + 180) c.x = -180;
    }

    this.peekTimer += dt;
    if (this.peekTimer > 2.1) {
      this.peekTimer = 0;
      const unfound = this.spots.filter((s) => !s.found);
      if (unfound.length > 0) {
        const pick = unfound[Math.floor(Math.random() * unfound.length)];
        this.activePeekIndex = pick.id;
        pick.wiggleAnim = 1;
      }
    }

    let foundCount = 0;
    for (const spot of this.spots) {
      if (spot.found) {
        foundCount++;
        spot.popAnim = Math.min(1, spot.popAnim + dt * 3.4);
      }
      if (spot.wiggleAnim > 0) {
        spot.wiggleAnim = Math.max(0, spot.wiggleAnim - dt * 1.4);
      }
      if (spot.bounceAnim > 0) {
        spot.bounceAnim = Math.max(0, spot.bounceAnim - dt * 2.8);
      }
    }

    if (foundCount === this.spots.length && !this.celebrated) {
      this.allFoundTimer += dt;
      if (this.allFoundTimer >= 0.75) {
        this.celebrated = true;
        audio.playFanfare();
        this.particles.confetti(VIRTUAL_WIDTH / 2, 260, 68);
      }
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.celebrated) {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y)) {
        audio.playPop(1.2);
        this.enter();
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y)) {
        audio.playPop(1.0);
        this.onBack();
        return;
      }
    }

    for (const spot of this.spots) {
      const dx = p.x - spot.x;
      const dy = p.y - spot.y;
      if (dx * dx + dy * dy <= (spot.r + 22) * (spot.r + 22)) {
        if (!spot.found) {
          spot.found = true;
          spot.popAnim = 0.05;
          spot.bounceAnim = 1;
          audio.playPop(1.15);
          audio.playChirp(0.95 + spot.id * 0.08);
          this.particles.burst(
            spot.x,
            spot.y - 20,
            22,
            ['#66BB6A', '#FFD54F', '#FF80AB', '#FFF59D'],
            { shape: 'star', minSpeed: 90, maxSpeed: 280 }
          );
          this.updateHintTarget();
        } else {
          spot.bounceAnim = 1;
          audio.playChirp(1.05 + spot.id * 0.08);
          this.particles.burst(
            spot.x,
            spot.y - 38,
            8,
            ['#FFD54F', '#FF80AB'],
            { shape: 'heart', minSpeed: 60, maxSpeed: 160 }
          );
        }
        return;
      }
    }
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
    sky.addColorStop(0, '#78CCFF');
    sky.addColorStop(0.55, '#DDF4FF');
    sky.addColorStop(0.56, '#A3DF72');
    sky.addColorStop(1, '#79C44B');
    ctx.fillStyle = sky;
    ctx.fillRect(
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top
    );

    // Warm sun
    ctx.save();
    ctx.translate(1090, 96);
    ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 62 + Math.sin(this.time * 2) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD94D';
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Fluffy clouds
    for (const c of this.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(-28, 6, 22, 0, Math.PI * 2);
      ctx.arc(0, -6, 30, 0, Math.PI * 2);
      ctx.arc(30, 6, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft rolling meadow hills
    ctx.fillStyle = '#8FD65C';
    ctx.beginPath();
    ctx.ellipse(320, 415, 450, 95, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84CC52';
    ctx.beginPath();
    ctx.ellipse(980, 425, 480, 105, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  private drawSpotProp(
    ctx: CanvasRenderingContext2D,
    spot: HidingSpot,
    isFaded: boolean
  ): void {
    const wiggle =
      !spot.found && spot.wiggleAnim > 0
        ? Math.sin(spot.wiggleAnim * Math.PI * 4) * 0.08
        : 0;
    const isPeeking = !spot.found && this.activePeekIndex === spot.id;

    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate(wiggle);
    if (isFaded) {
      ctx.globalAlpha = 0.35;
      ctx.translate(0, 28);
      ctx.scale(0.86, 0.72);
    }

    // Shadow
    ctx.fillStyle = 'rgba(40, 80, 25, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 52, 82, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle peeking ears/eyes when unfound and active
    if (isPeeking) {
      const peekY = -58 - Math.abs(Math.sin(this.time * 4)) * 12;
      ctx.fillStyle = ANIMAL_COLORS[spot.animal];
      ctx.beginPath();
      ctx.arc(-16, peekY, 10, 0, Math.PI * 2);
      ctx.arc(16, peekY, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    if (spot.kind === 'bush') {
      const puffs = [
        { x: -42, y: 12, r: 36, c: '#3FA34D' },
        { x: 42, y: 12, r: 36, c: '#3FA34D' },
        { x: 0, y: -16, r: 46, c: '#4EC05C' },
        { x: -24, y: 20, r: 34, c: '#4EC05C' },
        { x: 24, y: 20, r: 34, c: '#4EC05C' }
      ];
      for (const p of puffs) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FF7EB3';
      ctx.beginPath();
      ctx.arc(-28, -4, 8, 0, Math.PI * 2);
      ctx.arc(24, 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      ctx.arc(-28, -4, 3.5, 0, Math.PI * 2);
      ctx.arc(24, 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (spot.kind === 'tree') {
      // Trunk
      ctx.fillStyle = '#8D5524';
      ctx.strokeStyle = '#5D3615';
      ctx.lineWidth = 3;
      drawRoundedPath(ctx, -38, -28, 76, 84, 18);
      ctx.fill();
      ctx.stroke();
      // Dark hollow
      ctx.fillStyle = '#3B200D';
      ctx.beginPath();
      ctx.ellipse(0, 12, 22, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      // Canopy
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.arc(-36, -42, 34, 0, Math.PI * 2);
      ctx.arc(36, -42, 34, 0, Math.PI * 2);
      ctx.arc(0, -56, 44, 0, Math.PI * 2);
      ctx.fill();
    } else if (spot.kind === 'gift') {
      // Gift box
      ctx.fillStyle = '#FF6B8B';
      ctx.strokeStyle = '#D63E62';
      ctx.lineWidth = 3;
      drawRoundedPath(ctx, -62, -26, 124, 80, 14);
      ctx.fill();
      ctx.stroke();
      // Lid
      ctx.fillStyle = '#FF8FA6';
      drawRoundedPath(ctx, -68, -42, 136, 28, 10);
      ctx.fill();
      ctx.stroke();
      // Ribbon
      ctx.fillStyle = '#FFD54F';
      ctx.fillRect(-12, -42, 24, 96);
      ctx.beginPath();
      ctx.ellipse(-18, -50, 16, 10, -0.35, 0, Math.PI * 2);
      ctx.ellipse(18, -50, 16, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (spot.kind === 'hay') {
      // Golden haystack
      ctx.fillStyle = '#F7C948';
      ctx.strokeStyle = '#D99B16';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-78, 52);
      ctx.quadraticCurveTo(-68, -44, 0, -50);
      ctx.quadraticCurveTo(68, -44, 78, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#E0A81B';
      ctx.lineWidth = 4;
      for (const sx of [-38, -14, 14, 38]) {
        ctx.beginPath();
        ctx.moveTo(sx * 0.5, -26);
        ctx.lineTo(sx, 44);
        ctx.stroke();
      }
    } else {
      // Flower patch & pot
      ctx.fillStyle = '#5BB347';
      ctx.beginPath();
      ctx.ellipse(0, 26, 74, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      const blooms = [
        { bx: -38, by: -6, c: '#FF70A6' },
        { bx: 0, by: -20, c: '#AB7BFF' },
        { bx: 38, by: -4, c: '#FF9770' }
      ];
      for (const b of blooms) {
        ctx.strokeStyle = '#388E3C';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(b.bx, b.by + 6);
        ctx.lineTo(b.bx, 34);
        ctx.stroke();
        ctx.fillStyle = b.c;
        for (let a = 0; a < 5; a++) {
          const ang = (a / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(b.bx + Math.cos(ang) * 14, b.by + Math.sin(ang) * 14, 11, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(b.bx, b.by, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawTopProgress(ctx: CanvasRenderingContext2D): void {
    const startX = VIRTUAL_WIDTH / 2 - 120;
    const y = 54;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = '#73B94E';
    ctx.lineWidth = 3;
    drawRoundedPath(ctx, startX - 42, y - 30, 324, 60, 30);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < this.spots.length; i++) {
      const cx = startX + i * 60;
      const spot = this.spots[i];
      ctx.beginPath();
      ctx.arc(cx, y, 22, 0, Math.PI * 2);
      ctx.fillStyle = spot.found ? ANIMAL_COLORS[spot.animal] : '#E2ECE2';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = spot.found ? '#FFFFFF' : '#B7C9B4';
      ctx.stroke();

      if (spot.found) {
        drawAnimal(ctx, spot.animal, cx, y + 1, 0.34);
      } else {
        ctx.fillStyle = '#99AD96';
        ctx.beginPath();
        ctx.arc(cx, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.drawBackdrop(ctx);
    this.drawTopProgress(ctx);

    for (const spot of this.spots) {
      if (spot.found) {
        this.drawSpotProp(ctx, spot, true);
        const popScale = Math.min(1.12, spot.popAnim * 1.18);
        const bounce = Math.sin(spot.bounceAnim * Math.PI) * 26;
        const idleBob = Math.sin(this.time * 3 + spot.peekPhase) * 4;
        drawAnimal(
          ctx,
          spot.animal,
          spot.x,
          spot.y - 16 - bounce + idleBob,
          1.15 * popScale
        );
      } else {
        this.drawSpotProp(ctx, spot, false);
      }
    }

    this.particles.render(ctx);

    if (this.celebrated) {
      drawEndDishButtons(ctx, this.time, (c, x, y, r) => {
        drawHideSeekIcon(c, x, y, r * 0.9);
      });
    }

    this.hint.render(ctx);
    this.homeButton.render(ctx);
  }
}
