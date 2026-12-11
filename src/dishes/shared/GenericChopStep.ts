import { audio } from '../../engine/audio';
import { drawWoodenBoard, hitTestCircle } from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { DishStep, FlowContext } from './StepTypes';

const BOARD_X = 635;
const BOARD_Y = 405;
const BOWL_X = 1070;
const BOWL_Y = 395;

export interface ChopItemSpec {
  id: string;
  particleColors: string[];
  drawWhole: (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) => void;
  drawSlice: (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, rot: number) => void;
}

export interface GenericChopConfig {
  items: ChopItemSpec[];
  minTotalSlices?: number;
  chopsPerItem?: number;
  onSliceCut?: (id: string) => void;
}

interface TraySlot {
  spec: ChopItemSpec;
  x: number;
  y: number;
  r: number;
}

interface FlyingSlice {
  spec: ChopItemSpec;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  t: number;
  rot: number;
}

interface BowlSlice {
  spec: ChopItemSpec;
  ox: number;
  oy: number;
  rot: number;
}

export class GenericChopStep implements DishStep {
  private readonly config: GenericChopConfig;
  private readonly minTotalSlices: number;
  private readonly chopsPerItem: number;
  private readonly traySlots: TraySlot[];

  private ctx!: FlowContext;
  private currentIdx = 0;
  private chopsOnCurrent = 0;
  private totalChopped = 0;
  private choppedMap = new Map<string, number>();

  private knifeAnim = 0;
  private glintAnim = 0;
  private itemSquash = 0;
  private remainingScale = 1;
  private swipeStartY: number | null = null;
  private swipedThisPress = false;
  private autoSwitchTimer = 0;
  private pendingAutoSwitch = false;

  private flyingSlices: FlyingSlice[] = [];
  private bowlSlices: BowlSlice[] = [];

  constructor(config: GenericChopConfig) {
    this.config = config;
    this.minTotalSlices = config.minTotalSlices ?? 4;
    this.chopsPerItem = config.chopsPerItem ?? 4;

    const count = config.items.length;
    const spacing = Math.min(110, 500 / Math.max(1, count));
    const startY = 390 - ((count - 1) * spacing) * 0.5;
    this.traySlots = config.items.map((spec, idx) => ({
      spec,
      x: 175,
      y: startY + idx * spacing,
      r: 46
    }));
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.currentIdx = 0;
    this.chopsOnCurrent = 0;
    this.totalChopped = 0;
    this.choppedMap.clear();
    this.knifeAnim = 0;
    this.glintAnim = 0;
    this.itemSquash = 0;
    this.remainingScale = 1;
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
    return this.totalChopped >= this.minTotalSlices;
  }

