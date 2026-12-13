import { audio } from '../../engine/audio';
import {
  drawEndDishButtons,
  drawNextButton,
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
const CAR_Y = 400;
const NEXT_BTN = { x: 1180, y: 560, r: 58 };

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
  private lastFoamX = 0;
  private lastFoamY = 0;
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
    this.showEndButtons = false;
    this.toolX = 960;
    this.toolY = 290;
    audio.playHonk();
    this.hint.setConfig(null);
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    if (this.honkFlash > 0) this.honkFlash = Math.max(0, this.honkFlash - dt * 2.5);
    if (this.carBounce > 0) this.carBounce = Math.max(0, this.carBounce - dt * 3.5);

    if (this.phase === 'drive_in') {
      this.carX += (CAR_X - this.carX) * Math.min(1, dt * 5.2);
      this.wheelRot += dt * 9;
      if (Math.abs(CAR_X - this.carX) < 6) {
        this.carX = CAR_X;
        this.phase = 'mud';
        this.hint.setEnabled(true);
        this.hint.setConfig({ mode: 'rub', x1: CAR_X - 110, y1: CAR_Y, x2: CAR_X + 110, y2: CAR_Y });
      }
    } else if (this.phase === 'mud' && this.isMudCleaned()) {
      this.transitionTimer += dt;
      if (this.transitionTimer >= 0.7) {
        this.transitionTimer = 0;
        this.phase = 'foam';
        this.hint.setConfig({ mode: 'rub', x1: CAR_X - 110, y1: CAR_Y - 20, x2: CAR_X + 110, y2: CAR_Y + 20 });
      }
    } else if (this.phase === 'foam' && this.state.foamPuffs.length >= 14) {
      this.transitionTimer += dt;
      if (this.transitionTimer >= 0.7) {
        this.transitionTimer = 0;
        this.phase = 'rinse';
        this.hint.setConfig({ mode: 'rub', x1: CAR_X - 110, y1: CAR_Y, x2: CAR_X + 110, y2: CAR_Y });
      }
    } else if (this.phase === 'rinse' && this.isFoamRinsed()) {
      this.transitionTimer += dt;
      if (this.transitionTimer >= 0.75) {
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
      drawWaterHose(ctx, this.toolX, this.toolY, this.isPointerDown);
    } else if (this.phase === 'foam') {
      drawYellowSponge(ctx, this.toolX, this.toolY);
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

    if (this.canAdvanceManually()) {
      drawNextButton(ctx, NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.r, this.time, 'arrow');
    }

    if (this.phase === 'celebrate' && this.showEndButtons) {
      drawEndDishButtons(ctx, this.time, (c, x, y, r) => {
        drawVehicle(c, VEHICLE_LIST[(VEHICLE_LIST.indexOf(this.state.vehicleId) + 1) % VEHICLE_LIST.length], x, y + 4, r / 195, this.time);
      });
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;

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
    this.lastFoamX = p.x;
    this.lastFoamY = p.y;
    this.applyToolAt(p.x, p.y);
  }

  public onPointerMove(p: PointerState): void {
    if (this.homeButton.onPointerMove(p)) return;
    if (!this.isPointerDown) return;
    this.toolX = p.x;
    this.toolY = p.y;
    this.applyToolAt(p.x, p.y);
  }

  public onPointerUp(p: PointerState): void {
    if (this.homeButton.onPointerUp(p)) return;
    this.isPointerDown = false;
  }

  private applyToolAt(wx: number, wy: number): void {
    const ox = (wx - this.carX) / 1.05;
    const oy = (wy - CAR_Y) / 1.05;

    if (this.phase === 'mud') {
      audio.playSpray();
      this.particles.burst(wx - 28, wy + 4, 3, ['#81D4FA', '#E1F5FE'], {
        minSpeed: 50,
        maxSpeed: 150,
        minSize: 4,
        maxSize: 8,
        life: 0.35
      });
      for (const m of this.state.mudSpots) {
        if (m.clean >= 1) continue;
        if (Math.hypot(ox - m.ox, oy - m.oy) <= m.r + 58) {
          m.clean = Math.min(1, m.clean + 0.34);
          if (m.clean >= 1) {
            audio.playPop(1.15);
          }
        }
      }
    } else if (this.phase === 'foam') {
      if (Math.hypot(ox, oy) <= 215 && Math.hypot(wx - this.lastFoamX, wy - this.lastFoamY) >= 34) {
        this.lastFoamX = wx;
        this.lastFoamY = wy;
        this.addFoamPuff(ox, oy, wx, wy);
      } else if (this.state.foamPuffs.length === 0 && Math.hypot(ox, oy) <= 215) {
        this.addFoamPuff(ox, oy, wx, wy);
      }
    } else if (this.phase === 'rinse') {
      audio.playSpray();
      this.particles.burst(wx - 28, wy + 4, 3, ['#81D4FA', '#FFFFFF'], {
        minSpeed: 50,
        maxSpeed: 150,
        minSize: 4,
        maxSize: 8,
        life: 0.35
      });
      for (const f of this.state.foamPuffs) {
        if (f.rinsed >= 1) continue;
        if (Math.hypot(ox - f.ox, oy - f.oy) <= f.r + 65) {
          f.rinsed = Math.min(1, f.rinsed + 0.4);
          if (f.rinsed >= 1) {
            audio.playBubble();
          }
        }
      }
    }
  }

  private addFoamPuff(ox: number, oy: number, wx: number, wy: number): void {
    if (this.state.foamPuffs.length >= 22) {
      this.state.foamPuffs.shift();
    }
    this.state.foamPuffs.push({
      ox,
      oy,
      r: 26 + Math.random() * 14,
      rinsed: 0
    });
    audio.playBubble();
    this.particles.burst(wx, wy, 4, ['#FFFFFF', '#B3E5FC'], {
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });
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
      return this.state.mudSpots.filter((m) => m.clean >= 1).length >= 7;
    }
    if (this.phase === 'foam') {
      return this.state.foamPuffs.length >= 8;
    }
    if (this.phase === 'rinse') {
      const rinsed = this.state.foamPuffs.filter((f) => f.rinsed >= 1).length;
      return rinsed >= Math.max(1, this.state.foamPuffs.length - 2);
    }
    return false;
  }

  private advancePhase(): void {
    this.transitionTimer = 0;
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
