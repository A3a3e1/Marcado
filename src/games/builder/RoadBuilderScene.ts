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
  drawModeCardBase,
  drawPastelBackdrop,
  drawRoundDots,
  drawShape,
  drawSpriteContained,
  shuffleCopy
} from '../shared/gameUi';

type BuilderMode = 'vehicle' | 'road';
type ScenePhase = 'mode_pick' | 'playing' | 'driving_away' | 'celebrate';

interface PartSlot {
  id: string;
  col: 0 | 1;
  row: 0 | 1;
  x: number;
  y: number;
  w: number;
  h: number;
  placed: boolean;
  bounce: number;
}

interface PartPiece {
  id: string;
  col: 0 | 1;
  row: 0 | 1;
  w: number;
  h: number;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  placed: boolean;
}

const VEHICLE_ROUNDS: SpriteKey[] = [
  'car-firetruck',
  'car-tractor',
  'puzzle-train',
  'puzzle-rocket'
];

const VEHICLE_BOX = { cx: 640, cy: 274, w: 300, h: 244 };

type TileKind = 'straight' | 'curve' | 'empty';

interface RoadTile {
  col: number;
  row: number;
  kind: TileKind;
  rot: number; // 0..3 clockwise 90deg steps
  visualAngle: number;
  connected: boolean;
}

interface RoadLevelDef {
  startRow: number;
  endRow: number;
  vehicle: SpriteKey;
  grid: { kind: TileKind; rot: number }[][]; // [row][col], 3 rows x 4 cols
}

// Each level mathematically verified solvable with non-solved initial state
const ROAD_LEVELS: RoadLevelDef[] = [
  {
    startRow: 1,
    endRow: 1,
    vehicle: 'puzzle-train',
    grid: [
      [{ kind: 'empty', rot: 0 }, { kind: 'curve', rot: 0 }, { kind: 'curve', rot: 2 }, { kind: 'empty', rot: 0 }],
      [{ kind: 'straight', rot: 1 }, { kind: 'curve', rot: 2 }, { kind: 'curve', rot: 1 }, { kind: 'straight', rot: 0 }],
      [{ kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }]
    ]
  },
  {
    startRow: 0,
    endRow: 2,
    vehicle: 'car-firetruck',
    grid: [
      [{ kind: 'straight', rot: 0 }, { kind: 'curve', rot: 1 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }],
      [{ kind: 'empty', rot: 0 }, { kind: 'straight', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }],
      [{ kind: 'empty', rot: 0 }, { kind: 'curve', rot: 3 }, { kind: 'straight', rot: 1 }, { kind: 'straight', rot: 0 }]
    ]
  },
  {
    startRow: 2,
    endRow: 0,
    vehicle: 'car-tractor',
    grid: [
      [{ kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'curve', rot: 0 }, { kind: 'straight', rot: 1 }],
      [{ kind: 'empty', rot: 0 }, { kind: 'curve', rot: 2 }, { kind: 'curve', rot: 1 }, { kind: 'empty', rot: 0 }],
      [{ kind: 'straight', rot: 1 }, { kind: 'curve', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }]
    ]
  },
  {
    startRow: 0,
    endRow: 0,
    vehicle: 'car-police',
    grid: [
      [{ kind: 'curve', rot: 1 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'curve', rot: 0 }],
      [{ kind: 'straight', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }, { kind: 'straight', rot: 0 }],
      [{ kind: 'curve', rot: 3 }, { kind: 'straight', rot: 1 }, { kind: 'straight', rot: 0 }, { kind: 'curve', rot: 2 }]
    ]
  },
  {
    startRow: 1,
    endRow: 2,
    vehicle: 'puzzle-train',
    grid: [
      [{ kind: 'curve', rot: 0 }, { kind: 'curve', rot: 3 }, { kind: 'empty', rot: 0 }, { kind: 'empty', rot: 0 }],
      [{ kind: 'curve', rot: 2 }, { kind: 'straight', rot: 0 }, { kind: 'curve', rot: 0 }, { kind: 'curve', rot: 1 }],
      [{ kind: 'empty', rot: 0 }, { kind: 'curve', rot: 1 }, { kind: 'curve', rot: 2 }, { kind: 'curve', rot: 3 }]
    ]
  }
];

