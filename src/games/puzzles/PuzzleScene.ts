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
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

type PuzzleId = 'rocket' | 'house' | 'train' | 'boat';

interface PuzzleSlice {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

interface PuzzlePiece {
  id: string;
  col: number;
  row: number;
  pw: number;
  ph: number;
  targetX: number;
  targetY: number;
  trayX: number;
  trayY: number;
  x: number;
  y: number;
  snapped: boolean;
  snapBounce: number;
  slice: PuzzleSlice;
}

interface PuzzleDefinition {
  id: PuzzleId;
  accent: string;
  cols: number;
  rows: number;
  trayScale: number;
  pieces: PuzzlePiece[];
}

const BOARD_LEFT = 700;
const BOARD_TOP = 152;
const BOARD_SIZE = 396;

const PUZZLE_SPRITES: Record<PuzzleId, SpriteKey> = {
  rocket: 'puzzle-rocket',
  house: 'puzzle-house',
  train: 'puzzle-train',
  boat: 'puzzle-boat'
};

const PUZZLE_SPECS: { id: PuzzleId; accent: string; cols: number; rows: number }[] = [
  { id: 'rocket', accent: '#5C6BC0', cols: 2, rows: 3 }, // 6 pieces
  { id: 'house', accent: '#FF8A65', cols: 3, rows: 2 },  // 6 pieces
  { id: 'train', accent: '#43A047', cols: 3, rows: 3 },  // 9 pieces
  { id: 'boat', accent: '#29B6F6', cols: 4, rows: 3 }    // 12 pieces
];

export function drawPuzzleIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 56;
  ctx.scale(s, s);

  ctx.fillStyle = '#FF7066';
  ctx.strokeStyle = '#C93B32';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-38, -28, 36, 56, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-2, 0, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#42A5F5';
  ctx.strokeStyle = '#1E75BA';
  ctx.beginPath();
  ctx.roundRect(2, -28, 36, 56, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(20, -28, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFD54F';
  ctx.beginPath();
  ctx.arc(-2, 0, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function buildGridPuzzle(
  id: PuzzleId,
  accent: string,
  cols: number,
  rows: number
): PuzzleDefinition {
  const pw = BOARD_SIZE / cols;
  const ph = BOARD_SIZE / rows;
  const total = cols * rows;

  // Compute tray grid inside left panel (x: 55..525, y: 112..588)
  const trayCols = total <= 6 ? 2 : 3;
  const trayRows = Math.ceil(total / trayCols);
  const trayLeft = 72;
  const trayTop = 132;
  const trayW = 436;
  const trayH = 436;
  const cellW = trayW / trayCols;
  const cellH = trayH / trayRows;
  const trayScale = Math.min((cellW - 14) / pw, (cellH - 12) / ph, 0.92);

  // Build and shuffle tray slots
  const slotCoords: { x: number; y: number }[] = [];
  for (let r = 0; r < trayRows; r++) {
    for (let c = 0; c < trayCols; c++) {
      if (slotCoords.length < total) {
        slotCoords.push({
          x: trayLeft + (c + 0.5) * cellW,
          y: trayTop + (r + 0.5) * cellH
        });
      }
    }
  }
  for (let i = slotCoords.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = slotCoords[i];
    slotCoords[i] = slotCoords[j];
    slotCoords[j] = tmp;
  }

  const pieces: PuzzlePiece[] = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const slot = slotCoords[idx++];
      const sx = c / cols;
      const sy = r / rows;
      const sw = 1 / cols;
      const sh = 1 / rows;
      const targetX = BOARD_LEFT + (c + 0.5) * pw;
      const targetY = BOARD_TOP + (r + 0.5) * ph;
      pieces.push({
        id: `${id}-${c}-${r}`,
        col: c,
        row: r,
        pw,
        ph,
        targetX,
        targetY,
        trayX: slot.x,
        trayY: slot.y,
        x: slot.x,
        y: slot.y,
        snapped: false,
        snapBounce: 0,
        slice: { sx, sy, sw, sh }
      });
    }
  }

  return {
    id,
    accent,
    cols,
    rows,
    trayScale,
    pieces
  };
}

export class PuzzleScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private puzzleIndex = 0;
  private puzzle!: PuzzleDefinition;
  private draggingPiece: PuzzlePiece | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private time = 0;
  private completeTimer = 0;
  private celebrated = false;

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
    this.homeButton.reset();
    this.loadPuzzle(this.puzzleIndex);
  }

