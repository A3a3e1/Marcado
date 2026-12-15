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

type PuzzleId =
  | 'dino'
  | 'excavator'
  | 'airplane'
  | 'whale'
  | 'rocket'
  | 'house'
  | 'lion'
  | 'helicopter'
  | 'castle'
  | 'submarine'
  | 'train'
  | 'boat';

type PuzzlePhase = 'pick' | 'play';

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

interface PuzzleSpec {
  id: PuzzleId;
  spriteKey: SpriteKey;
  accent: string;
  cols: number;
  rows: number;
  stars: 1 | 2;
  backdrop?: [string, string];
}

interface PuzzleDefinition {
  spec: PuzzleSpec;
  trayScale: number;
  pieces: PuzzlePiece[];
}

const BOARD_LEFT = 698;
const BOARD_TOP = 142;
const BOARD_SIZE = 416;

const PUZZLE_SPECS: PuzzleSpec[] = [
  // 6 puzzles with 12 pieces (4x3)
  { id: 'dino', spriteKey: 'puzzle-dino', accent: '#66BB6A', cols: 4, rows: 3, stars: 1 },
  { id: 'excavator', spriteKey: 'puzzle-excavator', accent: '#FFB300', cols: 4, rows: 3, stars: 1 },
  { id: 'airplane', spriteKey: 'puzzle-airplane', accent: '#EF5350', cols: 4, rows: 3, stars: 1 },
  { id: 'whale', spriteKey: 'puzzle-whale', accent: '#29B6F6', cols: 4, rows: 3, stars: 1 },
  { id: 'rocket', spriteKey: 'puzzle-rocket', accent: '#5C6BC0', cols: 4, rows: 3, stars: 1, backdrop: ['#1B2452', '#4B5FA6'] },
  { id: 'house', spriteKey: 'puzzle-house', accent: '#FF8A65', cols: 4, rows: 3, stars: 1, backdrop: ['#9CE0FF', '#A9DF72'] },
  // 6 puzzles with 16 pieces (4x4)
  { id: 'lion', spriteKey: 'puzzle-lion', accent: '#F59E0B', cols: 4, rows: 4, stars: 2 },
  { id: 'helicopter', spriteKey: 'puzzle-helicopter', accent: '#E53935', cols: 4, rows: 4, stars: 2 },
  { id: 'castle', spriteKey: 'puzzle-castle', accent: '#AB47BC', cols: 4, rows: 4, stars: 2 },
  { id: 'submarine', spriteKey: 'puzzle-submarine', accent: '#00ACC1', cols: 4, rows: 4, stars: 2 },
  { id: 'train', spriteKey: 'puzzle-train', accent: '#43A047', cols: 4, rows: 4, stars: 2, backdrop: ['#B5E8FF', '#BCE68C'] },
  { id: 'boat', spriteKey: 'puzzle-boat', accent: '#0288D1', cols: 4, rows: 4, stars: 2, backdrop: ['#A6E4FF', '#3AA6DB'] }
];

const GALLERY_COLS = [215, 498, 782, 1065];
const GALLERY_ROWS = [180, 355, 530];
const CARD_W = 248;
const CARD_H = 152;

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

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#FFD54F';
  ctx.strokeStyle = '#E09F1F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function buildGridPuzzle(spec: PuzzleSpec): PuzzleDefinition {
  const { cols, rows } = spec;
  const pw = BOARD_SIZE / cols;
  const ph = BOARD_SIZE / rows;
  const total = cols * rows;

  // Tray panel (x: 44..544, y: 108..592) -> inner grid 476 x 456
  const trayCols = 4;
  const trayRows = Math.ceil(total / trayCols);
  const trayLeft = 56;
  const trayTop = 122;
  const trayW = 476;
  const trayH = 456;
  const cellW = trayW / trayCols;
  const cellH = trayH / trayRows;
  const trayScale = Math.min((cellW - 12) / pw, (cellH - 12) / ph, 0.92);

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
      pieces.push({
        id: `${spec.id}-${c}-${r}`,
        col: c,
        row: r,
        pw,
        ph,
        targetX: BOARD_LEFT + (c + 0.5) * pw,
        targetY: BOARD_TOP + (r + 0.5) * ph,
        trayX: slot.x,
        trayY: slot.y,
        x: slot.x,
        y: slot.y,
        snapped: false,
        snapBounce: 0,
        slice: {
          sx: c / cols,
          sy: r / rows,
          sw: 1 / cols,
          sh: 1 / rows
        }
      });
    }
  }

  return { spec, trayScale, pieces };
}

