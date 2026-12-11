import { audio } from '../../engine/audio';
import { drawWoodenBoard, hitTestCircle } from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { drawSlicedIngredient, drawWholeIngredient } from './pizzaRenderer';
import { TOPPING_LIST, ToppingType } from './pizzaState';
import { PizzaStep, StepContext } from './PizzaStep';

const BOARD_X = 635;
const BOARD_Y = 405;
const BOWL_X = 1070;
const BOWL_Y = 395;

interface TrayItem {
  type: ToppingType;
  x: number;
  y: number;
  r: number;
}

interface FlyingSlice {
  type: ToppingType;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  t: number;
  rot: number;
}

interface BowlSlice {
  type: ToppingType;
  ox: number;
  oy: number;
  rot: number;
}

const TRAY_ITEMS: TrayItem[] = TOPPING_LIST.map((type, idx) => ({
  type,
  x: 175,
  y: 175 + idx * 108,
  r: 48
}));

export class ChopStep implements PizzaStep {
  private ctx!: StepContext;
  private currentType: ToppingType = 'pepperoni';
  private chopsOnCurrent = 0;
  private totalChopped = 0;

  private knifeAnim = 0;
  private itemSquash = 0;
  private swipeStartY: number | null = null;
  private swipedThisPress = false;
  private autoSwitchTimer = 0;
  private pendingAutoSwitch = false;

  private flyingSlices: FlyingSlice[] = [];
  private bowlSlices: BowlSlice[] = [];

  public enter(ctx: StepContext): void {
    this.ctx = ctx;
    this.currentType = 'pepperoni';
    this.chopsOnCurrent = 0;
    this.totalChopped = Object.values(ctx.state.choppedCounts).reduce((a, b) => a + b, 0);
    this.knifeAnim = 0;
    this.itemSquash = 0;
    this.swipeStartY = null;
    this.swipedThisPress = false;
    this.autoSwitchTimer = 0;
    this.pendingAutoSwitch = false;
    this.flyingSlices = [];
    this.bowlSlices = [];

    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({
      mode: 'swipe',
      x1: BOARD_X,
      y1: BOARD_Y - 120,
      x2: BOARD_X,
      y2: BOARD_Y + 95
    });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.totalChopped >= 4;
  }

