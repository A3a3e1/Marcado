import { audio } from '../../engine/audio';
import { TastingCharacter } from '../../engine/character';
import {
  drawEndDishButtons,
  END_HOME_BTN,
  END_REPLAY_BTN,
  hitTestCircle
} from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { drawPizza, drawPizzaIcon } from './pizzaRenderer';
import { PizzaStep, StepContext } from './PizzaStep';

const PIZZA_X = 510;
const PIZZA_Y = 395;
const PIZZA_RADIUS = 215;
const CHAR_X = 1045;
const CHAR_Y = 415;

export class EatStep implements PizzaStep {
  private ctx!: StepContext;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();

  /** 0 = whole slice, 1 = half-eaten with bite mark, 2 = eaten */
  private slicesBites: number[] = [0, 0, 0, 0, 0, 0];
  private bounce = 0;
  private steamTimer = 0;
  private finished = false;
  private time = 0;

  constructor(onReplay: () => void, onGoHome: () => void) {
    this.onReplay = onReplay;
    this.onGoHome = onGoHome;
  }

  public enter(ctx: StepContext): void {
    this.ctx = ctx;
    this.slicesBites = [0, 0, 0, 0, 0, 0];
    this.bounce = 0;
    this.steamTimer = 0;
    this.finished = false;
    this.time = 0;
    this.character.reset();

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: PIZZA_X, y1: PIZZA_Y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false;
  }

  public update(dt: number): void {
    this.time += dt;
    this.character.update(dt);
    if (this.bounce > 0) {
      this.bounce = Math.max(0, this.bounce - dt * 3.5);
    }

    if (!this.finished) {
      this.steamTimer += dt;
      if (this.steamTimer >= 0.2) {
        this.steamTimer = 0;
        this.ctx.particles.spawnSteam(PIZZA_X, PIZZA_Y - 120, 150);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.character.render(ctx, CHAR_X, CHAR_Y, 0.95);

    if (!this.finished) {
      // Festive plate
      ctx.save();
      ctx.translate(PIZZA_X, PIZZA_Y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 14, PIZZA_RADIUS + 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, PIZZA_RADIUS + 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#FFF3D1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, PIZZA_RADIUS + 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const scale = 1 + Math.sin(this.bounce * Math.PI * 3) * 0.06 * this.bounce;
      drawPizza(ctx, this.ctx.state, PIZZA_X, PIZZA_Y, PIZZA_RADIUS, {
        slicesBites: this.slicesBites,
        scale
      });
    } else {
      drawEndDishButtons(ctx, this.time, drawPizzaIcon, 'dish-pizza');
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.finished) {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y, 12)) {
        audio.playPop(1.15);
        this.onReplay();
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y, 12)) {
        audio.playPop(1.0);
        this.onGoHome();
        return;
      }
      return;
    }

    const dx = p.x - PIZZA_X;
    const dy = p.y - PIZZA_Y;
    if (Math.hypot(dx, dy) > PIZZA_RADIUS + 85) return;

    const sliceIdx = this.findNearestRemainingSlice(dx, dy);
    if (sliceIdx === -1) return;

    this.slicesBites[sliceIdx]++;
    this.bounce = 1;
    this.character.triggerEat();
    audio.playCrunch();

    const midAngle = (sliceIdx * Math.PI) / 3 - Math.PI / 2 + Math.PI / 6;
    const biteCount = this.slicesBites[sliceIdx];
    const distFactor = biteCount === 1 ? 0.25 : biteCount === 2 ? 0.52 : 0.78;
    const biteX = PIZZA_X + Math.cos(midAngle) * (PIZZA_RADIUS * distFactor);
    const biteY = PIZZA_Y + Math.sin(midAngle) * (PIZZA_RADIUS * distFactor);

    this.ctx.particles.burst(biteX, biteY, 12, ['#DDA059', '#FFD166', '#E24A3B'], {
      shape: 'crumb',
      minSpeed: 85,
      maxSpeed: 240,
      minSize: 6,
      maxSize: 13
    });
    this.ctx.particles.burst(biteX, biteY - 20, 5, ['#FF595E', '#FF85A1', '#FFD166'], {
      shape: 'heart',
      minSpeed: 50,
      maxSpeed: 150,
      minSize: 8,
      maxSize: 14,
      gravity: -80,
      life: 0.9
    });

    if (this.slicesBites.every((b) => b >= 3)) {
      this.finished = true;
      this.character.celebrate();
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.confetti(PIZZA_X + 120, PIZZA_Y - 40, 64);
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}

  private findNearestRemainingSlice(dx: number, dy: number): number {
    let angle = Math.atan2(dy, dx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    const preferred = Math.floor(angle / (Math.PI / 3)) % 6;
    if (this.slicesBites[preferred] < 3) return preferred;

    for (let offset = 1; offset <= 3; offset++) {
      const cw = (preferred + offset) % 6;
      if (this.slicesBites[cw] < 3) return cw;
      const ccw = (preferred - offset + 6) % 6;
      if (this.slicesBites[ccw] < 3) return ccw;
    }
    return -1;
  }
}