export class PuzzleScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private phase: PuzzlePhase = 'pick';
  private puzzleIndex = 0;
  private puzzle!: PuzzleDefinition;
  private completedIds: Set<PuzzleId> = new Set();
  private cardPress: number[] = PUZZLE_SPECS.map(() => 0);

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
    this.homeButton = new HomeHoldButton(() => this.handleHomePress());
  }

  private handleHomePress(): void {
    this.homeButton.reset();
    if (this.phase === 'play') {
      this.enterPicker();
    } else {
      this.onBack();
    }
  }

  public enter(): void {
    this.time = 0;
    this.homeButton.reset();
    this.enterPicker();
  }

  private enterPicker(): void {
    this.phase = 'pick';
    this.draggingPiece = null;
    this.celebrated = false;
    this.particles.clear();
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: GALLERY_COLS[0], y1: GALLERY_ROWS[0] });
  }

  private loadPuzzle(index: number): void {
    this.phase = 'play';
    this.puzzleIndex = index % PUZZLE_SPECS.length;
    this.puzzle = buildGridPuzzle(PUZZLE_SPECS[this.puzzleIndex]);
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
      14,
      ['#FFD54F', '#42A5F5', '#FF7043', '#66BB6A'],
      { shape: 'star', minSpeed: 70, maxSpeed: 200 }
    );
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.particles.update(dt);
    this.hint.update(dt);

    for (let i = 0; i < this.cardPress.length; i++) {
      if (this.cardPress[i] > 0) this.cardPress[i] = Math.max(0, this.cardPress[i] - dt * 5);
    }

    if (this.phase !== 'play') return;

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
        this.completedIds.add(this.puzzle.spec.id);
        audio.playFanfare();
        this.particles.confetti(BOARD_LEFT + BOARD_SIZE * 0.5, 270, 72);
      }
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'pick') {
      for (let i = 0; i < PUZZLE_SPECS.length; i++) {
        const cx = GALLERY_COLS[i % 4];
        const cy = GALLERY_ROWS[Math.floor(i / 4)];
        if (
          p.x >= cx - CARD_W * 0.5 &&
          p.x <= cx + CARD_W * 0.5 &&
          p.y >= cy - CARD_H * 0.5 &&
          p.y <= cy + CARD_H * 0.5
        ) {
          this.cardPress[i] = 1;
          audio.playPop(1.2);
          this.loadPuzzle(i);
          return;
        }
      }
      return;
    }

    if (this.celebrated) {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y)) {
        audio.playPop(1.2);
        this.loadPuzzle(this.puzzleIndex + 1);
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y)) {
        audio.playPop(1.0);
        this.enterPicker();
        return;
      }
    }

    const halfHitW = Math.max(38, this.puzzle.pieces[0].pw * this.puzzle.trayScale * 0.54);
    const halfHitH = Math.max(38, this.puzzle.pieces[0].ph * this.puzzle.trayScale * 0.54);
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
    if (this.phase !== 'play' || !this.draggingPiece || !p.isDown) return;

    this.draggingPiece.x = p.x + this.dragOffsetX;
    this.draggingPiece.y = p.y + this.dragOffsetY;

    const dx = this.draggingPiece.x - this.draggingPiece.targetX;
    const dy = this.draggingPiece.y - this.draggingPiece.targetY;
    if (dx * dx + dy * dy <= 56 * 56) {
      const snapped = this.draggingPiece;
      this.draggingPiece = null;
      this.snapPiece(snapped);
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (this.phase !== 'play' || !this.draggingPiece) return;

    const pc = this.draggingPiece;
    this.draggingPiece = null;

    if (Math.hypot(pc.x - pc.targetX, pc.y - pc.targetY) <= 64) {
      this.snapPiece(pc);
    } else {
      audio.playBubble();
    }
  }

  private drawPieceBackdropFill(
    ctx: CanvasRenderingContext2D,
    pc: PuzzlePiece,
    backdrop: [string, string]
  ): void {
    const { sx, sy } = pc.slice;
    const dw = pc.pw;
    const dh = pc.ph;
    const ox = -dw * 0.5 - sx * BOARD_SIZE;
    const oy = -dh * 0.5 - sy * BOARD_SIZE;
    const grad = ctx.createLinearGradient(0, oy, 0, oy + BOARD_SIZE);
    grad.addColorStop(0, backdrop[0]);
    grad.addColorStop(1, backdrop[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(ox, oy, BOARD_SIZE, BOARD_SIZE);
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
    const backdrop = this.puzzle.spec.backdrop;

    if (ghost) {
      ctx.save();
      ctx.fillStyle = 'rgba(225, 232, 240, 0.36)';
      ctx.strokeStyle = 'rgba(176, 190, 205, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.rect(-dw * 0.5, -dh * 0.5, dw, dh);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 0.14;
      if (backdrop) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-dw * 0.5, -dh * 0.5, dw, dh);
        ctx.clip();
        this.drawPieceBackdropFill(ctx, pc, backdrop);
        ctx.restore();
      }
      ctx.drawImage(puzzleSprite, ix, iy, iw, ih, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
      return;
    }

    ctx.save();
    if (showFrame) {
      ctx.fillStyle = 'rgba(255, 252, 245, 0.96)';
      ctx.strokeStyle = '#C69760';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-dw * 0.5 - 2, -dh * 0.5 - 2, dw + 4, dh + 4, 9);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(-dw * 0.5, -dh * 0.5, dw, dh, showFrame ? 6 : 0);
    ctx.clip();
    if (backdrop) {
      this.drawPieceBackdropFill(ctx, pc, backdrop);
    }
    ctx.drawImage(puzzleSprite, ix, iy, iw, ih, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.restore();
  }

  private drawPlayProgress(ctx: CanvasRenderingContext2D): void {
    const total = this.puzzle.pieces.length;
    const snappedCount = this.puzzle.pieces.filter((p) => p.snapped).length;
    const pillW = Math.min(460, total * 24 + 44);
    const startX = VIRTUAL_WIDTH / 2 - pillW * 0.5;
    const y = 52;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = '#C9B190';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(startX, y - 22, pillW, 44, 22);
    ctx.fill();
    ctx.stroke();

    const segStep = (pillW - 44) / total;
    for (let i = 0; i < total; i++) {
      const sx = startX + 22 + (i + 0.5) * segStep;
      ctx.beginPath();
      ctx.arc(sx, y, i < snappedCount ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = i < snappedCount ? '#66BB6A' : '#E0D6C8';
      ctx.fill();
    }
    ctx.restore();
  }

  private renderGallery(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < PUZZLE_SPECS.length; i++) {
      const spec = PUZZLE_SPECS[i];
      const cx = GALLERY_COLS[i % 4];
      const cy = GALLERY_ROWS[Math.floor(i / 4)];
      const bob = Math.sin(this.time * 2.2 + i * 0.7) * 3;
      const scale = 1 - this.cardPress[i] * 0.06;

      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.roundRect(-CARD_W * 0.5, -CARD_H * 0.5 + 8, CARD_W, CARD_H, 24);
      ctx.fill();

      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = spec.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-CARD_W * 0.5, -CARD_H * 0.5, CARD_W, CARD_H, 24);
      ctx.fill();
      ctx.stroke();

      // Thumbnail preview
      const thumbSize = 118;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-CARD_W * 0.5 + 16, -thumbSize * 0.5, thumbSize, thumbSize, 16);
      ctx.clip();
      if (spec.backdrop) {
        const g = ctx.createLinearGradient(0, -thumbSize * 0.5, 0, thumbSize * 0.5);
        g.addColorStop(0, spec.backdrop[0]);
        g.addColorStop(1, spec.backdrop[1]);
        ctx.fillStyle = g;
        ctx.fillRect(-CARD_W * 0.5 + 16, -thumbSize * 0.5, thumbSize, thumbSize);
      }
      const sprite = getSprite(spec.spriteKey);
      if (sprite) {
        ctx.drawImage(sprite, -CARD_W * 0.5 + 16, -thumbSize * 0.5, thumbSize, thumbSize);
      }
      ctx.restore();

      // Grid indicator mini-icon on right side of card + stars
      const rightX = 48;
      const gridSize = 44;
      ctx.save();
      ctx.strokeStyle = '#C9B190';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#FFF6E8';
      ctx.beginPath();
      ctx.roundRect(rightX - gridSize * 0.5, -6, gridSize, gridSize, 6);
      ctx.fill();
      ctx.stroke();
      for (let c = 1; c < spec.cols; c++) {
        const gx = rightX - gridSize * 0.5 + (c / spec.cols) * gridSize;
        ctx.beginPath();
        ctx.moveTo(gx, -6);
        ctx.lineTo(gx, -6 + gridSize);
        ctx.stroke();
      }
      for (let r = 1; r < spec.rows; r++) {
        const gy = -6 + (r / spec.rows) * gridSize;
        ctx.beginPath();
        ctx.moveTo(rightX - gridSize * 0.5, gy);
        ctx.lineTo(rightX + gridSize * 0.5, gy);
        ctx.stroke();
      }
      ctx.restore();

      // 1 or 2 golden difficulty stars
      for (let s = 0; s < spec.stars; s++) {
        const sx = spec.stars === 1 ? rightX : rightX - 15 + s * 30;
        drawStar(ctx, sx, -34, 11);
      }

      // Checkmark badge if completed
      if (this.completedIds.has(spec.id)) {
        ctx.fillStyle = '#58B957';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(CARD_W * 0.5 - 20, CARD_H * 0.5 - 20, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(CARD_W * 0.5 - 27, CARD_H * 0.5 - 20);
        ctx.lineTo(CARD_W * 0.5 - 22, CARD_H * 0.5 - 15);
        ctx.lineTo(CARD_W * 0.5 - 13, CARD_H * 0.5 - 26);
        ctx.stroke();
      }

      ctx.restore();
    }

    this.hint.render(ctx);
    this.homeButton.render(ctx);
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

    if (this.phase === 'pick') {
      this.renderGallery(ctx);
      return;
    }

    this.drawPlayProgress(ctx);

    // Left tray
    ctx.save();
    ctx.fillStyle = '#F7E7CF';
    ctx.strokeStyle = '#D4B48C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(44, 108, 500, 484, 32);
    ctx.fill();
    ctx.stroke();

    // Right wooden board
    ctx.fillStyle = '#E8C597';
    ctx.strokeStyle = '#C69760';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(576, 108, 660, 484, 36);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.roundRect(602, 130, 608, 440, 26);
    ctx.fill();
    ctx.restore();

    const puzzleSprite = getSprite(this.puzzle.spec.spriteKey);

    for (const pc of this.puzzle.pieces) {
      if (pc.snapped) continue;
      ctx.save();
      ctx.translate(pc.targetX, pc.targetY);
      this.drawPieceVisual(ctx, pc, puzzleSprite, true, false);
      ctx.restore();
    }

    const celebrateScale = this.celebrated ? 1 + Math.sin(this.time * 4) * 0.025 : 1;
    for (const pc of this.puzzle.pieces) {
      if (!pc.snapped) continue;
      const b = (1 + Math.sin(pc.snapBounce * Math.PI) * 0.12) * celebrateScale;
      ctx.save();
      ctx.translate(pc.x, pc.y);
      ctx.scale(b, b);
      this.drawPieceVisual(ctx, pc, puzzleSprite, false, false);
      ctx.restore();
    }

    for (const pc of this.puzzle.pieces) {
      if (pc.snapped || pc === this.draggingPiece) continue;
      ctx.save();
      ctx.translate(pc.x, pc.y);
      ctx.scale(this.puzzle.trayScale, this.puzzle.trayScale);
      this.drawPieceVisual(ctx, pc, puzzleSprite, false, true);
      ctx.restore();
    }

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
      const nextSpec = PUZZLE_SPECS[(this.puzzleIndex + 1) % PUZZLE_SPECS.length];
      drawEndDishButtons(
        ctx,
        this.time,
        (c, x, y, r) => {
          drawPuzzleIcon(c, x, y, r * 0.85);
        },
        nextSpec.spriteKey
      );
    }

    this.homeButton.render(ctx);
  }
}