const MODE_CARDS: { id: BuilderMode; x: number; y: number; w: number; h: number; bg: string; border: string; stars: number }[] = [
  { id: 'vehicle', x: 410, y: 360, w: 390, h: 250, bg: '#FFF5F4', border: '#EF5350', stars: 1 },
  { id: 'road', x: 870, y: 360, w: 390, h: 250, bg: '#EFF8FF', border: '#42A5F5', stars: 2 }
];

const GRID_CELL = 122;
const GRID_LEFT = VIRTUAL_WIDTH * 0.5 - GRID_CELL * 2;
const GRID_TOP = 128;

function getTilePorts(kind: TileKind, rot: number): [number, number] | null {
  if (kind === 'empty') return null;
  if (kind === 'straight') {
    return rot % 2 === 0 ? [1, 3] : [0, 2];
  }
  return [rot % 4, (rot + 1) % 4];
}

export function drawBuilderIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  // Curved road tile badge
  ctx.fillStyle = '#C8E6C9';
  ctx.strokeStyle = '#66BB6A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-48, -42, 96, 84, 18);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#546E7A';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, 18);
  ctx.quadraticCurveTo(0, 18, 18, -36);
  ctx.stroke();

  ctx.strokeStyle = '#FFD54F';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(-42, 18);
  ctx.quadraticCurveTo(0, 18, 18, -36);
  ctx.stroke();
  ctx.setLineDash([]);

  drawSpriteContained(ctx, 'car-tractor', -8, 10, 56, 48);
  ctx.restore();
}