  public update(dt: number): void {
    if (this.knifeAnim > 0) {
      this.knifeAnim = Math.max(0, this.knifeAnim - dt * 4.4);
    }
    if (this.glintAnim > 0) {
      this.glintAnim = Math.max(0, this.glintAnim - dt * 3.8);
    }
    if (this.itemSquash > 0) {
      this.itemSquash = Math.max(0, this.itemSquash - dt * 5);
    }

    const targetRemain = Math.max(0.42, 1 - (this.chopsOnCurrent / this.chopsPerItem) * 0.55);
    this.remainingScale += (targetRemain - this.remainingScale) * Math.min(1, dt * 12);

    for (let i = this.flyingSlices.length - 1; i >= 0; i--) {
      const f = this.flyingSlices[i];
      f.t += dt * 2.5;
      if (f.t >= 1) {
        this.bowlSlices.push({
          spec: f.spec,
          ox: (Math.random() - 0.5) * 65,
          oy: (Math.random() - 0.5) * 55,
          rot: f.rot
        });
        if (this.bowlSlices.length > 26) {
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
        this.currentIdx = (this.currentIdx + 1) % this.config.items.length;
        this.chopsOnCurrent = 0;
        this.remainingScale = 1;
        audio.playPop(1.15);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const currentSpec = this.config.items[this.currentIdx];

    // Left tray
    ctx.save();
    ctx.fillStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.strokeStyle = '#E6C29F';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(102, 108, 146, 560, 36);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < this.traySlots.length; i++) {
      const slot = this.traySlots[i];
      const isSelected = i === this.currentIdx;
      ctx.save();
      ctx.translate(slot.x, slot.y);

      ctx.fillStyle = isSelected ? '#FFE082' : '#FFF8EC';
      ctx.strokeStyle = isSelected ? '#FF7B54' : '#E5C9A8';
      ctx.lineWidth = isSelected ? 5 : 3;
      ctx.beginPath();
      ctx.arc(0, 0, slot.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      slot.spec.drawWhole(ctx, 0, 0, 0.56);

      if ((this.choppedMap.get(slot.spec.id) ?? 0) > 0) {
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

    // Whole ingredient shrinking horizontally with each cut + squash animation
    const sx = (1 + this.itemSquash * 0.16) * this.remainingScale;
    const sy = (1 - this.itemSquash * 0.14) * (0.75 + 0.25 * this.remainingScale);
    ctx.save();
    ctx.translate(BOARD_X - (1 - this.remainingScale) * 28, BOARD_Y + 14);
    ctx.scale(sx, sy);
    currentSpec.drawWhole(ctx, 0, 0, 1.85);
    ctx.restore();

    // Right collecting bowl
    drawCollectionBowl(ctx, BOWL_X, BOWL_Y, this.bowlSlices);

    // Flying slices arc to bowl
    for (const f of this.flyingSlices) {
      const t = f.t;
      const x = f.startX + (f.endX - f.startX) * t;
      const arc = Math.sin(t * Math.PI) * 145;
      const y = f.startY + (f.endY - f.startY) * t - arc;
      f.spec.drawSlice(ctx, x, y, 1.35, f.rot + t * 3);
    }

    // Cartoon kitchen knife with wind-up and metallic glint
    drawKnifeWithGlint(ctx, BOARD_X + 20, BOARD_Y - 70, this.knifeAnim, this.glintAnim);
  }

  public onPointerDown(p: PointerState): void {
    for (let i = 0; i < this.traySlots.length; i++) {
      const slot = this.traySlots[i];
      if (hitTestCircle(slot, p.x, p.y, 10)) {
        this.currentIdx = i;
        this.chopsOnCurrent = 0;
        this.remainingScale = 1;
        this.pendingAutoSwitch = false;
        audio.playPop(1.1);
        return;
      }
    }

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
    if (Math.abs(p.y - this.swipeStartY) >= 40) {
      this.swipedThisPress = true;
      this.triggerChop();
    }
  }

  public onPointerUp(_p: PointerState): void {
    if (this.swipeStartY !== null && !this.swipedThisPress) {
      this.triggerChop();
    }
    this.swipeStartY = null;
    this.swipedThisPress = false;
  }

  private triggerChop(): void {
    const spec = this.config.items[this.currentIdx];
    this.knifeAnim = 1;
    this.glintAnim = 1;
    this.itemSquash = 1;
    audio.playChop();

    this.choppedMap.set(spec.id, (this.choppedMap.get(spec.id) ?? 0) + 1);
    this.chopsOnCurrent++;
    this.totalChopped++;
    this.config.onSliceCut?.(spec.id);

    this.flyingSlices.push({
      spec,
      startX: BOARD_X + 40,
      startY: BOARD_Y,
      endX: BOWL_X,
      endY: BOWL_Y,
      t: 0,
      rot: Math.random() * Math.PI * 2
    });

    this.ctx.particles.burst(BOARD_X, BOARD_Y, 10, spec.particleColors, {
      shape: 'crumb',
      minSpeed: 80,
      maxSpeed: 230,
      minSize: 5,
      maxSize: 11,
      life: 0.48
    });

    if (this.chopsOnCurrent >= this.chopsPerItem && !this.pendingAutoSwitch) {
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

  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 12, 108, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#64B5F6';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 106, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EAF6FF';
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.fill();

  for (const s of slices) {
    s.spec.drawSlice(ctx, s.ox, s.oy, 1.15, s.rot);
  }

  ctx.restore();
}

function drawKnifeWithGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  anim: number,
  glint: number
): void {
  const chopCurve = anim > 0 ? Math.sin(anim * Math.PI) : 0;
  const ky = y - 65 + chopCurve * 124;
  const angle = -0.35 + chopCurve * 0.48;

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

  // Metallic glint flash on impact
  if (glint > 0.1) {
    ctx.save();
    ctx.globalAlpha = glint;
    ctx.translate(-95, 10);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(18, 0);
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.restore();
  }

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