  public update(dt: number): void {
    if (this.knifeAnim > 0) {
      this.knifeAnim = Math.max(0, this.knifeAnim - dt * 4.5);
    }
    if (this.itemSquash > 0) {
      this.itemSquash = Math.max(0, this.itemSquash - dt * 5);
    }

    for (let i = this.flyingSlices.length - 1; i >= 0; i--) {
      const f = this.flyingSlices[i];
      f.t += dt * 2.5;
      if (f.t >= 1) {
        this.bowlSlices.push({
          type: f.type,
          ox: (Math.random() - 0.5) * 65,
          oy: (Math.random() - 0.5) * 55,
          rot: f.rot
        });
        if (this.bowlSlices.length > 24) {
          this.bowlSlices.shift();
        }
        this.flyingSlices.splice(i, 1);
      }
    }

    if (this.pendingAutoSwitch) {
      this.autoSwitchTimer += dt;
      if (this.autoSwitchTimer >= 0.42) {
        this.pendingAutoSwitch = false;
        this.autoSwitchTimer = 0;
        const nextIdx = (TOPPING_LIST.indexOf(this.currentType) + 1) % TOPPING_LIST.length;
        this.currentType = TOPPING_LIST[nextIdx];
        this.chopsOnCurrent = 0;
        audio.playPop(1.15);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // Left ingredient selector tray
    ctx.save();
    ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.strokeStyle = '#E6C29F';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(102, 108, 146, 560, 36);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (const item of TRAY_ITEMS) {
      const isSelected = item.type === this.currentType;
      ctx.save();
      ctx.translate(item.x, item.y);

      ctx.fillStyle = isSelected ? '#FFE082' : '#FFF8EC';
      ctx.strokeStyle = isSelected ? '#FF7B54' : '#E5C9A8';
      ctx.lineWidth = isSelected ? 5 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, item.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawWholeIngredient(ctx, item.type, 0, 0, 0.58);

      const count = this.ctx.state.choppedCounts[item.type];
      if (count > 0) {
        ctx.fillStyle = '#66BB6A';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(32, -32, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Center cutting board
    drawWoodenBoard(ctx, BOARD_X, BOARD_Y, 540, 400, 42);

    // Whole ingredient on board
    const sx = 1 + this.itemSquash * 0.14;
    const sy = 1 - this.itemSquash * 0.14;
    ctx.save();
    ctx.translate(BOARD_X, BOARD_Y + 12);
    ctx.scale(sx, sy);
    drawWholeIngredient(ctx, this.currentType, 0, 0, 1.85);
    ctx.restore();

    // Right collecting bowl
    drawCollectionBowl(ctx, BOWL_X, BOWL_Y, this.bowlSlices);

    // Flying slices arc to bowl
    for (const f of this.flyingSlices) {
      const t = f.t;
      const x = f.startX + (f.endX - f.startX) * t;
      const arc = Math.sin(t * Math.PI) * 140;
      const y = f.startY + (f.endY - f.startY) * t - arc;
      drawSlicedIngredient(ctx, f.type, x, y, 1.35, f.rot + t * 3);
    }

    // Cartoon kitchen knife
    drawKnife(ctx, BOARD_X + 20, BOARD_Y - 70, this.knifeAnim);
  }

  public onPointerDown(p: PointerState): void {
    // Check left tray tap
    for (const item of TRAY_ITEMS) {
      if (hitTestCircle(item, p.x, p.y, 10)) {
        this.currentType = item.type;
        this.chopsOnCurrent = 0;
        this.pendingAutoSwitch = false;
        audio.playPop(1.1);
        return;
      }
    }

    // Check board tap/swipe start
    if (
      p.x >= BOARD_X - 280 &&
      p.x <= BOARD_X + 280 &&
      p.y >= BOARD_Y - 220 &&
      p.y <= BOARD_Y + 220
    ) {
      this.swipeStartY = p.y;
      this.swipedThisPress = false;
    }
  }

  public onPointerMove(p: PointerState): void {
    if (this.swipeStartY === null || this.swipedThisPress) return;
    if (Math.abs(p.y - this.swipeStartY) >= 42) {
      this.swipedThisPress = true;
      this.triggerChop(p.x, p.y);
    }
  }

  public onPointerUp(p: PointerState): void {
    if (this.swipeStartY !== null && !this.swipedThisPress) {
      // Single tap also chops! Super friendly for 2.7yo
      this.triggerChop(p.x, p.y);
    }
    this.swipeStartY = null;
    this.swipedThisPress = false;
  }

  private triggerChop(_px: number, _py: number): void {
    this.knifeAnim = 1;
    this.itemSquash = 1;
    audio.playChop();

    this.ctx.state.choppedCounts[this.currentType]++;
    this.chopsOnCurrent++;
    this.totalChopped++;

    this.flyingSlices.push({
      type: this.currentType,
      startX: BOARD_X + 40,
      startY: BOARD_Y,
      endX: BOWL_X,
      endY: BOWL_Y,
      t: 0,
      rot: Math.random() * Math.PI * 2
    });

    const colorMap: Record<ToppingType, string[]> = {
      pepperoni: ['#D83B2E', '#F7C9B6'],
      tomato: ['#EF473A', '#FF7A6B', '#FFE28A'],
      cheese: ['#FFD15C', '#FFE28A'],
      mushroom: ['#EFE1D1', '#D7B99D'],
      olive: ['#2D3142', '#7D8296']
    };
    this.ctx.particles.burst(BOARD_X, BOARD_Y, 8, colorMap[this.currentType], {
      shape: 'crumb',
      minSpeed: 80,
      maxSpeed: 210,
      minSize: 5,
      maxSize: 10,
      life: 0.48
    });

    if (this.chopsOnCurrent >= 4 && !this.pendingAutoSwitch) {
      this.pendingAutoSwitch = true;
      this.autoSwitchTimer = 0;
    }
  }
}

function drawCollectionBowl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  slices: BowlSlice[]
): void {
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 12, 108, 0, Math.PI * 2);
  ctx.fill();

  // Outer rim
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#64B5F6';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 106, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner well
  ctx.fillStyle = '#EAF6FF';
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.fill();

  // Collected slices
  for (const s of slices) {
    drawSlicedIngredient(ctx, s.type, s.ox, s.oy, 1.15, s.rot);
  }

  ctx.restore();
}

function drawKnife(ctx: CanvasRenderingContext2D, x: number, y: number, anim: number): void {
  // anim: 0 = resting high, 1 -> 0 = rapid chop down and back up
  const chopCurve = anim > 0 ? Math.sin(anim * Math.PI) : 0;
  const ky = y - 65 + chopCurve * 120;
  const angle = -0.35 + chopCurve * 0.45;

  ctx.save();
  ctx.translate(x + 95, ky);
  ctx.rotate(angle);

  // Steel blade
  ctx.fillStyle = '#ECEFF1';
  ctx.strokeStyle = '#607D8B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-130, -10);
  ctx.lineTo(0, -16);
  ctx.lineTo(0, 22);
  ctx.quadraticCurveTo(-80, 26, -130, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Blade shine
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-105, -4);
  ctx.lineTo(-14, -7);
  ctx.stroke();

  // Wooden handle
  ctx.fillStyle = '#8D5B4C';
  ctx.strokeStyle = '#4E342E';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(0, -14, 78, 28, 12);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}
