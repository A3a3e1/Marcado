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
import { SpriteKey, getSprite } from '../../engine/sprites';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  GeometricShape,
  drawModeCardBase,
  drawPastelBackdrop,
  drawRoundDots,
  drawShape,
  drawSpriteContained,
  shuffleCopy
} from '../shared/gameUi';

type SortingMode = 'colors' | 'shapes' | 'sizes' | 'categories';
type ScenePhase = 'mode_pick' | 'entering' | 'playing' | 'departing' | 'celebrate';

interface CarSpec {
  id: string;
  x: number;
  w: number;
  color: string;
  stroke: string;
  shape?: GeometricShape;
  sizeScale?: number;
  catSprite?: SpriteKey;
  bounce: number;
  shake: number;
  loaded: SortItem[];
}

interface SortItem {
  id: number;
  targetCarId: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  r: number;
  sorted: boolean;
  spriteKey?: SpriteKey;
  spriteScale?: number;
  shape?: GeometricShape;
  shapeColor?: string;
  bounce: number;
}

const MODE_CARDS: { id: SortingMode; x: number; y: number; w: number; h: number; bg: string; border: string; stars: number }[] = [
  { id: 'colors', x: 410, y: 235, w: 385, h: 210, bg: '#FFF4F3', border: '#EF5350', stars: 1 },
  { id: 'shapes', x: 870, y: 235, w: 385, h: 210, bg: '#EFF7FF', border: '#42A5F5', stars: 2 },
  { id: 'sizes', x: 410, y: 470, w: 385, h: 210, bg: '#FFF9EB', border: '#FFB300', stars: 2 },
  { id: 'categories', x: 870, y: 470, w: 385, h: 210, bg: '#F1FAEE', border: '#66BB6A', stars: 3 }
];

const TOTAL_ROUNDS = 5;

