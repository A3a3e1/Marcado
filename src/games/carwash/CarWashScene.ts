import { audio } from '../../engine/audio';
import {
  drawEndDishButtons,
  drawStepProgressBar,
  END_HOME_BTN,
  END_REPLAY_BTN,
  hitTestCircle,
  HomeHoldButton
} from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { Viewport } from '../../engine/viewport';
import {
  drawCarWashBackground,
  drawVehicle,
  drawWaterHose,
  drawYellowSponge
} from './carWashRenderer';
import { CarWashState, VEHICLE_LIST, VehicleId } from './carWashState';

type WashPhase = 'pick' | 'drive_in' | 'mud' | 'foam' | 'rinse' | 'celebrate';

interface VehicleCard {
  id: VehicleId;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
}

const CAR_X = 640;
const CAR_Y = 478;
const NEXT_BTN = { x: 1135, y: 375, r: 74 };
const TARGET_FOAM_PUFFS = 24;
const MAX_FOAM_PUFFS = 32;

const VEHICLE_CARDS: VehicleCard[] = [
  { id: 'firetruck', x: 430, y: 245, w: 350, h: 210, bg: '#FFF3F0', border: '#FF6B54' },
  { id: 'tractor', x: 850, y: 245, w: 350, h: 210, bg: '#F2FCEB', border: '#66BB6A' },
  { id: 'police', x: 430, y: 485, w: 350, h: 210, bg: '#EFF7FF', border: '#42A5F5' },
  { id: 'dumptruck', x: 850, y: 485, w: 350, h: 210, bg: '#FFFBEB', border: '#F59E0B' }
];

