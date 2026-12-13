import { audio } from '../../engine/audio';
import { hitTestCircle } from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { drawPizza, drawSlicedIngredient } from './pizzaRenderer';
import { TOPPING_LIST, ToppingType } from './pizzaState';
import { PizzaStep, StepContext } from './PizzaStep';

const PIZZA_X = 640;
const PIZZA_Y = 300;
const PIZZA_RADIUS = 192;
const INNER_LIMIT = PIZZA_RADIUS * 0.83 * 0.88;
const MAX_TOPPINGS = 40;

interface ToppingBowl {
  type: ToppingType;
  x: number;
  y: number;
  r: number;
}

interface DraggingTopping {
  type: ToppingType;
  x: number;
  y: number;
  startX: number;
  startY: number;
  moved: boolean;
  sourceBowl: ToppingBowl;
}

interface FlyingTopping {
  type: ToppingType;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  nx: number;
  ny: number;
  rot: number;
  t: number;
}

const BOWLS: ToppingBowl[] = TOPPING_LIST.map((type, idx) => ({
  type,
  x: 225 + idx * 185,
  y: 565,
  r: 62
}));

export class ToppingStep implements PizzaStep {
  private ctx!: StepContext;
  private dragging: DraggingTopping | null = null;
  private flying: FlyingTopping[] = [];
  private time = 0;

  public enter(ctx: StepContext): void {
    this.ctx = ctx;
    this.dragging = null;
    this.flying = [];
    this.time = 0;

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'drag',
      x1: BOWLS[0].x,
      y1: BOWLS[0].y,
      x2: PIZZA_X - 40,
      y2: PIZZA_Y
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.ctx.state.toppings.length >= 3;
  }

  public getNextButtonIcon(): 'arrow' | 'oven' {
    return 'oven';
  }