export function drawSortingIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  // Rails
  ctx.strokeStyle = '#78909C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-58, 34);
  ctx.lineTo(58, 34);
  ctx.stroke();

  // Rear yellow wagon with red star
  ctx.fillStyle = '#FFD54F';
  ctx.strokeStyle = '#D99316';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-52, -4, 46, 28, 7);
  ctx.fill();
  ctx.stroke();
  drawShape(ctx, 'star', -29, -12, 13, '#EF5350', '#FFFFFF');

  // Front blue locomotive
  ctx.fillStyle = '#42A5F5';
  ctx.strokeStyle = '#1976D2';
  ctx.beginPath();
  ctx.roundRect(4, -12, 48, 36, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EF5350';
  ctx.beginPath();
  ctx.roundRect(30, -24, 14, 14, 4);
  ctx.fill();

  // Wheels
  ctx.fillStyle = '#37474F';
  for (const wx of [-40, -18, 16, 40]) {
    ctx.beginPath();
    ctx.arc(wx, 28, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export class SortingTrainScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: SortingMode = 'colors';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private roundIndex = 0;
  private modePress: Record<SortingMode, number> = { colors: 0, shapes: 0, sizes: 0, categories: 0 };

  private cars: CarSpec[] = [];
  private items: SortItem[] = [];
  private trainOffsetX = 0;
  private locoX = 1080;
  private steamTimer = 0;

  private draggingId: number | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private selectedId: number | null = null;
  private dragStartPos: { x: number; y: number } | null = null;
  private dragMoved = false;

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
    this.homeButton = new HomeHoldButton(() => {
      this.homeButton.reset();
      if (this.phase === 'mode_pick') this.onBack();
      else this.enterModePick();
    });
  }

  public enter(): void {
    this.time = 0;
    this.enterModePick();
  }

  private enterModePick(): void {
    this.phase = 'mode_pick';
    this.homeButton.reset();
    this.particles.clear();
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: MODE_CARDS[0].x, y1: MODE_CARDS[0].y });
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private startMode(selected: SortingMode): void {
    this.mode = selected;
    this.roundIndex = 0;
    this.particles.clear();
    this.setupRound();
  }

  private setupRound(): void {
    this.phase = 'entering';
    this.trainOffsetX = -1260;
    this.draggingId = null;
    this.selectedId = null;
    this.steamTimer = 0;

    if (this.mode === 'colors') {
      const carDefs = [
        { id: 'red', color: '#EF5350', stroke: '#C62828', sprites: ['ing-strawberry', 'ing-tomato', 'car-firetruck', 'puzzle-rocket'] as SpriteKey[] },
        { id: 'blue', color: '#42A5F5', stroke: '#1565C0', sprites: ['ing-blueberry', 'car-police', 'puzzle-whale'] as SpriteKey[] },
        { id: 'yellow', color: '#FFD54F', stroke: '#E09F1F', sprites: ['ing-banana', 'hide-duck', 'car-dumptruck', 'puzzle-submarine'] as SpriteKey[] },
        { id: 'green', color: '#66BB6A', stroke: '#2E7D32', sprites: ['hide-frog', 'ing-cabbage', 'car-tractor', 'puzzle-dino'] as SpriteKey[] }
      ];
      const count = this.roundIndex < 2 ? 3 : 4;
      const chosen = shuffleCopy(carDefs).slice(0, count);
      const carPositions = count === 3 ? [235, 515, 795] : [185, 415, 645, 875];
      const carW = count === 3 ? 235 : 196;
      this.locoX = count === 3 ? 1065 : 1105;

      this.cars = chosen.map((c, idx) => ({
        id: c.id,
        x: carPositions[idx],
        w: carW,
        color: c.color,
        stroke: c.stroke,
        bounce: 0,
        shake: 0,
        loaded: []
      }));

      const rawItems: Omit<SortItem, 'x' | 'y' | 'homeX' | 'homeY'>[] = [];
      let nextId = 1;
      for (const c of chosen) {
        const sp = c.sprites[Math.floor(Math.random() * c.sprites.length)];
        rawItems.push({ id: nextId++, targetCarId: c.id, r: 52, sorted: false, spriteKey: sp, spriteScale: 1, bounce: 0 });
      }
      if (count === 3) {
        const extra = chosen[this.roundIndex % chosen.length];
        const sp = extra.sprites[Math.floor(Math.random() * extra.sprites.length)];
        rawItems.push({ id: nextId++, targetCarId: extra.id, r: 52, sorted: false, spriteKey: sp, spriteScale: 1, bounce: 0 });
      }
      this.placeTrayItems(shuffleCopy(rawItems));
    } else if (this.mode === 'shapes') {
      const shapePool: GeometricShape[] = ['circle', 'square', 'triangle', 'star'];
      const count = this.roundIndex < 2 ? 3 : 4;
      const chosenShapes = shuffleCopy(shapePool).slice(0, count);
      const carPositions = count === 3 ? [235, 515, 795] : [185, 415, 645, 875];
      const carW = count === 3 ? 235 : 196;
      this.locoX = count === 3 ? 1065 : 1105;

      const neutralBg = ['#90A4AE', '#78909C', '#8D6E63', '#7E57C2'];
      this.cars = chosenShapes.map((sh, idx) => ({
        id: sh,
        x: carPositions[idx],
        w: carW,
        color: neutralBg[idx % neutralBg.length],
        stroke: '#37474F',
        shape: sh,
        bounce: 0,
        shake: 0,
        loaded: []
      }));

      const brightColors = shuffleCopy(['#FF595E', '#FFCA3A', '#66BB6A', '#4FC3F7', '#AB47BC']);
      const rawItems: Omit<SortItem, 'x' | 'y' | 'homeX' | 'homeY'>[] = [];
      let nextId = 1;
      chosenShapes.forEach((sh, idx) => {
        rawItems.push({
          id: nextId++,
          targetCarId: sh,
          r: 52,
          sorted: false,
          shape: sh,
          shapeColor: brightColors[idx % brightColors.length],
          bounce: 0
        });
      });
      const extraSh = chosenShapes[0];
      rawItems.push({
        id: nextId++,
        targetCarId: extraSh,
        r: 52,
        sorted: false,
        shape: extraSh,
        shapeColor: brightColors[4],
        bounce: 0
      });
      this.placeTrayItems(shuffleCopy(rawItems));
    } else if (this.mode === 'sizes') {
      const sizeDefs = [
        { id: 'small', color: '#81D4FA', stroke: '#0288D1', sizeScale: 0.45 },
        { id: 'medium', color: '#FFD54F', stroke: '#E09F1F', sizeScale: 0.72 },
        { id: 'big', color: '#FF8A65', stroke: '#D84315', sizeScale: 1.0 }
      ];
      const carPositions = [235, 515, 795];
      this.locoX = 1065;
      this.cars = sizeDefs.map((d, idx) => ({
        id: d.id,
        x: carPositions[idx],
        w: 235,
        color: d.color,
        stroke: d.stroke,
        sizeScale: d.sizeScale,
        bounce: 0,
        shake: 0,
        loaded: []
      }));

      const spriteCycle: SpriteKey[] = ['teddy-chef', 'hide-bunny', 'car-firetruck', 'puzzle-dino', 'dish-cake'];
      const sp = spriteCycle[this.roundIndex % spriteCycle.length];
      const rawItems: Omit<SortItem, 'x' | 'y' | 'homeX' | 'homeY'>[] = [
        { id: 1, targetCarId: 'small', r: 52, sorted: false, spriteKey: sp, spriteScale: 0.56, bounce: 0 },
        { id: 2, targetCarId: 'medium', r: 52, sorted: false, spriteKey: sp, spriteScale: 0.88, bounce: 0 },
        { id: 3, targetCarId: 'big', r: 52, sorted: false, spriteKey: sp, spriteScale: 1.24, bounce: 0 },
        {
          id: 4,
          targetCarId: this.roundIndex % 2 === 0 ? 'small' : 'big',
          r: 52,
          sorted: false,
          spriteKey: spriteCycle[(this.roundIndex + 1) % spriteCycle.length],
          spriteScale: this.roundIndex % 2 === 0 ? 0.56 : 1.24,
          bounce: 0
        }
      ];
      this.placeTrayItems(shuffleCopy(rawItems));
    } else {
      const catDefs = [
        {
          id: 'animals',
          color: '#A5D6A7',
          stroke: '#388E3C',
          icon: 'hide-bunny' as SpriteKey,
          pool: ['hide-cat', 'hide-duck', 'hide-frog', 'hide-puppy', 'hide-fox', 'hide-owl'] as SpriteKey[]
        },
        {
          id: 'vehicles',
          color: '#90CAF9',
          stroke: '#1976D2',
          icon: 'car-firetruck' as SpriteKey,
          pool: ['car-tractor', 'car-police', 'car-dumptruck', 'puzzle-train', 'puzzle-airplane', 'puzzle-rocket'] as SpriteKey[]
        },
        {
          id: 'food',
          color: '#FFCC80',
          stroke: '#EF6C00',
          icon: 'dish-pizza' as SpriteKey,
          pool: ['dish-burger', 'dish-cake', 'ing-strawberry', 'ing-banana', 'ing-carrot', 'ing-cheese'] as SpriteKey[]
        }
      ];
      const carPositions = [235, 515, 795];
      this.locoX = 1065;
      this.cars = catDefs.map((c, idx) => ({
        id: c.id,
        x: carPositions[idx],
        w: 235,
        color: c.color,
        stroke: c.stroke,
        catSprite: c.icon,
        bounce: 0,
        shake: 0,
        loaded: []
      }));

      const rawItems: Omit<SortItem, 'x' | 'y' | 'homeX' | 'homeY'>[] = [];
      let nextId = 1;
      for (const c of catDefs) {
        const pick = shuffleCopy(c.pool).slice(0, this.roundIndex >= 2 ? 2 : 1);
        for (const sp of pick) {
          rawItems.push({ id: nextId++, targetCarId: c.id, r: 52, sorted: false, spriteKey: sp, spriteScale: 1, bounce: 0 });
        }
      }
      if (rawItems.length < 4) {
        rawItems.push({ id: nextId++, targetCarId: 'animals', r: 52, sorted: false, spriteKey: 'hide-bunny', spriteScale: 1, bounce: 0 });
      }
      this.placeTrayItems(shuffleCopy(rawItems));
    }

    audio.playHonk();
  }

  private placeTrayItems(raw: Omit<SortItem, 'x' | 'y' | 'homeX' | 'homeY'>[]): void {
    const n = raw.length;
    const spacing = Math.min(180, 920 / Math.max(1, n));
    const startX = VIRTUAL_WIDTH * 0.5 - ((n - 1) * spacing) * 0.5;
    this.items = raw.map((item, idx) => ({
      ...item,
      x: startX + idx * spacing,
      y: 535,
      homeX: startX + idx * spacing,
      homeY: 535
    }));
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as SortingMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }

    for (const c of this.cars) {
      if (c.bounce > 0) c.bounce = Math.max(0, c.bounce - dt * 3.2);
      if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 3.5);
    }
    for (const it of this.items) {
      if (it.bounce > 0) it.bounce = Math.max(0, it.bounce - dt * 3.2);
    }

    if (this.phase === 'entering') {
      this.trainOffsetX = Math.min(0, this.trainOffsetX + dt * 1350);
      if (this.trainOffsetX >= 0) {
        this.trainOffsetX = 0;
        this.phase = 'playing';
        if (this.roundIndex === 0 && this.items.length > 0) {
          const first = this.items[0];
          const target = this.cars.find((c) => c.id === first.targetCarId);
          if (target) {
            this.hint.setEnabled(true);
            this.hint.setConfig({ mode: 'drag', x1: first.homeX, y1: first.homeY, x2: target.x, y2: 265 });
          }
        }
      }
    } else if (this.phase === 'departing') {
      this.trainOffsetX += dt * 920;
      this.steamTimer -= dt;
      if (this.steamTimer <= 0) {
        this.steamTimer = 0.09;
        this.particles.spawnSteam(this.locoX + this.trainOffsetX + 32, 165, 12);
      }
      if (this.trainOffsetX > 1350) {
        this.roundIndex++;
        if (this.roundIndex < TOTAL_ROUNDS) {
          this.setupRound();
        } else {
          this.phase = 'celebrate';
          this.hint.setConfig(null);
          audio.playFanfare();
          this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 68);
        }
      }
    }
  }

  private tryLoadIntoCar(item: SortItem, car: CarSpec): boolean {
    if (item.targetCarId === car.id) {
      item.sorted = true;
      car.loaded.push(item);
      car.bounce = 1;
      this.selectedId = null;
      this.hint.setConfig(null);
      audio.playDing();
      this.particles.burst(car.x, 250, 16, ['#FFD54F', '#66BB6A', '#FFFFFF'], { shape: 'star', minSize: 7, maxSize: 13 });

      if (this.items.every((it) => it.sorted)) {
        this.phase = 'departing';
        audio.playHonk();
      }
      return true;
    }

    car.shake = 1;
    item.x = item.homeX;
    item.y = item.homeY;
    audio.playBubble();
    return false;
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'mode_pick') {
      for (const c of MODE_CARDS) {
        if (Math.abs(p.x - c.x) <= c.w * 0.5 && Math.abs(p.y - c.y) <= c.h * 0.5) {
          this.modePress[c.id] = 1;
          audio.playPop(1.2);
          this.startMode(c.id);
          return;
        }
      }
      return;
    }

    if (this.phase === 'celebrate') {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y)) {
        audio.playPop(1.2);
        this.startMode(this.mode);
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y)) {
        audio.playPop(1.0);
        this.enterModePick();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    // Check unsorted items first
    for (const item of this.items) {
      if (item.sorted) continue;
      if (Math.hypot(p.x - item.x, p.y - item.y) <= item.r + 16) {
        this.draggingId = item.id;
        this.dragOffsetX = item.x - p.x;
        this.dragOffsetY = item.y - p.y;
        this.dragStartPos = { x: p.x, y: p.y };
        this.dragMoved = false;
        this.selectedId = item.id;
        item.bounce = 0.7;
        audio.playPop(1.1);
        return;
      }
    }

    // If an item is tap-selected, tapping a car tries to load it
    if (this.selectedId !== null) {
      const sel = this.items.find((it) => it.id === this.selectedId && !it.sorted);
      if (sel) {
        for (const car of this.cars) {
          if (Math.abs(p.x - (car.x + this.trainOffsetX)) <= car.w * 0.52 && Math.abs(p.y - 265) <= 100) {
            this.tryLoadIntoCar(sel, car);
            return;
          }
        }
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.phase !== 'playing' || this.draggingId === null || !p.isDown) return;

    const item = this.items.find((it) => it.id === this.draggingId);
    if (!item || item.sorted) return;

    item.x = p.x + this.dragOffsetX;
    item.y = p.y + this.dragOffsetY;
    if (this.dragStartPos && Math.hypot(p.x - this.dragStartPos.x, p.y - this.dragStartPos.y) > 20) {
      this.dragMoved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (this.phase !== 'playing' || this.draggingId === null) {
      this.draggingId = null;
      return;
    }

    const item = this.items.find((it) => it.id === this.draggingId);
    this.draggingId = null;
    if (!item || item.sorted) return;

    if (this.dragMoved) {
      let bestCar: CarSpec | null = null;
      let bestDist = 140;
      for (const car of this.cars) {
        const d = Math.hypot(item.x - (car.x + this.trainOffsetX), item.y - 265);
        if (d < bestDist) {
          bestDist = d;
          bestCar = car;
        }
      }
      if (bestCar) {
        this.tryLoadIntoCar(item, bestCar);
      } else {
        item.x = item.homeX;
        item.y = item.homeY;
      }
    } else {
      // Short tap keeps item selected at home pad so user can tap target car
      item.x = item.homeX;
      item.y = item.homeY;
    }
  }

  private drawItemVisual(ctx: CanvasRenderingContext2D, item: SortItem, x: number, y: number, extraScale = 1): void {
    const scale = (item.spriteScale ?? 1) * extraScale;
    if (item.spriteKey) {
      if (!drawSpriteContained(ctx, item.spriteKey, x, y, 78 * scale, 78 * scale)) {
        drawShape(ctx, 'circle', x, y, 28 * scale, '#FFB74D', '#FFFFFF');
      }
    } else if (item.shape) {
      drawShape(ctx, item.shape, x, y, 30 * scale, item.shapeColor ?? '#EF5350', '#FFFFFF');
    }
  }

  private renderTrain(ctx: CanvasRenderingContext2D): void {
    const ox = this.trainOffsetX;

    // Railway tracks
    ctx.save();
    ctx.fillStyle = '#A1887F';
    for (let sx = 40; sx < VIRTUAL_WIDTH - 20; sx += 56) {
      ctx.fillRect(sx, 344, 24, 16);
    }
    ctx.fillStyle = '#78909C';
    ctx.fillRect(0, 340, VIRTUAL_WIDTH, 8);
    ctx.restore();

    // Coupling bars between cars
    ctx.strokeStyle = '#455A64';
    ctx.lineWidth = 8;
    for (let i = 0; i < this.cars.length - 1; i++) {
      ctx.beginPath();
      ctx.moveTo(this.cars[i].x + ox + this.cars[i].w * 0.45, 312);
      ctx.lineTo(this.cars[i + 1].x + ox - this.cars[i + 1].w * 0.45, 312);
      ctx.stroke();
    }
    if (this.cars.length > 0) {
      const last = this.cars[this.cars.length - 1];
      ctx.beginPath();
      ctx.moveTo(last.x + ox + last.w * 0.45, 312);
      ctx.lineTo(this.locoX + ox - 55, 312);
      ctx.stroke();
    }

    // Freight cars
    for (const car of this.cars) {
      const cx = car.x + ox;
      const cy = 265 - Math.sin(car.bounce * Math.PI) * 18;
      const shakeAngle = car.shake > 0 ? Math.sin(car.shake * Math.PI * 5) * 0.08 : 0;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(shakeAngle);

      // Illustrated wagon sprite with colored rule banner, or vector fallback
      const wagonSprite = getSprite('train-wagon');
      if (wagonSprite) {
        ctx.drawImage(wagonSprite, -car.w * 0.54, -56, car.w * 1.08, 162);
        ctx.fillStyle = car.color;
        ctx.strokeStyle = car.stroke;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-car.w * 0.41, -24, car.w * 0.82, 66, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.beginPath();
        ctx.roundRect(-car.w * 0.3, -15, car.w * 0.6, 48, 11);
        ctx.fill();
      } else {
        ctx.fillStyle = car.color;
        ctx.strokeStyle = car.stroke;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-car.w * 0.5, -42, car.w, 108, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.roundRect(-car.w * 0.36, -24, car.w * 0.72, 68, 14);
        ctx.fill();
      }

      if (car.shape) {
        drawShape(ctx, car.shape, 0, 9, 20, '#455A64', '#FFFFFF');
      } else if (car.sizeScale !== undefined) {
        drawShape(ctx, 'square', 0, 9, 21 * car.sizeScale, '#455A64', '#FFFFFF');
      } else if (car.catSprite) {
        drawSpriteContained(ctx, car.catSprite, 0, 9, 54, 46);
      }

      // Loaded items riding on top of car rim
      car.loaded.forEach((it, idx) => {
        const lx = car.loaded.length === 1 ? 0 : (idx === 0 ? -36 : 36);
        this.drawItemVisual(ctx, it, lx, -62, 0.72);
      });

      if (!wagonSprite) {
        for (const wx of [-car.w * 0.28, car.w * 0.28]) {
          ctx.fillStyle = '#37474F';
          ctx.beginPath();
          ctx.arc(wx, 72, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#CFD8DC';
          ctx.beginPath();
          ctx.arc(wx, 72, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Friendly steam locomotive at front
    const lx = this.locoX + ox;
    ctx.save();
    ctx.translate(lx, 265);
    const locoSprite = getSprite('train-loco');
    if (locoSprite) {
      ctx.drawImage(locoSprite, -76, -86, 174, 174);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#42A5F5';
    ctx.strokeStyle = '#1565C0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-62, -52, 118, 118, 18);
    ctx.fill();
    ctx.stroke();

    // Cab window
    ctx.fillStyle = '#E3F2FD';
    ctx.beginPath();
    ctx.roundRect(-44, -36, 42, 40, 8);
    ctx.fill();

    // Smokestack
    ctx.fillStyle = '#EF5350';
    ctx.strokeStyle = '#B71C1C';
    ctx.beginPath();
    ctx.roundRect(14, -84, 24, 34, 6);
    ctx.fill();
    ctx.stroke();

    // Cowcatcher & big headlight
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.arc(54, -8, 12, 0, Math.PI * 2);
    ctx.fill();

    for (const wx of [-32, 26]) {
      ctx.fillStyle = '#37474F';
      ctx.beginPath();
      ctx.arc(wx, 72, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD54F';
      ctx.beginPath();
      ctx.arc(wx, 72, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#B3E5FC',
      skyBottom: '#EBF8FF',
      hillColor: '#AED581',
      groundTop: '#9CCC65',
      groundBottom: '#7CB342'
    }, 395);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.3 + i) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x, c.y + bob);
        if (c.id === 'colors') {
          drawShape(ctx, 'circle', -62, -10, 26, '#EF5350');
          drawShape(ctx, 'circle', 0, -10, 26, '#42A5F5');
          drawShape(ctx, 'circle', 62, -10, 26, '#FFD54F');
        } else if (c.id === 'shapes') {
          drawShape(ctx, 'square', -58, -10, 24, '#42A5F5');
          drawShape(ctx, 'triangle', 4, -10, 26, '#FF7043');
          drawShape(ctx, 'star', 64, -10, 26, '#FFD54F');
        } else if (c.id === 'sizes') {
          drawShape(ctx, 'square', -66, 2, 14, '#FFB300');
          drawShape(ctx, 'square', -6, -4, 24, '#FF8A65');
          drawShape(ctx, 'square', 66, -12, 34, '#66BB6A');
        } else {
          drawSpriteContained(ctx, 'hide-bunny', -68, -12, 74, 74);
          drawSpriteContained(ctx, 'car-firetruck', 4, -12, 84, 74);
          drawSpriteContained(ctx, 'dish-pizza', 76, -12, 74, 74);
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    drawRoundDots(ctx, this.phase === 'celebrate' ? TOTAL_ROUNDS : this.roundIndex, TOTAL_ROUNDS);

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawSortingIcon);
      this.homeButton.render(ctx);
      return;
    }

    this.renderTrain(ctx);

    // Unsorted item pads & draggable items
    for (const item of this.items) {
      if (item.sorted) continue;
      const isSelected = this.selectedId === item.id;
      const isDragged = this.draggingId === item.id;

      ctx.save();
      ctx.fillStyle = isSelected ? '#FFF9C4' : 'rgba(255, 255, 255, 0.9)';
      ctx.strokeStyle = isSelected ? '#FFB300' : '#DCE7DC';
      ctx.lineWidth = isSelected ? 5 : 3;
      ctx.beginPath();
      ctx.arc(item.homeX, item.homeY, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (!isDragged) {
        const s = 1 + Math.sin(item.bounce * Math.PI) * 0.16;
        this.drawItemVisual(ctx, item, item.x, item.y, s);
      }
    }

    if (this.draggingId !== null) {
      const dragged = this.items.find((it) => it.id === this.draggingId);
      if (dragged && !dragged.sorted) {
        this.drawItemVisual(ctx, dragged, dragged.x, dragged.y, 1.15);
      }
    }

    this.homeButton.render(ctx);
  }
}
