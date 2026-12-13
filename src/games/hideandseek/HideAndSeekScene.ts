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
import { getSprite, SpriteKey } from '../../engine/sprites';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

export type AnimalKind = 'teddy' | 'bunny' | 'cat' | 'duck' | 'frog';
type SpotKind = 'bush' | 'tree' | 'gift' | 'hay' | 'tent' | 'flowers';
type DecoyKind = 'butterfly' | 'ladybug' | 'apple' | 'bird';
type RoundPhase = 'intro' | 'hiding' | 'shuffling' | 'searching' | 'found' | 'celebrate';

interface HidingSpot {
  id: number;
  kind: SpotKind;
  x: number;
  y: number;
  r: number;
  checked: boolean;
  wiggleAnim: number;
  shakeAnim: number;
}

interface DecoyEntity {
  kind: DecoyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  phase: number;
}

interface ShufflePair {
  aIdx: number;
  bIdx: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

interface CelebrateFriend {
  animal: AnimalKind;
  x: number;
  y: number;
  bounce: number;
  phase: number;
}

const ANIMAL_COLORS: Record<AnimalKind, string> = {
  teddy: '#C9854B',
  bunny: '#F48FB1',
  cat: '#FFAB40',
  duck: '#FFD54F',
  frog: '#66BB6A'
};

const ALL_ANIMALS: AnimalKind[] = ['teddy', 'bunny', 'cat', 'duck', 'frog'];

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