  public update(dt: number): void {
    this.time += dt;

    for (const t of this.ctx.state.toppings) {
      if (t.bounce > 0) {
        t.bounce = Math.max(0, t.bounce - dt * 2.5);
      }
    }

    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      f.t += dt * 3.2;
      if (f.t >= 1) {
        this.addTopping(f.type, f.nx, f.ny, f.rot, f.endX, f.endY);
        this.flying.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPizza(ctx, this.ctx.state, PIZZA_X, PIZZA_Y, PIZZA_RADIUS);

    // Subtle magnetic drop zone halo while dragging
    if (this.dragging && this.dragging.moved) {
      ctx.save();
      ctx.strokeStyle = 'rgba(102, 187, 106, 0.45)';
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.arc(PIZZA_X, PIZZA_Y, PIZZA_RADIUS + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5 topping bowls along bottom
    for (const bowl of BOWLS) {
      const wasChopped = this.ctx.state.choppedCounts[bowl.type] > 0;
      drawToppingBowl(ctx, bowl, wasChopped);
    }

    // Flying tapped toppings
    for (const f of this.flying) {
      const t = f.t;
      const x = f.startX + (f.endX - f.startX) * t;
      const y = f.startY + (f.endY - f.startY) * t - Math.sin(t * Math.PI) * 90;
      drawSlicedIngredient(ctx, f.type, x, y, 1.15, f.rot);
    }

    // Dragged topping under finger
    if (this.dragging) {
      drawSlicedIngredient(ctx, this.dragging.type, this.dragging.x, this.dragging.y, 1.35, 0);
    }
  }

  public onPointerDown(p: PointerState): void {
    // Check topping bowls first
    for (const bowl of BOWLS) {
      if (hitTestCircle(bowl, p.x, p.y, 14)) {
        this.dragging = {
          type: bowl.type,
          x: p.x,
          y: p.y,
          startX: p.x,
          startY: p.y,
          moved: false,
          sourceBowl: bowl
        };
        audio.playPop(0.95);
        return;
      }
    }

    // Check tap on already-placed topping on pizza -> bounce!
    const distFromPizza = Math.hypot(p.x - PIZZA_X, p.y - PIZZA_Y);
    if (distFromPizza <= PIZZA_RADIUS) {
      for (let i = this.ctx.state.toppings.length - 1; i >= 0; i--) {
        const t = this.ctx.state.toppings[i];
        const tx = PIZZA_X + t.x * INNER_LIMIT;
        const ty = PIZZA_Y + t.y * INNER_LIMIT;
        if (Math.hypot(p.x - tx, p.y - ty) <= 36) {
          t.bounce = 1;
          audio.playPop(1.25);
          this.ctx.particles.burst(tx, ty, 5, ['#FFD166', '#FFFFFF'], {
            shape: 'star',
            minSize: 5,
            maxSize: 9,
            life: 0.4
          });
          return;
        }
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    if (!this.dragging) return;
    this.dragging.x = p.x;
    this.dragging.y = p.y;
    if (Math.hypot(p.x - this.dragging.startX, p.y - this.dragging.startY) > 18) {
      this.dragging.moved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    if (!this.dragging) return;
    const drag = this.dragging;
    this.dragging = null;

    // Single tap on bowl -> fly piece onto a nice spot on pizza
    if (!drag.moved) {
      const spot = this.findNiceSpot();
      const endX = PIZZA_X + spot.nx * INNER_LIMIT;
      const endY = PIZZA_Y + spot.ny * INNER_LIMIT;
      this.flying.push({
        type: drag.type,
        startX: drag.sourceBowl.x,
        startY: drag.sourceBowl.y,
        endX,
        endY,
        nx: spot.nx,
        ny: spot.ny,
        rot: Math.random() * Math.PI * 2,
        t: 0
      });
      return;
    }

    // Drop with generous magnetic snap onto pizza
    const dx = p.x - PIZZA_X;
    const dy = p.y - PIZZA_Y;
    const dist = Math.hypot(dx, dy);
    if (dist <= PIZZA_RADIUS + 85) {
      let nx = dx / INNER_LIMIT;
      let ny = dy / INNER_LIMIT;
      const mag = Math.hypot(nx, ny);
      if (mag > 0.92) {
        nx = (nx / mag) * 0.92;
        ny = (ny / mag) * 0.92;
      }
      const snapX = PIZZA_X + nx * INNER_LIMIT;
      const snapY = PIZZA_Y + ny * INNER_LIMIT;
      this.addTopping(drag.type, nx, ny, Math.random() * Math.PI * 2, snapX, snapY);
    }
  }

  private findNiceSpot(): { nx: number; ny: number } {
    let bestNx = 0;
    let bestNy = 0;
    let bestMinDist = -1;

    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.85;
      const nx = Math.cos(angle) * r;
      const ny = Math.sin(angle) * r;

      let minDist = 999;
      for (const existing of this.ctx.state.toppings) {
        const d = Math.hypot(nx - existing.x, ny - existing.y);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestNx = nx;
        bestNy = ny;
      }
    }

    return { nx: bestNx, ny: bestNy };
  }

  private addTopping(
    type: ToppingType,
    nx: number,
    ny: number,
    rotation: number,
    wx: number,
    wy: number
  ): void {
    if (this.ctx.state.toppings.length >= MAX_TOPPINGS) {
      this.ctx.state.toppings.shift();
    }
    this.ctx.state.toppings.push({
      type,
      x: nx,
      y: ny,
      rotation,
      scale: 1.08,
      bounce: 1
    });

    audio.playPop(1.05 + Math.random() * 0.25);
    this.ctx.particles.burst(wx, wy, 6, ['#FFE082', '#FFFFFF'], {
      shape: 'star',
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });
  }
}

function drawToppingBowl(
  ctx: CanvasRenderingContext2D,
  bowl: ToppingBowl,
  hasStarBadge: boolean
): void {
  ctx.save();
  ctx.translate(bowl.x, bowl.y);

  // Shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
  ctx.beginPath();
  ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
  ctx.fill();

  // Bowl body
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E0B489';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF7EA';
  ctx.beginPath();
  ctx.arc(0, 0, bowl.r * 0.82, 0, Math.PI * 2);
  ctx.fill();

  // Cluster of 3 slices inside bowl
  drawSlicedIngredient(ctx, bowl.type, -15, 8, 0.95, -0.3);
  drawSlicedIngredient(ctx, bowl.type, 16, 10, 0.95, 0.4);
  drawSlicedIngredient(ctx, bowl.type, 0, -12, 1.05, 0.1);

  if (hasStarBadge) {
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bowl.r * 0.68, -bowl.r * 0.68, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