export class RoadBuilderScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: BuilderMode = 'vehicle';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private roundIndex = 0;
  private modePress: Record<BuilderMode, number> = { vehicle: 0, road: 0 };

  // Vehicle assembly state
  private slots: PartSlot[] = [];
  private pieces: PartPiece[] = [];
  private activeSprite: SpriteKey = 'car-firetruck';
  private draggingId: string | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragStart: { x: number; y: number } | null = null;
  private dragMoved = false;
  private selectedId: string | null = null;
  private driveOffset = 0;

  // Road connect state
  private tiles: RoadTile[][] = [];
  private currentLevel: RoadLevelDef = ROAD_LEVELS[0];
  private solvedWaypoints: { x: number; y: number }[] = [];
  private driveProgress = 0;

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

  private getTotalRounds(): number {
    return this.mode === 'vehicle' ? VEHICLE_ROUNDS.length : ROAD_LEVELS.length;
  }

  private getVehicleFittedBox(): { fullW: number; fullH: number } {
    const sprite = getSprite(this.activeSprite);
    const aspect = sprite ? sprite.naturalWidth / Math.max(1, sprite.naturalHeight) : 1.25;
    let fullW = VEHICLE_BOX.w;
    let fullH = fullW / aspect;
    if (fullH > VEHICLE_BOX.h) {
      fullH = VEHICLE_BOX.h;
      fullW = fullH * aspect;
    }
    return { fullW, fullH };
  }

  private setupRound(): void {
    this.phase = 'playing';
    this.draggingId = null;
    this.selectedId = null;
    this.driveOffset = 0;
    this.driveProgress = 0;
    this.solvedWaypoints = [];

    if (this.mode === 'vehicle') {
      this.activeSprite = VEHICLE_ROUNDS[this.roundIndex];
      const { fullW, fullH } = this.getVehicleFittedBox();
      const qW = fullW * 0.5;
      const qH = fullH * 0.5;

      const quads: { id: string; col: 0 | 1; row: 0 | 1 }[] = [
        { id: 'tl', col: 0, row: 0 },
        { id: 'tr', col: 1, row: 0 },
        { id: 'bl', col: 0, row: 1 },
        { id: 'br', col: 1, row: 1 }
      ];
      this.slots = quads.map((q) => ({
        id: q.id,
        col: q.col,
        row: q.row,
        x: VEHICLE_BOX.cx + (q.col === 0 ? -0.5 : 0.5) * qW,
        y: VEHICLE_BOX.cy + (q.row === 0 ? -0.5 : 0.5) * qH,
        w: qW,
        h: qH,
        placed: false,
        bounce: 0
      }));

      const shuffled = shuffleCopy(quads);
      const trayXs = [335, 538, 742, 945];
      this.pieces = shuffled.map((q, idx) => ({
        id: q.id,
        col: q.col,
        row: q.row,
        w: qW * 0.86,
        h: qH * 0.86,
        x: trayXs[idx],
        y: 535,
        homeX: trayXs[idx],
        homeY: 535,
        placed: false
      }));

      if (this.roundIndex === 0 && this.pieces.length > 0) {
        const first = this.pieces[0];
        const target = this.slots.find((s) => s.id === first.id);
        if (target) {
          this.hint.setEnabled(true);
          this.hint.setConfig({ mode: 'drag', x1: first.homeX, y1: first.homeY, x2: target.x, y2: target.y });
        }
      }
    } else {
      this.currentLevel = ROAD_LEVELS[this.roundIndex];
      this.tiles = this.currentLevel.grid.map((rowArr, row) =>
        rowArr.map((cell, col) => ({
          col,
          row,
          kind: cell.kind,
          rot: cell.rot,
          visualAngle: cell.rot * (Math.PI * 0.5),
          connected: false
        }))
      );
      this.recomputeRoadPath();
      if (this.roundIndex === 0) {
        this.hint.setEnabled(true);
        this.hint.setConfig({
          mode: 'tap',
          x1: GRID_LEFT + GRID_CELL * 0.5,
          y1: GRID_TOP + GRID_CELL * 1.5
        });
      }
    }
  }

  private startMode(selected: BuilderMode): void {
    this.mode = selected;
    this.roundIndex = 0;
    this.particles.clear();
    this.setupRound();
  }

  private recomputeRoadPath(): boolean {
    for (const row of this.tiles) {
      for (const tile of row) tile.connected = false;
    }

    const waypoints: { x: number; y: number }[] = [
      { x: GRID_LEFT - 95, y: GRID_TOP + (this.currentLevel.startRow + 0.5) * GRID_CELL }
    ];

    let col = 0;
    let row = this.currentLevel.startRow;
    let enterDir = 3; // entering from West
    const visited = new Set<string>();
    const dirs = [
      { dc: 0, dr: -1 },
      { dc: 1, dr: 0 },
      { dc: 0, dr: 1 },
      { dc: -1, dr: 0 }
    ];

    while (col >= 0 && col < 4 && row >= 0 && row < 3) {
      const key = `${col},${row}`;
      if (visited.has(key)) break;
      visited.add(key);

      const tile = this.tiles[row][col];
      const ports = getTilePorts(tile.kind, tile.rot);
      if (!ports || (ports[0] !== enterDir && ports[1] !== enterDir)) break;

      tile.connected = true;
      const cx = GRID_LEFT + (col + 0.5) * GRID_CELL;
      const cy = GRID_TOP + (row + 0.5) * GRID_CELL;
      waypoints.push({ x: cx, y: cy });

      const exitDir = ports[0] === enterDir ? ports[1] : ports[0];
      const step = dirs[exitDir];
      const nextCol = col + step.dc;
      const nextRow = row + step.dr;

      if (nextCol === 4 && exitDir === 1 && row === this.currentLevel.endRow) {
        waypoints.push({ x: GRID_LEFT + 4 * GRID_CELL + 105, y: cy });
        this.solvedWaypoints = waypoints;
        return true;
      }

      col = nextCol;
      row = nextRow;
      enterDir = (exitDir + 2) % 4;
    }

    return false;
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as BuilderMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }
    for (const s of this.slots) {
      if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - dt * 3);
    }

    if (this.mode === 'road') {
      for (const row of this.tiles) {
        for (const tile of row) {
          const targetAngle = tile.rot * (Math.PI * 0.5);
          tile.visualAngle += (targetAngle - tile.visualAngle) * Math.min(1, dt * 16);
        }
      }
    }

    if (this.phase === 'driving_away') {
      if (this.mode === 'vehicle') {
        this.driveOffset += dt * (this.activeSprite === 'puzzle-rocket' ? 760 : 880);
        if (this.driveOffset > 820) {
          this.advanceRoundOrCelebrate();
        }
      } else {
        this.driveProgress = Math.min(1, this.driveProgress + dt * 0.68);
        if (this.driveProgress >= 1) {
          this.advanceRoundOrCelebrate();
        }
      }
    }
  }

  private advanceRoundOrCelebrate(): void {
    this.roundIndex++;
    if (this.roundIndex < this.getTotalRounds()) {
      this.setupRound();
    } else {
      this.phase = 'celebrate';
      this.hint.setConfig(null);
      audio.playFanfare();
      this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 72);
    }
  }

  private tryPlacePart(piece: PartPiece, slot: PartSlot): boolean {
    if (slot.placed) return false;
    if (piece.id === slot.id) {
      piece.placed = true;
      slot.placed = true;
      slot.bounce = 1;
      this.selectedId = null;
      this.hint.setConfig(null);
      audio.playDing();
      this.particles.burst(slot.x, slot.y, 14, ['#FFD54F', '#66BB6A'], { shape: 'star', minSize: 7, maxSize: 12 });

      if (this.slots.every((s) => s.placed)) {
        this.phase = 'driving_away';
        audio.playHonk();
        this.particles.confetti(640, 290, 36);
      }
      return true;
    }

    piece.x = piece.homeX;
    piece.y = piece.homeY;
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

    if (this.mode === 'road') {
      const col = Math.floor((p.x - GRID_LEFT) / GRID_CELL);
      const row = Math.floor((p.y - GRID_TOP) / GRID_CELL);
      if (col >= 0 && col < 4 && row >= 0 && row < 3) {
        const tile = this.tiles[row][col];
        if (tile.kind !== 'empty') {
          tile.rot++;
          this.hint.setConfig(null);
          audio.playPop(1.08);
          if (this.recomputeRoadPath()) {
            this.phase = 'driving_away';
            this.driveProgress = 0;
            audio.playHonk();
            audio.playFanfare();
            this.particles.confetti(640, 290, 42);
          }
        }
      }
      return;
    }

    // Vehicle assembly mode
    for (const piece of this.pieces) {
      if (piece.placed) continue;
      if (Math.hypot(p.x - piece.x, p.y - piece.y) <= 68) {
        this.draggingId = piece.id;
        this.dragOffsetX = piece.x - p.x;
        this.dragOffsetY = piece.y - p.y;
        this.dragStart = { x: p.x, y: p.y };
        this.dragMoved = false;
        this.selectedId = piece.id;
        audio.playPop(1.1);
        return;
      }
    }

    if (this.selectedId !== null) {
      const sel = this.pieces.find((pc) => pc.id === this.selectedId && !pc.placed);
      if (sel) {
        for (const slot of this.slots) {
          if (!slot.placed && Math.hypot(p.x - slot.x, p.y - slot.y) <= 84) {
            this.tryPlacePart(sel, slot);
            return;
          }
        }
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.mode !== 'vehicle' || this.phase !== 'playing' || this.draggingId === null || !p.isDown) return;

    const piece = this.pieces.find((pc) => pc.id === this.draggingId && !pc.placed);
    if (!piece) return;
    piece.x = p.x + this.dragOffsetX;
    piece.y = p.y + this.dragOffsetY;
    if (this.dragStart && Math.hypot(p.x - this.dragStart.x, p.y - this.dragStart.y) > 18) {
      this.dragMoved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (this.mode !== 'vehicle' || this.phase !== 'playing' || this.draggingId === null) {
      this.draggingId = null;
      return;
    }

    const piece = this.pieces.find((pc) => pc.id === this.draggingId && !pc.placed);
    this.draggingId = null;
    if (!piece) return;

    if (this.dragMoved) {
      let best: PartSlot | null = null;
      let bestDist = 125;
      for (const slot of this.slots) {
        if (slot.placed) continue;
        const d = Math.hypot(piece.x - slot.x, piece.y - slot.y);
        if (d < bestDist && piece.id === slot.id) {
          bestDist = d;
          best = slot;
        }
      }
      if (!best) {
        for (const slot of this.slots) {
          if (!slot.placed && Math.hypot(piece.x - slot.x, piece.y - slot.y) < 105) {
            best = slot;
            break;
          }
        }
      }
      if (best) {
        this.tryPlacePart(piece, best);
      } else {
        piece.x = piece.homeX;
        piece.y = piece.homeY;
      }
    } else {
      piece.x = piece.homeX;
      piece.y = piece.homeY;
    }
  }

  private drawVehicleSlice(
    ctx: CanvasRenderingContext2D,
    col: 0 | 1,
    row: 0 | 1,
    x: number,
    y: number,
    w: number,
    h: number
  ): void {
    const sprite = getSprite(this.activeSprite);
    if (sprite) {
      const halfW = sprite.naturalWidth * 0.5;
      const halfH = sprite.naturalHeight * 0.5;
      ctx.drawImage(
        sprite,
        col * halfW,
        row * halfH,
        halfW,
        halfH,
        x - w * 0.5,
        y - h * 0.5,
        w,
        h
      );
      return;
    }
    ctx.fillStyle = '#90CAF9';
    ctx.beginPath();
    ctx.roundRect(x - w * 0.45, y - h * 0.45, w * 0.9, h * 0.9, 10);
    ctx.fill();
  }

  private renderRoadMode(ctx: CanvasRenderingContext2D): void {
    const startY = GRID_TOP + (this.currentLevel.startRow + 0.5) * GRID_CELL;
    const endY = GRID_TOP + (this.currentLevel.endRow + 0.5) * GRID_CELL;

    // Start & Finish pads
    ctx.save();
    ctx.fillStyle = '#546E7A';
    ctx.fillRect(GRID_LEFT - 120, startY - 18, 122, 36);
    ctx.fillRect(GRID_LEFT + 4 * GRID_CELL - 2, endY - 18, 122, 36);
    drawShape(ctx, 'star', GRID_LEFT + 4 * GRID_CELL + 84, endY, 34, '#FFD54F', '#E09F1F');
    ctx.restore();

    // Board frame
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.strokeStyle = '#90CAF9';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(GRID_LEFT - 12, GRID_TOP - 12, GRID_CELL * 4 + 24, GRID_CELL * 3 + 24, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (const row of this.tiles) {
      for (const tile of row) {
        const cx = GRID_LEFT + (tile.col + 0.5) * GRID_CELL;
        const cy = GRID_TOP + (tile.row + 0.5) * GRID_CELL;
        ctx.save();
        ctx.translate(cx, cy);

        ctx.fillStyle = tile.kind === 'empty'
          ? '#E8F5E9'
          : tile.connected
            ? '#DCEDC8'
            : '#FFFDF8';
        ctx.strokeStyle = tile.connected ? '#66BB6A' : '#CFD8DC';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-GRID_CELL * 0.46, -GRID_CELL * 0.46, GRID_CELL * 0.92, GRID_CELL * 0.92, 16);
        ctx.fill();
        ctx.stroke();

        if (tile.kind === 'empty') {
          ctx.fillStyle = '#A5D6A7';
          ctx.beginPath();
          ctx.arc(-14, 4, 14, 0, Math.PI * 2);
          ctx.arc(12, 6, 12, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(tile.visualAngle);
          ctx.strokeStyle = '#546E7A';
          ctx.lineWidth = 30;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          if (tile.kind === 'straight') {
            ctx.moveTo(-GRID_CELL * 0.46, 0);
            ctx.lineTo(GRID_CELL * 0.46, 0);
          } else {
            ctx.moveTo(0, -GRID_CELL * 0.46);
            ctx.quadraticCurveTo(0, 0, GRID_CELL * 0.46, 0);
          }
          ctx.stroke();

          ctx.strokeStyle = '#FFD54F';
          ctx.lineWidth = 4;
          ctx.setLineDash([10, 10]);
          ctx.beginPath();
          if (tile.kind === 'straight') {
            ctx.moveTo(-GRID_CELL * 0.44, 0);
            ctx.lineTo(GRID_CELL * 0.44, 0);
          } else {
            ctx.moveTo(0, -GRID_CELL * 0.44);
            ctx.quadraticCurveTo(0, 0, GRID_CELL * 0.44, 0);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    }

    // Vehicle icon at start or driving along solved path
    let vx = GRID_LEFT - 76;
    let vy = startY - 12;
    if (this.phase === 'driving_away' && this.solvedWaypoints.length >= 2) {
      const segs = this.solvedWaypoints.length - 1;
      const pos = Math.min(segs - 0.0001, this.driveProgress * segs);
      const idx = Math.floor(pos);
      const t = pos - idx;
      const p0 = this.solvedWaypoints[idx];
      const p1 = this.solvedWaypoints[idx + 1];
      vx = p0.x + (p1.x - p0.x) * t;
      vy = p0.y + (p1.y - p0.y) * t - 8;
    }
    drawSpriteContained(ctx, this.currentLevel.vehicle, vx, vy, 94, 78);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#CBEBFF',
      skyBottom: '#F2FAFF',
      hillColor: '#B9E29A',
      groundTop: '#9CCC65',
      groundBottom: '#7CB342'
    }, 450);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.3 + i) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x, c.y + bob);
        if (c.id === 'vehicle') {
          drawSpriteContained(ctx, 'car-firetruck', 0, -10, 170, 120);
        } else {
          drawBuilderIcon(ctx, 0, -8, 66);
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    drawRoundDots(ctx, this.phase === 'celebrate' ? this.getTotalRounds() : this.roundIndex, this.getTotalRounds());

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawBuilderIcon);
      this.homeButton.render(ctx);
      return;
    }

    if (this.mode === 'road') {
      this.renderRoadMode(ctx);
      this.homeButton.render(ctx);
      return;
    }

    // Vehicle Assembly backdrop workbench
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = '#B0BEC5';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(365, 112, 550, 325, 36);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (this.phase === 'driving_away') {
      const dx = this.activeSprite === 'puzzle-rocket' ? 0 : this.driveOffset;
      const dy = this.activeSprite === 'puzzle-rocket' ? -this.driveOffset : 0;
      const { fullW, fullH } = this.getVehicleFittedBox();
      drawSpriteContained(ctx, this.activeSprite, VEHICLE_BOX.cx + dx, VEHICLE_BOX.cy + dy, fullW * 1.06, fullH * 1.06);
    } else {
      // Soft ghost blueprint of full vehicle in workbench
      const { fullW, fullH } = this.getVehicleFittedBox();
      ctx.save();
      ctx.globalAlpha = 0.24;
      drawSpriteContained(ctx, this.activeSprite, VEHICLE_BOX.cx, VEHICLE_BOX.cy, fullW, fullH);
      ctx.restore();

      for (const slot of this.slots) {
        const s = 1 + Math.sin(slot.bounce * Math.PI) * 0.1;
        ctx.save();
        ctx.translate(slot.x, slot.y);
        ctx.scale(s, s);
        ctx.translate(-slot.x, -slot.y);
        if (slot.placed) {
          this.drawVehicleSlice(ctx, slot.col, slot.row, slot.x, slot.y, slot.w, slot.h);
        } else {
          ctx.strokeStyle = 'rgba(66, 165, 245, 0.72)';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.roundRect(slot.x - slot.w * 0.48, slot.y - slot.h * 0.48, slot.w * 0.96, slot.h * 0.96, 14);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      for (const piece of this.pieces) {
        if (piece.placed) continue;
        const isSel = this.selectedId === piece.id;
        ctx.save();
        ctx.fillStyle = isSel ? '#FFF9C4' : 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = isSel ? '#FFB300' : '#B0BEC5';
        ctx.lineWidth = isSel ? 5 : 3.5;
        ctx.beginPath();
        ctx.roundRect(piece.homeX - 72, piece.homeY - 62, 144, 124, 22);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        if (this.draggingId !== piece.id) {
          this.drawVehicleSlice(ctx, piece.col, piece.row, piece.x, piece.y, piece.w, piece.h);
        }
      }

      if (this.draggingId !== null) {
        const dragged = this.pieces.find((pc) => pc.id === this.draggingId && !pc.placed);
        if (dragged) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
          ctx.strokeStyle = '#FFB300';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.roundRect(dragged.x - dragged.w * 0.58, dragged.y - dragged.h * 0.58, dragged.w * 1.16, dragged.h * 1.16, 20);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          this.drawVehicleSlice(ctx, dragged.col, dragged.row, dragged.x, dragged.y, dragged.w * 1.06, dragged.h * 1.06);
        }
      }
    }

    this.homeButton.render(ctx);
  }
}