  if (kind !== 'teddy') {
    const animalSpriteMap: Record<Exclude<AnimalKind, 'teddy'>, SpriteKey> = {
      bunny: 'hide-bunny',
      cat: 'hide-cat',
      duck: 'hide-duck',
      frog: 'hide-frog'
    };
    const animalSprite = getSprite(animalSpriteMap[kind]);
    if (animalSprite) {
      ctx.drawImage(animalSprite, -52, -52, 104, 104);
      ctx.restore();
      return;
    }
  }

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
    ctx.fillStyle = '#FFF5F8';
    ctx.beginPath();
    ctx.arc(0, 4, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 143, 177, 0.45)';
    ctx.beginPath();
    ctx.arc(-22, 12, 9, 0, Math.PI * 2);
    ctx.arc(22, 12, 9, 0, Math.PI * 2);
    ctx.fill();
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
    ctx.fillStyle = '#FFB74D';
    ctx.strokeStyle = '#D97B1E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 6, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#E65100';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const sx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(sx, -31);
      ctx.lineTo(sx, -19);
      ctx.stroke();
    }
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
    ctx.fillStyle = '#FFD54F';
    ctx.strokeStyle = '#E09F1F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-6, -42, 8, 13, -0.3, 0, Math.PI * 2);
    ctx.ellipse(5, -44, 7, 14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 4, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
  ctx.beginPath();
  ctx.arc(-20, -28, 16, 0, Math.PI * 2);
  ctx.arc(20, -28, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 8, 46, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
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

  for (const fx of [-22, 18, 2]) {
    const fy = fx === 2 ? 18 : 6;
    ctx.fillStyle = fx === 18 ? '#FFD54F' : '#FF80AB';
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDecoy(ctx: CanvasRenderingContext2D, d: DecoyEntity, time: number): void {
  const alpha = Math.min(1, d.life / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(d.x, d.y);

  if (d.kind === 'butterfly') {
    const flap = Math.abs(Math.sin(time * 16 + d.phase));
    ctx.fillStyle = '#BA68C8';
    ctx.strokeStyle = '#7B1FA2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-10 * flap - 4, -5, 11 * flap + 4, 14, -0.4, 0, Math.PI * 2);
    ctx.ellipse(10 * flap + 4, -5, 11 * flap + 4, 14, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3E2723';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'ladybug') {
    ctx.fillStyle = '#EF5350';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.arc(-5, -4, 3, 0, Math.PI * 2);
    ctx.arc(5, -4, 3, 0, Math.PI * 2);
    ctx.arc(0, 5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'apple') {
    ctx.fillStyle = '#FF5252';
    ctx.strokeStyle = '#C62828';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#66BB6A';
    ctx.beginPath();
    ctx.ellipse(6, -15, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Little blue bird
    const flap = Math.sin(time * 18 + d.phase) * 7;
    ctx.fillStyle = '#4FC3F7';
    ctx.strokeStyle = '#0288D1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-18, -16 + flap, -20, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFB300';
    ctx.beginPath();
    ctx.moveTo(14, -3);
    ctx.lineTo(23, 1);
    ctx.lineTo(14, 5);
    ctx.closePath();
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
  private roundOrder: AnimalKind[] = [];
  private roundIndex = 0;
  private phase: RoundPhase = 'intro';
  private phaseTimer = 0;
  private targetSpotId = 0;
  private peekLevel = 0;
  private swipeAccum = 0;
  private isSwipingTarget = false;
  private lastSwipeX = 0;
  private lastSwipeY = 0;
  private peekWiggleTimer = 0;

  private foundAnimals: Set<AnimalKind> = new Set();
  private shufflePair: ShufflePair | null = null;
  private decoys: DecoyEntity[] = [];
  private celebrateFriends: CelebrateFriend[] = [];
  private clouds: { x: number; y: number; scale: number; speed: number }[] = [];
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
    this.onBack = onBack;
    this.homeButton = new HomeHoldButton(onBack);
  }

  public enter(): void {
    this.time = 0;
    this.homeButton.reset();
    this.particles.clear();
    this.decoys = [];
    this.foundAnimals.clear();

    this.clouds = [
      { x: 220, y: 95, scale: 0.9, speed: 12 },
      { x: 690, y: 78, scale: 1.15, speed: 9 },
      { x: 1090, y: 112, scale: 0.8, speed: 15 }
    ];

    this.roundOrder = [...ALL_ANIMALS];
    for (let i = this.roundOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = this.roundOrder[i];
      this.roundOrder[i] = this.roundOrder[j];
      this.roundOrder[j] = tmp;
    }

    this.startRound(0);
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private createSpots(): HidingSpot[] {
    const layout: { kind: SpotKind; x: number; y: number; r: number }[] = [
      { kind: 'bush', x: 250, y: 260, r: 92 },
      { kind: 'tree', x: 640, y: 255, r: 92 },
      { kind: 'gift', x: 1030, y: 260, r: 88 },
      { kind: 'hay', x: 290, y: 465, r: 92 },
      { kind: 'tent', x: 640, y: 465, r: 96 },
      { kind: 'flowers', x: 990, y: 465, r: 92 }
    ];
    return layout.map((cfg, idx) => ({
      id: idx,
      kind: cfg.kind,
      x: cfg.x,
      y: cfg.y,
      r: cfg.r,
      checked: false,
      wiggleAnim: 0,
      shakeAnim: 0
    }));
  }

  private startRound(index: number): void {
    this.roundIndex = index;
    this.phase = 'intro';
    this.phaseTimer = 0;
    this.peekLevel = 0;
    this.swipeAccum = 0;
    this.isSwipingTarget = false;
    this.peekWiggleTimer = 0;
    this.shufflePair = null;
    this.spots = this.createSpots();
    this.targetSpotId = Math.floor(Math.random() * this.spots.length);

    audio.playChirp(0.95 + index * 0.08);
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private currentAnimal(): AnimalKind {
    return this.roundOrder[this.roundIndex] ?? 'teddy';
  }

  private getTargetSpot(): HidingSpot {
    return this.spots[this.targetSpotId] ?? this.spots[0];
  }

  private beginSearching(): void {
    this.phase = 'searching';
    this.phaseTimer = 0;
    this.peekWiggleTimer = 1.4;
    const target = this.getTargetSpot();
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: target.x, y1: target.y });
  }

  private triggerFound(): void {
    if (this.phase === 'found' || this.phase === 'celebrate') return;
    const target = this.getTargetSpot();
    target.checked = true;
    target.shakeAnim = 1;
    this.peekLevel = 2;
    this.isSwipingTarget = false;
    this.phase = 'found';
    this.phaseTimer = 0;
    this.foundAnimals.add(this.currentAnimal());
    this.hint.setEnabled(false);
    this.hint.setConfig(null);

    audio.playDing();
    audio.playChirp(1.1 + this.roundIndex * 0.08);
    this.particles.confetti(target.x, target.y - 30, 32);
  }

  private startCelebration(): void {
    this.phase = 'celebrate';
    this.phaseTimer = 0;
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
    audio.playFanfare();
    this.particles.confetti(VIRTUAL_WIDTH / 2, 260, 72);

    const coords = [
      { x: 240, y: 270 },
      { x: 440, y: 235 },
      { x: 640, y: 220 },
      { x: 840, y: 235 },
      { x: 1040, y: 270 }
    ];
    this.celebrateFriends = this.roundOrder.map((animal, idx) => ({
      animal,
      x: coords[idx].x,
      y: coords[idx].y,
      bounce: 1,
      phase: idx * 0.9
    }));
  }

  private spawnDecoy(spot: HidingSpot): void {
    const kinds: DecoyKind[] = ['butterfly', 'ladybug', 'apple', 'bird'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const vx = kind === 'apple' ? (Math.random() < 0.5 ? -85 : 85) : (Math.random() - 0.5) * 90;
    const vy = kind === 'apple' ? -130 : -110 - Math.random() * 55;
    this.decoys.push({
      kind,
      x: spot.x,
      y: spot.y - 24,
      vx,
      vy,
      life: 1.5,
      maxLife: 1.5,
      phase: Math.random() * Math.PI * 2
    });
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

    for (const spot of this.spots) {
      if (spot.wiggleAnim > 0) spot.wiggleAnim = Math.max(0, spot.wiggleAnim - dt * 1.4);
      if (spot.shakeAnim > 0) spot.shakeAnim = Math.max(0, spot.shakeAnim - dt * 2.6);
    }

    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.kind === 'apple' || d.kind === 'ladybug') {
        d.vy += 320 * dt;
      } else {
        d.x += Math.sin(this.time * 7 + d.phase) * 45 * dt;
      }
      if (d.life <= 0) this.decoys.splice(i, 1);
    }

    this.phaseTimer += dt;

    if (this.phase === 'intro') {
      if (this.phaseTimer >= 0.95) {
        this.phase = 'hiding';
        this.phaseTimer = 0;
      }
      return;
    }

    if (this.phase === 'hiding') {
      const dur = this.roundIndex <= 1 ? 1.05 : 0.68;
      if (this.phaseTimer >= dur) {
        const target = this.getTargetSpot();
        target.shakeAnim = 0.8;
        audio.playPop(1.1);
        this.particles.burst(target.x, target.y - 10, 12, ['#66BB6A', '#FFD54F'], {
          shape: 'circle',
          minSpeed: 60,
          maxSpeed: 180
        });

        if (this.roundIndex >= 3) {
          const candidates = this.spots.filter((s) => s.id !== this.targetSpotId);
          const partner = candidates[Math.floor(Math.random() * candidates.length)];
          this.shufflePair = {
            aIdx: this.targetSpotId,
            bIdx: partner.id,
            ax: target.x,
            ay: target.y,
            bx: partner.x,
            by: partner.y
          };
          this.phase = 'shuffling';
          this.phaseTimer = 0;
        } else {
          this.beginSearching();
        }
      }
      return;
    }

    if (this.phase === 'shuffling' && this.shufflePair) {
      const dur = 0.9;
      const t = Math.min(1, this.phaseTimer / dur);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const arc = Math.sin(t * Math.PI) * 58;
      const sp = this.shufflePair;
      const spotA = this.spots[sp.aIdx];
      const spotB = this.spots[sp.bIdx];
      spotA.x = sp.ax + (sp.bx - sp.ax) * ease;
      spotA.y = sp.ay + (sp.by - sp.ay) * ease - arc;
      spotB.x = sp.bx + (sp.ax - sp.bx) * ease;
      spotB.y = sp.by + (sp.ay - sp.by) * ease + arc;

      if (t >= 1) {
        spotA.x = sp.bx;
        spotA.y = sp.by;
        spotB.x = sp.ax;
        spotB.y = sp.ay;
        this.shufflePair = null;
        this.beginSearching();
      }
      return;
    }

    if (this.phase === 'searching') {
      this.peekWiggleTimer += dt;
      if (this.peekWiggleTimer >= 2.3) {
        this.peekWiggleTimer = 0;
        const target = this.getTargetSpot();
        target.wiggleAnim = 1;
        audio.playChirp(0.85 + this.roundIndex * 0.06);
      }
      return;
    }

    if (this.phase === 'found') {
      if (this.phaseTimer >= 1.35) {
        if (this.roundIndex + 1 < this.roundOrder.length) {
          this.startRound(this.roundIndex + 1);
        } else {
          this.startCelebration();
        }
      }
      return;
    }

    if (this.phase === 'celebrate') {
      for (const f of this.celebrateFriends) {
        if (f.bounce > 0) f.bounce = Math.max(0, f.bounce - dt * 2.5);
      }
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'celebrate') {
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
      for (const f of this.celebrateFriends) {
        if (Math.hypot(p.x - f.x, p.y - f.y) <= 68) {
          f.bounce = 1;
          audio.playChirp(1.05);
          this.particles.burst(f.x, f.y - 35, 8, ['#FFD54F', '#FF80AB'], {
            shape: 'heart',
            minSpeed: 50,
            maxSpeed: 150
          });
          return;
        }
      }
      return;
    }

    if (this.phase !== 'searching') return;

    for (const spot of this.spots) {
      const dx = p.x - spot.x;
      const dy = p.y - spot.y;
      if (dx * dx + dy * dy > (spot.r + 22) * (spot.r + 22)) continue;

      if (spot.id === this.targetSpotId) {
        if (this.peekLevel === 0) {
          this.peekLevel = 1;
          spot.shakeAnim = 1;
          this.swipeAccum = 0;
          this.isSwipingTarget = true;
          this.lastSwipeX = p.x;
          this.lastSwipeY = p.y;
          audio.playPop(1.1);
          audio.playChirp(1.05);
          this.particles.burst(
            spot.x,
            spot.y - 25,
            16,
            ['#66BB6A', '#FFD54F', '#FFF59D'],
            { shape: 'star', minSpeed: 70, maxSpeed: 210 }
          );
          this.hint.setConfig({ mode: 'tap', x1: spot.x, y1: spot.y });
        } else {
          this.triggerFound();
        }
        return;
      }

      if (!spot.checked) {
        spot.checked = true;
        spot.shakeAnim = 0.85;
        audio.playBubble();
        this.spawnDecoy(spot);
        this.particles.burst(spot.x, spot.y - 16, 10, ['#FFFFFF', '#AED581'], {
          shape: 'circle',
          minSpeed: 50,
          maxSpeed: 150
        });
      } else {
        spot.shakeAnim = 0.5;
        audio.playBubble();
      }
      return;
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.phase !== 'searching' || !p.isDown || this.peekLevel !== 1 || !this.isSwipingTarget) {
      return;
    }
    const target = this.getTargetSpot();
    const distFromTarget = Math.hypot(p.x - target.x, p.y - target.y);
    if (distFromTarget <= target.r + 36) {
      this.swipeAccum += Math.hypot(p.x - this.lastSwipeX, p.y - this.lastSwipeY);
      this.lastSwipeX = p.x;
      this.lastSwipeY = p.y;
      if (this.swipeAccum >= 40) {
        this.triggerFound();
      }
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    this.isSwipingTarget = false;
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D): void {
    const bounds = this.viewport.getVisibleWorldBounds();
    const bgSprite = getSprite('hide-bg');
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

    ctx.fillStyle = '#8FD65C';
    ctx.beginPath();
    ctx.ellipse(320, 415, 450, 95, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84CC52';
    ctx.beginPath();
    ctx.ellipse(980, 425, 480, 105, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  private drawPawPrints(ctx: CanvasRenderingContext2D): void {
    if (this.phase !== 'searching' || this.roundIndex > 1) return;
    const target = this.getTargetSpot();
    const sx = 640;
    const sy = 365;
    const count = 4;

    ctx.save();
    ctx.fillStyle = 'rgba(72, 128, 42, 0.34)';
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const px = sx + (target.x - sx) * t + (i % 2 === 0 ? -9 : 9);
      const py = sy + (target.y - sy) * t + 26;
      ctx.beginPath();
      ctx.ellipse(px, py, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 6, py - 7, 2.8, 0, Math.PI * 2);
      ctx.arc(px, py - 9, 2.8, 0, Math.PI * 2);
      ctx.arc(px + 6, py - 7, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSpotProp(ctx: CanvasRenderingContext2D, spot: HidingSpot): void {
    const isTarget = spot.id === this.targetSpotId;
    const wiggle =
      spot.wiggleAnim > 0 ? Math.sin(spot.wiggleAnim * Math.PI * 4) * 0.08 : 0;
    const shake =
      spot.shakeAnim > 0 ? Math.sin(spot.shakeAnim * Math.PI * 6) * 0.12 : 0;

    ctx.save();
    ctx.translate(spot.x, spot.y);
    ctx.rotate(wiggle + shake);
    if (spot.checked) {
      ctx.globalAlpha = 0.35;
      ctx.translate(0, 26);
      ctx.scale(0.86, 0.72);
    }

    ctx.fillStyle = 'rgba(40, 80, 25, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 52, 82, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle ear/tuft hint when target wiggles, or full half-peek after step 1
    if (this.phase === 'searching' && isTarget && this.peekLevel === 1) {
      drawAnimal(ctx, this.currentAnimal(), 0, -64 + Math.sin(this.time * 8) * 3, 0.88);
    } else if (this.phase === 'searching' && isTarget && spot.wiggleAnim > 0.1) {
      const peekY = -56 - Math.sin(spot.wiggleAnim * Math.PI) * 14;
      ctx.fillStyle = ANIMAL_COLORS[this.currentAnimal()];
      ctx.beginPath();
      ctx.arc(-15, peekY, 10, 0, Math.PI * 2);
      ctx.arc(15, peekY, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    const spotSpriteMap: Record<SpotKind, SpriteKey> = {
      bush: 'spot-bush',
      tree: 'spot-tree',
      gift: 'spot-gift',
      hay: 'spot-hay',
      tent: 'spot-tent',
      flowers: 'spot-flowers'
    };
    const spotSprite = getSprite(spotSpriteMap[spot.kind]);
    if (spotSprite) {
      ctx.drawImage(spotSprite, -84, -92, 168, 168);
      ctx.restore();
      return;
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
      ctx.fillStyle = '#8D5524';
      ctx.strokeStyle = '#5D3615';
      ctx.lineWidth = 3;
      drawRoundedPath(ctx, -38, -28, 76, 84, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3B200D';
      ctx.beginPath();
      ctx.ellipse(0, 12, 22, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.arc(-36, -42, 34, 0, Math.PI * 2);
      ctx.arc(36, -42, 34, 0, Math.PI * 2);
      ctx.arc(0, -56, 44, 0, Math.PI * 2);
      ctx.fill();
    } else if (spot.kind === 'gift') {
      ctx.fillStyle = '#FF6B8B';
      ctx.strokeStyle = '#D63E62';
      ctx.lineWidth = 3;
      drawRoundedPath(ctx, -62, -26, 124, 80, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF8FA6';
      drawRoundedPath(ctx, -68, -42, 136, 28, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD54F';
      ctx.fillRect(-12, -42, 24, 96);
      ctx.beginPath();
      ctx.ellipse(-18, -50, 16, 10, -0.35, 0, Math.PI * 2);
      ctx.ellipse(18, -50, 16, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (spot.kind === 'hay') {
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
    } else if (spot.kind === 'tent') {
      ctx.fillStyle = '#4FC3F7';
      ctx.strokeStyle = '#0288D1';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-82, 52);
      ctx.lineTo(0, -64);
      ctx.lineTo(82, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      ctx.moveTo(-36, 52);
      ctx.lineTo(0, -64);
      ctx.lineTo(36, 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.moveTo(-22, 52);
      ctx.quadraticCurveTo(0, -8, 22, 52);
      ctx.closePath();
      ctx.fill();
    } else {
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
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = '#73B94E';
    ctx.lineWidth = 3.5;
    drawRoundedPath(ctx, startX - 42, y - 32, 324, 64, 32);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < this.roundOrder.length; i++) {
      const cx = startX + i * 60;
      const animal = this.roundOrder[i];
      const isFound = this.foundAnimals.has(animal);
      const isActive = i === this.roundIndex && this.phase !== 'celebrate';

      if (isActive) {
        const pulseR = 26 + Math.sin(this.time * 6) * 2.5;
        ctx.beginPath();
        ctx.arc(cx, y, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFB300';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, y, 22, 0, Math.PI * 2);
      ctx.fillStyle = isFound
        ? ANIMAL_COLORS[animal]
        : isActive
          ? '#FFF6D6'
          : '#E2ECE2';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isFound || isActive ? '#FFFFFF' : '#B7C9B4';
      ctx.stroke();

      if (isFound || isActive) {
        drawAnimal(ctx, animal, cx, y + 1, 0.34);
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

    if (this.phase === 'celebrate') {
      for (const f of this.celebrateFriends) {
        const b = Math.sin(f.bounce * Math.PI) * 26;
        const bob = Math.sin(this.time * 3.2 + f.phase) * 5;
        drawAnimal(ctx, f.animal, f.x, f.y - b + bob, 1.12);
      }
      this.particles.render(ctx);
      drawEndDishButtons(ctx, this.time, (c, x, y, r) => {
        drawHideSeekIcon(c, x, y, r * 0.9);
      });
      this.hint.render(ctx);
      this.homeButton.render(ctx);
      return;
    }

    this.drawPawPrints(ctx);

    for (const spot of this.spots) {
      this.drawSpotProp(ctx, spot);
    }

    for (const d of this.decoys) {
      drawDecoy(ctx, d, this.time);
    }

    const animal = this.currentAnimal();
    if (this.phase === 'intro') {
      const waveY = Math.abs(Math.sin(this.time * 7)) * 18;
      drawAnimal(ctx, animal, VIRTUAL_WIDTH / 2, 355 - waveY, 1.45);
    } else if (this.phase === 'hiding') {
      const dur = this.roundIndex <= 1 ? 1.05 : 0.68;
      const t = Math.min(1, this.phaseTimer / dur);
      const ease = 1 - Math.pow(1 - t, 2);
      const target = this.getTargetSpot();
      const ax = VIRTUAL_WIDTH / 2 + (target.x - VIRTUAL_WIDTH / 2) * ease;
      const ay = 355 + (target.y - 355) * ease - Math.sin(t * Math.PI) * 115;
      const scale = 1.45 - 0.85 * ease;
      drawAnimal(ctx, animal, ax, ay, scale);
    } else if (this.phase === 'found') {
      const target = this.getTargetSpot();
      const pop = Math.min(1.4, this.phaseTimer * 3.8);
      const hop = Math.abs(Math.sin(this.phaseTimer * 7)) * 22;
      drawAnimal(ctx, animal, target.x, target.y - 24 - hop, pop);
    }

    this.particles.render(ctx);
    this.hint.render(ctx);
    this.homeButton.render(ctx);
  }
}