export class CarWashScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onGoHub: () => void;
  private readonly homeButton: HomeHoldButton;
  private readonly state = new CarWashState();

  private phase: WashPhase = 'pick';
  private time = 0;
  private carX = CAR_X;
  private wheelRot = 0;
  private honkFlash = 0;
  private carBounce = 0;
  private transitionTimer = 0;

  private isPointerDown = false;
  private toolX = 950;
  private toolY = 300;
  private lastToolX = 0;
  private lastToolY = 0;
  private lastFoamX = 0;
  private lastFoamY = 0;
  private sprayCooldown = 0;
  private stageReadyDingPlayed = false;
  private showEndButtons = false;

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onGoHub: () => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onGoHub = onGoHub;
    this.homeButton = new HomeHoldButton(onGoHub);
  }

  public enter(): void {
    this.homeButton.reset();
    this.particles.clear();
    this.phase = 'pick';
    this.time = 0;
    this.isPointerDown = false;
    this.sprayCooldown = 0;
    this.stageReadyDingPlayed = false;
    this.showEndButtons = false;
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: VEHICLE_CARDS[0].x, y1: VEHICLE_CARDS[0].y });
  }

  public exit(): void {
    this.homeButton.reset();
    this.hint.setConfig(null);
  }

  private startVehicle(id: VehicleId): void {
    this.state.reset(id);
    this.phase = 'drive_in';
    this.carX = -260;
    this.wheelRot = 0;
    this.honkFlash = 1;
    this.carBounce = 0;
    this.transitionTimer = 0;
    this.isPointerDown = false;
    this.sprayCooldown = 0;
    this.stageReadyDingPlayed = false;
    this.showEndButtons = false;
    this.toolX = 960;
    this.toolY = 270;
    audio.playHonk();
    this.hint.setConfig(null);
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    if (this.honkFlash > 0) this.honkFlash = Math.max(0, this.honkFlash - dt * 2.5);
    if (this.carBounce > 0) this.carBounce = Math.max(0, this.carBounce - dt * 3.5);
    if (this.sprayCooldown > 0) this.sprayCooldown = Math.max(0, this.sprayCooldown - dt);

    if (this.phase === 'drive_in') {
      this.carX += (CAR_X - this.carX) * Math.min(1, dt * 5.2);
      this.wheelRot += dt * 9;
      if (Math.abs(CAR_X - this.carX) < 6) {
        this.carX = CAR_X;
        this.phase = 'mud';
        this.stageReadyDingPlayed = false;
        this.hint.setEnabled(true);
        this.hint.setConfig({ mode: 'rub', x1: CAR_X - 110, y1: CAR_Y, x2: CAR_X + 110, y2: CAR_Y });
      }
    } else if (this.phase === 'mud') {
      if (this.isMudCleaned() && !this.stageReadyDingPlayed) {
        this.stageReadyDingPlayed = true;
        this.isPointerDown = false;
        audio.playDing();
        this.particles.burst(CAR_X, CAR_Y - 40, 18, ['#FFD54F', '#4FC3F7', '#FFFFFF'], {
          shape: 'star',
          minSize: 7,
          maxSize: 15
        });
        this.hint.setConfig({ mode: 'tap', x1: NEXT_BTN.x, y1: NEXT_BTN.y });
      }
    } else if (this.phase === 'foam') {
      if (this.state.foamPuffs.length >= TARGET_FOAM_PUFFS && !this.stageReadyDingPlayed) {
        this.stageReadyDingPlayed = true;
        this.isPointerDown = false;
        audio.playDing();
        this.particles.burst(CAR_X, CAR_Y - 40, 18, ['#FFFFFF', '#B3E5FC', '#FFD54F'], {
          shape: 'star',
          minSize: 7,
          maxSize: 15
        });
        this.hint.setConfig({ mode: 'tap', x1: NEXT_BTN.x, y1: NEXT_BTN.y });
      }
    } else if (this.phase === 'rinse' && this.isFoamRinsed()) {
      if (this.transitionTimer === 0) {
        this.isPointerDown = false;
      }
      this.transitionTimer += dt;
      if (this.transitionTimer >= 0.65) {
        this.transitionTimer = 0;
        this.phase = 'celebrate';
        this.showEndButtons = true;
        audio.playFanfare();
        this.particles.confetti(CAR_X, CAR_Y - 60, 64);
        this.hint.setConfig({ mode: 'tap', x1: CAR_X, y1: CAR_Y });
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawCarWashBackground(ctx, this.viewport, this.time);

    if (this.phase === 'pick') {
      for (let i = 0; i < VEHICLE_CARDS.length; i++) {
        const c = VEHICLE_CARDS[i];
        const bob = Math.sin(this.time * 2.5 + i * 0.8) * 4;
        ctx.save();
        ctx.translate(c.x, c.y + bob);

        ctx.fillStyle = 'rgba(38, 50, 56, 0.16)';
        ctx.beginPath();
        ctx.roundRect(-c.w * 0.5, -c.h * 0.5 + 10, c.w, c.h, 32);
        ctx.fill();

        ctx.fillStyle = c.bg;
        ctx.strokeStyle = c.border;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h, 32);
        ctx.fill();
        ctx.stroke();

        drawVehicle(ctx, c.id, 0, 12, 0.56, this.time);
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    const bounceScale = 1 + Math.sin(this.carBounce * Math.PI * 3) * 0.05 * this.carBounce;
    drawVehicle(ctx, this.state.vehicleId, this.carX, CAR_Y, 1.05 * bounceScale, this.time, {
      wheelRot: this.wheelRot,
      mudSpots: this.state.mudSpots,
      foamPuffs: this.state.foamPuffs,
      honkFlash: this.honkFlash,
      cleanShine: this.phase === 'celebrate'
    });

    if (this.phase === 'mud' || this.phase === 'rinse') {
      drawWaterHose(ctx, this.toolX, this.toolY, this.isPointerDown, this.time);
    } else if (this.phase === 'foam') {
      drawYellowSponge(ctx, this.toolX, this.toolY, this.isPointerDown, this.time);
    }

    const stepIdx =
      this.phase === 'drive_in' || this.phase === 'mud'
        ? 0
        : this.phase === 'foam'
          ? 1
          : this.phase === 'rinse'
            ? 2
            : 3;
    drawStepProgressBar(ctx, stepIdx, 4);
    this.homeButton.render(ctx);

    if (this.phase === 'mud' || this.phase === 'foam' || this.phase === 'rinse') {
      this.drawNextToolButton(ctx);
    }

    if (this.phase === 'celebrate' && this.showEndButtons) {
      drawEndDishButtons(ctx, this.time, (c, x, y, r) => {
        drawVehicle(c, VEHICLE_LIST[(VEHICLE_LIST.indexOf(this.state.vehicleId) + 1) % VEHICLE_LIST.length], x, y + 4, r / 195, this.time);
      });
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'pick') {
      for (const c of VEHICLE_CARDS) {
        if (
          p.x >= c.x - c.w * 0.5 &&
          p.x <= c.x + c.w * 0.5 &&
          p.y >= c.y - c.h * 0.5 &&
          p.y <= c.y + c.h * 0.5
        ) {
          this.startVehicle(c.id);
          return;
        }
      }
      return;
    }

    if (this.canAdvanceManually() && hitTestCircle(NEXT_BTN, p.x, p.y, 12)) {
      audio.playPop(1.2);
      this.advancePhase();
      return;
    }

    if (this.phase === 'celebrate') {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y, 12)) {
        audio.playPop(1.15);
        this.phase = 'pick';
        this.hint.setConfig({ mode: 'tap', x1: VEHICLE_CARDS[0].x, y1: VEHICLE_CARDS[0].y });
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y, 12)) {
        audio.playPop(1.0);
        this.onGoHub();
        return;
      }
      if (Math.hypot(p.x - this.carX, p.y - CAR_Y) <= 230) {
        this.carBounce = 1;
        this.honkFlash = 1;
        audio.playHonk();
        this.particles.burst(this.carX, CAR_Y - 50, 10, ['#FFD166', '#4FC3F7', '#FF7B54'], {
          shape: 'star',
          minSize: 6,
          maxSize: 13
        });
      }
      return;
    }

    this.isPointerDown = true;
    this.toolX = p.x;
    this.toolY = p.y;
    this.lastToolX = p.x;
    this.lastToolY = p.y;
    this.lastFoamX = p.x;
    this.lastFoamY = p.y;
    this.applyToolAt(p.x, p.y, 0, true);
  }

  public onPointerMove(p: PointerState): void {
    if (this.homeButton.onPointerMove(p)) return;
    if (!this.isPointerDown) return;
    const moveDist = Math.hypot(p.x - this.lastToolX, p.y - this.lastToolY);
    this.lastToolX = p.x;
    this.lastToolY = p.y;
    this.toolX = p.x;
    this.toolY = p.y;
    this.applyToolAt(p.x, p.y, moveDist, false);
  }

  public onPointerUp(p: PointerState): void {
    if (this.homeButton.onPointerUp(p)) return;
    this.isPointerDown = false;
  }

  private applyToolAt(wx: number, wy: number, moveDist: number, isTap: boolean): void {
    const ox = (wx - this.carX) / 1.05;
    const oy = (wy - CAR_Y) / 1.05;

    if (this.phase === 'mud') {
      if (this.stageReadyDingPlayed) return;
      if (!isTap && moveDist < 2) return;

      if (this.sprayCooldown <= 0) {
        this.sprayCooldown = 0.11;
        audio.playSpray();
        this.particles.burst(wx - 28, wy + 4, 3, ['#81D4FA', '#E1F5FE'], {
          minSpeed: 50,
          maxSpeed: 150,
          minSize: 4,
          maxSize: 8,
          life: 0.35
        });
      }

      const delta = isTap ? 0.06 : Math.min(0.11, moveDist * 0.0022);
      let washedAnyMud = false;
      for (const m of this.state.mudSpots) {
        if (m.clean >= 1) continue;
        if (Math.hypot(ox - m.ox, oy - m.oy) <= m.r + 24) {
          m.clean = Math.min(1, m.clean + delta);
          washedAnyMud = true;
          if (m.clean >= 1) {
            audio.playPop(1.15);
          }
        }
      }
      if (washedAnyMud && Math.random() < 0.65) {
        this.particles.burst(wx - 44, wy + 30, 3, ['#8D6E63', '#6D4C41', '#81D4FA'], {
          minSpeed: 40,
          maxSpeed: 130,
          minSize: 5,
          maxSize: 9,
          gravity: 420,
          life: 0.45
        });
      }
    } else if (this.phase === 'foam') {
      if (Math.hypot(ox, oy) > 215) return;
      if (this.state.foamPuffs.length >= MAX_FOAM_PUFFS) return;
      if (
        this.state.foamPuffs.length === 0 ||
        Math.hypot(wx - this.lastFoamX, wy - this.lastFoamY) >= 40
      ) {
        const tooClose = this.state.foamPuffs.some(
          (f) => Math.hypot(ox - f.ox, oy - f.oy) < 28
        );
        if (!tooClose) {
          this.lastFoamX = wx;
          this.lastFoamY = wy;
          this.addFoamPuff(ox, oy, wx, wy);
        }
      }
    } else if (this.phase === 'rinse') {
      if (!isTap && moveDist < 2) return;

      if (this.sprayCooldown <= 0) {
        this.sprayCooldown = 0.11;
        audio.playSpray();
        this.particles.burst(wx - 28, wy + 4, 3, ['#81D4FA', '#FFFFFF'], {
          minSpeed: 50,
          maxSpeed: 150,
          minSize: 4,
          maxSize: 8,
          life: 0.35
        });
      }

      const delta = isTap ? 0.07 : Math.min(0.12, moveDist * 0.0024);
      for (const f of this.state.foamPuffs) {
        if (f.rinsed >= 1) continue;
        if (Math.hypot(ox - f.ox, oy - f.oy) <= f.r + 28) {
          f.rinsed = Math.min(1, f.rinsed + delta);
          if (f.rinsed >= 1) {
            audio.playBubble();
          }
        }
      }
    }
  }

  private addFoamPuff(ox: number, oy: number, wx: number, wy: number): void {
    this.state.foamPuffs.push({
      ox,
      oy,
      r: 26 + Math.random() * 14,
      rot: (Math.random() - 0.5) * 0.8,
      rinsed: 0
    });
    audio.playBubble();
    this.particles.burst(wx, wy, 5, ['#FFFFFF', '#B3E5FC', '#E1F5FE'], {
      minSize: 6,
      maxSize: 12,
      gravity: -90,
      life: 0.65
    });
  }

  private getStageProgress(): number {
    if (this.phase === 'mud') {
      const total = this.state.mudSpots.length;
      if (total === 0) return 1;
      const sum = this.state.mudSpots.reduce((acc, m) => acc + Math.min(1, m.clean), 0);
      return Math.min(1, sum / total);
    }
    if (this.phase === 'foam') {
      return Math.min(1, this.state.foamPuffs.length / TARGET_FOAM_PUFFS);
    }
    if (this.phase === 'rinse') {
      const total = this.state.foamPuffs.length;
      if (total === 0) return 1;
      const sum = this.state.foamPuffs.reduce((acc, f) => acc + Math.min(1, f.rinsed), 0);
      return Math.min(1, sum / total);
    }
    return 1;
  }

  private drawNextToolButton(ctx: CanvasRenderingContext2D): void {
    const unlocked = this.canAdvanceManually();
    const progress = this.getStageProgress();
    const pulse = unlocked ? 1 + Math.sin(this.time * 5.2) * 0.06 : 1;

    ctx.save();
    ctx.translate(NEXT_BTN.x, NEXT_BTN.y);
    ctx.scale(pulse, pulse);

    // Shadow
    ctx.fillStyle = 'rgba(38, 50, 56, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 7, NEXT_BTN.r, 0, Math.PI * 2);
    ctx.fill();

    // Base circle
    ctx.fillStyle = unlocked ? '#58B957' : '#F4F8FB';
    ctx.strokeStyle = unlocked ? '#FFFFFF' : '#B0C4D4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, NEXT_BTN.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Progress arc around rim
    if (progress > 0) {
      ctx.strokeStyle = unlocked ? '#FFE066' : '#4FC3F7';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, NEXT_BTN.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
    }

    // Next tool icon preview
    ctx.save();
    if (!unlocked) ctx.globalAlpha = 0.65;
    if (this.phase === 'mud') {
      ctx.scale(0.82, 0.82);
      drawYellowSponge(ctx, 0, 0, false, this.time);
    } else if (this.phase === 'foam') {
      ctx.scale(0.82, 0.82);
      drawWaterHose(ctx, 0, 0, false, this.time, false);
    } else {
      ctx.fillStyle = '#FFD54F';
      ctx.strokeStyle = '#E09F1F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 28 : 13;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  private isMudCleaned(): boolean {
    const cleaned = this.state.mudSpots.filter((m) => m.clean >= 1).length;
    return cleaned >= this.state.mudSpots.length;
  }

  private isFoamRinsed(): boolean {
    if (this.state.foamPuffs.length === 0) return true;
    return this.state.foamPuffs.every((f) => f.rinsed >= 1);
  }

  private canAdvanceManually(): boolean {
    if (this.phase === 'mud') {
      return this.state.mudSpots.filter((m) => m.clean >= 1).length >= 14;
    }
    if (this.phase === 'foam') {
      return this.state.foamPuffs.length >= 18;
    }
    if (this.phase === 'rinse') {
      const rinsed = this.state.foamPuffs.filter((f) => f.rinsed >= 1).length;
      return rinsed >= Math.max(1, Math.ceil(this.state.foamPuffs.length * 0.9));
    }
    return false;
  }

  private advancePhase(): void {
    this.transitionTimer = 0;
    this.isPointerDown = false;
    this.stageReadyDingPlayed = false;
    this.toolX = 960;
    this.toolY = 270;
    if (this.phase === 'mud') {
      for (const m of this.state.mudSpots) m.clean = 1;
      this.phase = 'foam';
      this.hint.setConfig({ mode: 'rub', x1: CAR_X - 110, y1: CAR_Y - 20, x2: CAR_X + 110, y2: CAR_Y + 20 });
    } else if (this.phase === 'foam') {
      this.phase = 'rinse';
      this.hint.setConfig({ mode: 'rub', x1: CAR_X - 110, y1: CAR_Y, x2: CAR_X + 110, y2: CAR_Y });
    } else if (this.phase === 'rinse') {
      for (const f of this.state.foamPuffs) f.rinsed = 1;
      this.phase = 'celebrate';
      this.showEndButtons = true;
      audio.playFanfare();
      this.particles.confetti(CAR_X, CAR_Y - 60, 64);
      this.hint.setConfig({ mode: 'tap', x1: CAR_X, y1: CAR_Y });
    }
  }
}
