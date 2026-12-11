import { audio } from '../../engine/audio';
import { hitTestCircle } from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { drawPizza } from './pizzaRenderer';
import { getSauceColor, getSauceHighlight, SauceType } from './pizzaState';
import { PizzaStep, StepContext } from './PizzaStep';

const PIZZA_X = 685;
const PIZZA_Y = 390;
const PIZZA_RADIUS = 220;
const INNER_RADIUS = PIZZA_RADIUS * 0.83;
const GRID_SIZE = 10;

interface SauceBowl {
  type: SauceType;
  x: number;
  y: number;
  r: number;
}

const BOWLS: SauceBowl[] = [
  { type: 'tomato', x: 205, y: 270, r: 84 },
  { type: 'cream', x: 205, y: 490, r: 84 }
];

export class SauceStep implements PizzaStep {
  private ctx!: StepContext;
  private isSpreading = false;
  private ladleX = 335;
  private ladleY = 270;
  private lastPaintX = 0;
  private lastPaintY = 0;
  private coveredCells = new Set<number>();
  private totalValidCells = 1;
  private autoFilled = false;
  private unlocked = false;

  public enter(ctx: StepContext): void {
    this.ctx = ctx;
    this.isSpreading = false;
    this.ladleX = 345;
    this.ladleY = 265;
    this.coveredCells.clear();
    this.autoFilled = ctx.state.sauceDone;
    this.unlocked = ctx.state.sauceDone;

    // Count cells inside the pizza sauce circle
    let count = 0;
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const nx = ((gx + 0.5) / GRID_SIZE) * 2 - 1;
        const ny = ((gy + 0.5) / GRID_SIZE) * 2 - 1;
        if (nx * nx + ny * ny <= 0.85 * 0.85) {
          count++;
        }
      }
    }
    this.totalValidCells = Math.max(1, count);

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'rub',
      x1: PIZZA_X - 85,
      y1: PIZZA_Y - 40,
      x2: PIZZA_X + 85,
      y2: PIZZA_Y + 40
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.unlocked;
  }

  public update(dt: number): void {
    if (!this.isSpreading) {
      const activeBowl = BOWLS.find((b) => b.type === this.ctx.state.sauceType) ?? BOWLS[0];
      const restX = activeBowl.x + 110;
      const restY = activeBowl.y - 10;
      this.ladleX += (restX - this.ladleX) * Math.min(1, dt * 8);
      this.ladleY += (restY - this.ladleY) * Math.min(1, dt * 8);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // Draw pizza base + current sauce
    drawPizza(ctx, this.ctx.state, PIZZA_X, PIZZA_Y, PIZZA_RADIUS);

    // Draw 2 sauce bowls on the left
    for (const bowl of BOWLS) {
      const selected = this.ctx.state.sauceType === bowl.type;
      drawSauceBowl(ctx, bowl.x, bowl.y, bowl.r, bowl.type, selected);
    }

    // Draw ladle
    drawLadle(ctx, this.ladleX, this.ladleY, this.ctx.state.sauceType);
  }

  public onPointerDown(p: PointerState): void {
    // Check sauce bowl selection
    for (const bowl of BOWLS) {
      if (hitTestCircle(bowl, p.x, p.y, 12)) {
        if (this.ctx.state.sauceType !== bowl.type) {
          this.ctx.state.sauceType = bowl.type;
          if (this.autoFilled) {
            this.ctx.state.fillAllSauce(bowl.type);
          }
          audio.playPop(1.1);
          this.ctx.particles.burst(bowl.x, bowl.y, 10, [getSauceColor(bowl.type), '#FFFFFF'], {
            minSize: 5,
            maxSize: 10,
            life: 0.45
          });
        } else {
          audio.playPop(1.0);
        }
        return;
      }
    }

    // Start spreading on pizza
    const dist = Math.hypot(p.x - PIZZA_X, p.y - PIZZA_Y);
    if (dist <= PIZZA_RADIUS + 20) {
      this.isSpreading = true;
      this.ladleX = p.x;
      this.ladleY = p.y;
      this.lastPaintX = p.x;
      this.lastPaintY = p.y;
      this.paintAt(p.x, p.y, 44);
      audio.playSpread();
    }
  }

  public onPointerMove(p: PointerState): void {
    if (!this.isSpreading) return;
    this.ladleX = p.x;
    this.ladleY = p.y;

    const dist = Math.hypot(p.x - this.lastPaintX, p.y - this.lastPaintY);
    const steps = Math.max(1, Math.ceil(dist / 16));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const ix = this.lastPaintX + (p.x - this.lastPaintX) * t;
      const iy = this.lastPaintY + (p.y - this.lastPaintY) * t;
      this.paintAt(ix, iy, 38);
    }
    this.lastPaintX = p.x;
    this.lastPaintY = p.y;

    if (dist > 4) {
      audio.playSpread();
    }
  }

  public onPointerUp(_p: PointerState): void {
    this.isSpreading = false;
  }

  private paintAt(wx: number, wy: number, brushRadiusWorld: number): void {
    const dx = wx - PIZZA_X;
    const dy = wy - PIZZA_Y;
    if (Math.hypot(dx, dy) > INNER_RADIUS + 28) return;

    const sSize = this.ctx.state.sauceCanvas.width;
    const scale = sSize / (PIZZA_RADIUS * 2);
    const sx = sSize * 0.5 + dx * scale;
    const sy = sSize * 0.5 + dy * scale;
    const sr = brushRadiusWorld * scale;

    const sCtx = this.ctx.state.sauceCtx;
    const type = this.ctx.state.sauceType;
    sCtx.fillStyle = getSauceColor(type);
    sCtx.beginPath();
    sCtx.arc(sx, sy, sr, 0, Math.PI * 2);
    sCtx.fill();

    // Soft glossy highlight swirl
    sCtx.fillStyle = getSauceHighlight(type);
    sCtx.globalAlpha = 0.28;
    sCtx.beginPath();
    sCtx.arc(sx - sr * 0.18, sy - sr * 0.18, sr * 0.45, 0, Math.PI * 2);
    sCtx.fill();
    sCtx.globalAlpha = 1;

    // Update grid coverage
    const nx = dx / INNER_RADIUS;
    const ny = dy / INNER_RADIUS;
    const reach = brushRadiusWorld / INNER_RADIUS;

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const cx = ((gx + 0.5) / GRID_SIZE) * 2 - 1;
        const cy = ((gy + 0.5) / GRID_SIZE) * 2 - 1;
        if (cx * cx + cy * cy <= 0.85 * 0.85) {
          if (Math.hypot(cx - nx, cy - ny) <= reach + 0.12) {
            this.coveredCells.add(gy * GRID_SIZE + gx);
          }
        }
      }
    }

    const ratio = this.coveredCells.size / this.totalValidCells;
    if (ratio >= 0.45) {
      this.unlocked = true;
    }

    if (ratio >= 0.6 && !this.autoFilled) {
      this.autoFilled = true;
      this.unlocked = true;
      this.ctx.state.fillAllSauce(type);
      this.ctx.hint.setConfig(null);
      audio.playFanfare();
      this.ctx.particles.burst(PIZZA_X, PIZZA_Y, 18, ['#FFD166', getSauceColor(type), '#FFFFFF'], {
        shape: 'star',
        minSpeed: 90,
        maxSpeed: 260,
        minSize: 8,
        maxSize: 15
      });
    }
  }
}

function drawSauceBowl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  type: SauceType,
  selected: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  if (selected) {
    ctx.fillStyle = 'rgba(102, 187, 106, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
  ctx.beginPath();
  ctx.arc(0, 8, r, 0, Math.PI * 2);
  ctx.fill();

  // Ceramic bowl rim
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = selected ? '#66BB6A' : '#D7B99D';
  ctx.lineWidth = selected ? 7 : 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sauce pool
  ctx.fillStyle = getSauceColor(type);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
  ctx.fill();

  // Glossy shine
  ctx.fillStyle = getSauceHighlight(type);
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(-r * 0.24, -r * 0.24, r * 0.22, r * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLadle(ctx: CanvasRenderingContext2D, x: number, y: number, type: SauceType): void {
  ctx.save();
  ctx.translate(x, y);

  // Handle going up-right
  ctx.strokeStyle = '#6D4C41';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.lineTo(95, -92);
  ctx.stroke();

  ctx.strokeStyle = '#BCAAA4';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.lineTo(95, -92);
  ctx.stroke();

  // Ladle cup
  ctx.fillStyle = '#CFD8DC';
  ctx.strokeStyle = '#607D8B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = getSauceColor(type);
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