  private loadPuzzle(index: number): void {
    this.puzzleIndex = index % PUZZLE_SPECS.length;
    const spec = PUZZLE_SPECS[this.puzzleIndex];
    this.puzzle = buildGridPuzzle(spec.id, spec.accent, spec.cols, spec.rows);
    this.draggingPiece = null;
    this.completeTimer = 0;
    this.celebrated = false;
    this.particles.clear();
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private snapPiece(piece: PuzzlePiece): void {
    piece.snapped = true;
    piece.x = piece.targetX;
    piece.y = piece.targetY;
    piece.snapBounce = 1;
    audio.playPop(1.25);
    audio.playDing();
    this.particles.burst(
      piece.targetX,
      piece.targetY,
      16,
      ['#FFD54F', '#42A5F5', '#FF7043', '#66BB6A'],
      { shape: 'star', minSpeed: 70, maxSpeed: 210 }
    );
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.particles.update(dt);

    let allSnapped = true;
    for (const pc of this.puzzle.pieces) {
      if (!pc.snapped && pc !== this.draggingPiece) {
        pc.x += (pc.trayX - pc.x) * Math.min(1, dt * 11);
        pc.y += (pc.trayY - pc.y) * Math.min(1, dt * 11);
      }
      if (pc.snapBounce > 0) {
        pc.snapBounce = Math.max(0, pc.snapBounce - dt * 3);
      }
      if (!pc.snapped) allSnapped = false;
    }

    if (allSnapped && !this.celebrated) {
      this.completeTimer += dt;
      if (this.completeTimer > 0.55) {
        this.celebrated = true;
        audio.playFanfare();
        this.particles.confetti(BOARD_LEFT + BOARD_SIZE * 0.5, 270, 68);
      }
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.celebrated) {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y)) {
        audio.playPop(1.2);
        this.loadPuzzle(this.puzzleIndex + 1);
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y)) {
        audio.playPop(1.0);
        this.onBack();
        return;
      }
    }

    // Grab loose piece using cell-fitted hit bounds so neighboring pieces don't overlap
    const halfHitW = Math.max(44, this.puzzle.pieces[0].pw * this.puzzle.trayScale * 0.54);
    const halfHitH = Math.max(44, this.puzzle.pieces[0].ph * this.puzzle.trayScale * 0.54);
    for (let i = this.puzzle.pieces.length - 1; i >= 0; i--) {
      const pc = this.puzzle.pieces[i];
      if (pc.snapped) continue;
      if (Math.abs(p.x - pc.x) <= halfHitW && Math.abs(p.y - pc.y) <= halfHitH) {
        this.draggingPiece = pc;
        this.dragOffsetX = pc.x - p.x;
        this.dragOffsetY = pc.y - p.y;
        audio.playPop(0.95);
        return;
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (!this.draggingPiece || !p.isDown) return;

    this.draggingPiece.x = p.x + this.dragOffsetX;
    this.draggingPiece.y = p.y + this.dragOffsetY;

    const dx = this.draggingPiece.x - this.draggingPiece.targetX;
    const dy = this.draggingPiece.y - this.draggingPiece.targetY;
    if (dx * dx + dy * dy <= 60 * 60) {
      const snapped = this.draggingPiece;
      this.draggingPiece = null;
      this.snapPiece(snapped);
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (!this.draggingPiece) return;

    const pc = this.draggingPiece;
    this.draggingPiece = null;

    const targetDist = Math.hypot(pc.x - pc.targetX, pc.y - pc.targetY);
    if (targetDist <= 68) {
      this.snapPiece(pc);
    } else {
      audio.playBubble();
    }
  }

  private drawTopDots(ctx: CanvasRenderingContext2D): void {
    const startX = VIRTUAL_WIDTH / 2 - 72;
    const y = 52;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.strokeStyle = '#C9B190';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(startX - 36, y - 24, 216, 48, 24);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < PUZZLE_SPECS.length; i++) {
      const dx = startX + i * 48;
      ctx.beginPath();
      ctx.arc(dx, y, i === this.puzzleIndex ? 14 : 10, 0, Math.PI * 2);
      ctx.fillStyle =
        i === this.puzzleIndex
          ? this.puzzle.accent
          : i < this.puzzleIndex
            ? '#66BB6A'
            : '#E0D6C8';
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPieceVisual(
    ctx: CanvasRenderingContext2D,
    pc: PuzzlePiece,
    puzzleSprite: HTMLImageElement | null,
    ghost: boolean,
    showFrame: boolean
  ): void {
    const dw = pc.pw;
    const dh = pc.ph;

    if (!puzzleSprite) {
      // Crisp colored fallback grid tiles
      ctx.save();
      ctx.fillStyle = ghost
        ? 'rgba(210, 220, 232, 0.45)'
        : ['#FF8A65', '#4FC3F7', '#FFD54F', '#81C784'][(pc.col + pc.row) % 4];
      ctx.strokeStyle = ghost ? '#B0BEC5' : '#8D6E63';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-dw * 0.5 + 2, -dh * 0.5 + 2, dw - 4, dh - 4, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    const { sx, sy, sw, sh } = pc.slice;
    const ix = Math.round(sx * puzzleSprite.naturalWidth);
    const iy = Math.round(sy * puzzleSprite.naturalHeight);
    const iw = Math.round(sw * puzzleSprite.naturalWidth);
    const ih = Math.round(sh * puzzleSprite.naturalHeight);

    if (ghost) {
      ctx.save();
      ctx.fillStyle = 'rgba(225, 232, 240, 0.38)';
      ctx.strokeStyle = 'rgba(176, 190, 205, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.rect(-dw * 0.5, -dh * 0.5, dw, dh);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 0.14;
      ctx.drawImage(puzzleSprite, ix, iy, iw, ih, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
      return;
    }

    if (showFrame) {
      ctx.fillStyle = 'rgba(255, 252, 245, 0.96)';
      ctx.strokeStyle = '#C69760';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-dw * 0.5 - 2, -dh * 0.5 - 2, dw + 4, dh + 4, 10);
      ctx.fill();
      ctx.stroke();
    }
    ctx.drawImage(puzzleSprite, ix, iy, iw, ih, -dw * 0.5, -dh * 0.5, dw, dh);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const bounds = this.viewport.getVisibleWorldBounds();
    const bg = ctx.createLinearGradient(0, bounds.top, 0, bounds.bottom);
    bg.addColorStop(0, '#FFF6E8');
    bg.addColorStop(1, '#F5E4C8');
    ctx.fillStyle = bg;
    ctx.fillRect(
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top
    );

    this.drawTopDots(ctx);

    // Left tray for shuffled puzzle pieces (comfortably above bottom 90px swipe bar)
    ctx.save();
    ctx.fillStyle = '#F7E7CF';
    ctx.strokeStyle = '#D4B48C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(55, 112, 470, 476, 32);
    ctx.fill();
    ctx.stroke();

    // Right wooden puzzle board
    ctx.fillStyle = '#E8C597';
    ctx.strokeStyle = '#C69760';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(560, 112, 665, 476, 36);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.roundRect(586, 136, 613, 428, 26);
    ctx.fill();
    ctx.restore();

    const puzzleSprite = getSprite(PUZZLE_SPRITES[this.puzzle.id]);

    // Target ghost silhouettes (faint visual guide without spoiling drag target)
    for (const pc of this.puzzle.pieces) {
      if (pc.snapped) continue;
      ctx.save();
      ctx.translate(pc.targetX, pc.targetY);
      this.drawPieceVisual(ctx, pc, puzzleSprite, true, false);
      ctx.restore();
    }

    // Gentle celebratory bounce when full puzzle is complete
    const celebrateOffsetY =
      this.celebrated && this.puzzle.id === 'rocket'
        ? -Math.abs(Math.sin(this.time * 4)) * 14
        : this.celebrated && this.puzzle.id === 'boat'
          ? Math.sin(this.time * 3.5) * 8
          : 0;

    if (this.celebrated && this.puzzle.id === 'rocket') {
      ctx.save();
      ctx.fillStyle = '#FFA726';
      ctx.beginPath();
      ctx.moveTo(878, BOARD_TOP + BOARD_SIZE - 8 + celebrateOffsetY);
      ctx.lineTo(918, BOARD_TOP + BOARD_SIZE - 8 + celebrateOffsetY);
      ctx.lineTo(898, BOARD_TOP + BOARD_SIZE + 34 + Math.sin(this.time * 24) * 10 + celebrateOffsetY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const pc of this.puzzle.pieces) {
      if (!pc.snapped) continue;
      const b = 1 + Math.sin(pc.snapBounce * Math.PI) * 0.12;
      ctx.save();
      ctx.translate(pc.x, pc.y + celebrateOffsetY);
      ctx.scale(b, b);
      this.drawPieceVisual(ctx, pc, puzzleSprite, false, false);
      ctx.restore();
    }

    // Loose pieces in tray
    for (const pc of this.puzzle.pieces) {
      if (pc.snapped || pc === this.draggingPiece) continue;
      ctx.save();
      ctx.translate(pc.x, pc.y);
      ctx.scale(this.puzzle.trayScale, this.puzzle.trayScale);
      this.drawPieceVisual(ctx, pc, puzzleSprite, false, true);
      ctx.restore();
    }

    // Active dragged piece at 1:1 board size
    if (this.draggingPiece) {
      ctx.save();
      ctx.translate(this.draggingPiece.x, this.draggingPiece.y);
      ctx.scale(1.03, 1.03);
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      this.drawPieceVisual(ctx, this.draggingPiece, puzzleSprite, false, true);
      ctx.restore();
    }

    this.particles.render(ctx);

    if (this.celebrated) {
      const nextId = PUZZLE_SPECS[(this.puzzleIndex + 1) % PUZZLE_SPECS.length].id;
      drawEndDishButtons(
        ctx,
        this.time,
        (c, x, y, r) => {
          drawPuzzleIcon(c, x, y, r * 0.85);
        },
        PUZZLE_SPRITES[nextId]
      );
    }

    this.homeButton.render(ctx);
  }
}
