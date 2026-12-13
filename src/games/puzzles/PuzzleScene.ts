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
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

type PuzzleId = 'rocket' | 'train' | 'house' | 'boat';

interface PuzzlePiece {
  id: string;
  targetX: number;
  targetY: number;
  trayX: number;
  trayY: number;
  x: number;
  y: number;
  snapped: boolean;
  flying: boolean;
  flyT: number;
  flyStartX: number;
  flyStartY: number;
  snapBounce: number;
  drawShape: (ctx: CanvasRenderingContext2D, ghost: boolean, animTime: number) => void;
}

interface PuzzleDefinition {
  id: PuzzleId;
  accent: string;
  boardCenterX: number;
  boardCenterY: number;
  pieces: PuzzlePiece[];
}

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

  // Left coral puzzle piece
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

  // Right sky-blue puzzle piece
  ctx.fillStyle = '#42A5F5';
  ctx.strokeStyle = '#1E75BA';
  ctx.beginPath();
  ctx.roundRect(2, -28, 36, 56, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(20, -28, 10, 0, Math.PI * 2);
  ctx.fill();

  // Gold knob accent
  ctx.fillStyle = '#FFD54F';
  ctx.beginPath();
  ctx.arc(-2, 0, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function buildRocketPuzzle(): PuzzleDefinition {
  return {
    id: 'rocket',
    accent: '#5C6BC0',
    boardCenterX: 865,
    boardCenterY: 350,
    pieces: [
      {
        id: 'fins',
        targetX: 865,
        targetY: 455,
        trayX: 255,
        trayY: 475,
        x: 255,
        y: 475,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FF5C5C';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#B92B27';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-78, 38);
          ctx.lineTo(-42, -36);
          ctx.lineTo(42, -36);
          ctx.lineTo(78, 38);
          ctx.lineTo(30, 22);
          ctx.lineTo(18, 44);
          ctx.lineTo(-18, 44);
          ctx.lineTo(-30, 22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      },
      {
        id: 'body',
        targetX: 865,
        targetY: 345,
        trayX: 255,
        trayY: 325,
        x: 255,
        y: 325,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FFFDF8';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#CFD8DC';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(-52, -74, 104, 148, 16);
          ctx.fill();
          ctx.stroke();
          // Porthole window
          ctx.fillStyle = ghost ? '#CBD5E3' : '#56CCF2';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#3B82F6';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(0, -10, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      },
      {
        id: 'nose',
        targetX: 865,
        targetY: 222,
        trayX: 255,
        trayY: 185,
        x: 255,
        y: 185,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FF5C5C';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#B92B27';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, -64);
          ctx.quadraticCurveTo(54, -10, 52, 48);
          ctx.lineTo(-52, 48);
          ctx.quadraticCurveTo(-54, -10, 0, -64);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    ]
  };
}

function buildTrainPuzzle(): PuzzleDefinition {
  return {
    id: 'train',
    accent: '#43A047',
    boardCenterX: 870,
    boardCenterY: 360,
    pieces: [
      {
        id: 'boiler',
        targetX: 785,
        targetY: 350,
        trayX: 190,
        trayY: 215,
        x: 190,
        y: 215,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#42A5F5';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#1E75BA';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(-84, -44, 168, 92, 22);
          ctx.fill();
          ctx.stroke();
          // Smokestack
          ctx.fillStyle = ghost ? '#CBD5E3' : '#FF7043';
          ctx.beginPath();
          ctx.roundRect(-64, -92, 34, 52, 8);
          ctx.fill();
          ctx.stroke();
        }
      },
      {
        id: 'cab',
        targetX: 955,
        targetY: 318,
        trayX: 350,
        trayY: 215,
        x: 350,
        y: 215,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FF5C5C';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#B92B27';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(-62, -74, 124, 152, 14);
          ctx.fill();
          ctx.stroke();
          // Roof
          ctx.fillStyle = ghost ? '#CBD5E3' : '#FFD54F';
          ctx.beginPath();
          ctx.roundRect(-72, -92, 144, 24, 10);
          ctx.fill();
          ctx.stroke();
          // Window
          ctx.fillStyle = ghost ? '#CBD5E3' : '#E3F2FD';
          ctx.beginPath();
          ctx.roundRect(-34, -44, 68, 52, 10);
          ctx.fill();
        }
      },
      {
        id: 'wheels-front',
        targetX: 770,
        targetY: 446,
        trayX: 190,
        trayY: 430,
        x: 190,
        y: 430,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          for (const wx of [-42, 42]) {
            ctx.fillStyle = ghost ? '#DDE4EE' : '#37474F';
            ctx.strokeStyle = ghost ? '#B4C1D4' : '#263238';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(wx, 0, 34, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = ghost ? '#CBD5E3' : '#FFD54F';
            ctx.beginPath();
            ctx.arc(wx, 0, 14, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
      {
        id: 'wheel-big',
        targetX: 955,
        targetY: 440,
        trayX: 350,
        trayY: 430,
        x: 350,
        y: 430,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#37474F';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#263238';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 48, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = ghost ? '#CBD5E3' : '#FF7043';
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    ]
  };
}

function buildHousePuzzle(): PuzzleDefinition {
  return {
    id: 'house',
    accent: '#FF8A65',
    boardCenterX: 865,
    boardCenterY: 355,
    pieces: [
      {
        id: 'wall',
        targetX: 865,
        targetY: 398,
        trayX: 255,
        trayY: 345,
        x: 255,
        y: 345,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FFE082';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#D99B16';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(-115, -72, 230, 148, 12);
          ctx.fill();
          ctx.stroke();
          // Window
          ctx.fillStyle = ghost ? '#CBD5E3' : '#81D4FA';
          ctx.beginPath();
          ctx.roundRect(-84, -36, 56, 56, 10);
          ctx.fill();
          ctx.stroke();
        }
      },
      {
        id: 'roof',
        targetX: 865,
        targetY: 255,
        trayX: 255,
        trayY: 190,
        x: 255,
        y: 190,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          // Chimney
          ctx.fillStyle = ghost ? '#CBD5E3' : '#8D6E63';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#5D4037';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(52, -72, 34, 58, 6);
          ctx.fill();
          ctx.stroke();
          // Roof triangle
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FF5C5C';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#B92B27';
          ctx.beginPath();
          ctx.moveTo(-142, 68);
          ctx.lineTo(0, -68);
          ctx.lineTo(142, 68);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      },
      {
        id: 'door',
        targetX: 912,
        targetY: 422,
        trayX: 255,
        trayY: 485,
        x: 255,
        y: 485,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#8D5524';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#5D3615';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(-34, -50, 68, 100, [32, 32, 8, 8]);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = ghost ? '#CBD5E3' : '#FFD54F';
          ctx.beginPath();
          ctx.arc(18, 6, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    ]
  };
}

function buildBoatPuzzle(): PuzzleDefinition {
  return {
    id: 'boat',
    accent: '#29B6F6',
    boardCenterX: 865,
    boardCenterY: 355,
    pieces: [
      {
        id: 'hull',
        targetX: 865,
        targetY: 438,
        trayX: 255,
        trayY: 482,
        x: 255,
        y: 482,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FF7043';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#C64119';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-142, -34);
          ctx.lineTo(142, -34);
          ctx.lineTo(104, 42);
          ctx.lineTo(-104, 42);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      },
      {
        id: 'main-sail',
        targetX: 830,
        targetY: 295,
        trayX: 240,
        trayY: 210,
        x: 240,
        y: 210,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FFFFFF';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#B0BEC5';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(40, -102);
          ctx.lineTo(40, 102);
          ctx.lineTo(-84, 102);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      },
      {
        id: 'jib-sail',
        targetX: 936,
        targetY: 312,
        trayX: 265,
        trayY: 350,
        x: 265,
        y: 350,
        snapped: false,
        flying: false,
        flyT: 0,
        flyStartX: 0,
        flyStartY: 0,
        snapBounce: 0,
        drawShape: (ctx, ghost) => {
          ctx.fillStyle = ghost ? '#DDE4EE' : '#FFD54F';
          ctx.strokeStyle = ghost ? '#B4C1D4' : '#E09F1F';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-46, -86);
          ctx.lineTo(64, 86);
          ctx.lineTo(-46, 86);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    ]
  };
}

const PUZZLE_BUILDERS = [
  buildRocketPuzzle,
  buildTrainPuzzle,
  buildHousePuzzle,
  buildBoatPuzzle
];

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
  private pointerDownX = 0;
  private pointerDownY = 0;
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
    this.puzzleIndex = index % PUZZLE_BUILDERS.length;
    this.puzzle = PUZZLE_BUILDERS[this.puzzleIndex]();
    this.draggingPiece = null;
    this.completeTimer = 0;
    this.celebrated = false;
    this.particles.clear();
    this.updateHintTarget();
  }

  public exit(): void {
    this.hint.setEnabled(false);
  }

  private updateHintTarget(): void {
    const next = this.puzzle.pieces.find((pc) => !pc.snapped && !pc.flying);
    if (!next) {
      this.hint.setEnabled(false);
      this.hint.setConfig(null);
      return;
    }
    this.hint.setEnabled(true);
    this.hint.setConfig({
      mode: 'drag',
      x1: next.trayX,
      y1: next.trayY,
      x2: next.targetX,
      y2: next.targetY
    });
  }

  private snapPiece(piece: PuzzlePiece): void {
    piece.snapped = true;
    piece.flying = false;
    piece.x = piece.targetX;
    piece.y = piece.targetY;
    piece.snapBounce = 1;
    audio.playPop(1.25);
    audio.playDing();
    this.particles.burst(
      piece.targetX,
      piece.targetY,
      20,
      ['#FFD54F', '#42A5F5', '#FF7043', '#66BB6A'],
      { shape: 'star', minSpeed: 80, maxSpeed: 240 }
    );
    this.updateHintTarget();
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.particles.update(dt);
    this.hint.update(dt);

    let allSnapped = true;
    for (const pc of this.puzzle.pieces) {
      if (pc.flying) {
        pc.flyT = Math.min(1, pc.flyT + dt * 3.1);
        const ease = 1 - Math.pow(1 - pc.flyT, 3);
        pc.x = pc.flyStartX + (pc.targetX - pc.flyStartX) * ease;
        pc.y = pc.flyStartY + (pc.targetY - pc.flyStartY) * ease;
        if (pc.flyT >= 1) {
          this.snapPiece(pc);
        }
      }
      if (!pc.snapped && pc !== this.draggingPiece && !pc.flying) {
        pc.x += (pc.trayX - pc.x) * Math.min(1, dt * 10);
        pc.y += (pc.trayY - pc.y) * Math.min(1, dt * 10);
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
        this.particles.confetti(this.puzzle.boardCenterX, 270, 68);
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

    // Grab loose piece
    for (let i = this.puzzle.pieces.length - 1; i >= 0; i--) {
      const pc = this.puzzle.pieces[i];
      if (pc.snapped || pc.flying) continue;
      const dx = p.x - pc.x;
      const dy = p.y - pc.y;
      if (dx * dx + dy * dy <= 95 * 95) {
        this.draggingPiece = pc;
        this.dragOffsetX = pc.x - p.x;
        this.dragOffsetY = pc.y - p.y;
        this.pointerDownX = p.x;
        this.pointerDownY = p.y;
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
    if (dx * dx + dy * dy <= 95 * 95) {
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

    const moveDist = Math.hypot(p.x - this.pointerDownX, p.y - this.pointerDownY);
    const targetDist = Math.hypot(pc.x - pc.targetX, pc.y - pc.targetY);

    if (targetDist <= 115) {
      this.snapPiece(pc);
      return;
    }

    // Single tap on a piece gently flies it straight into its matching slot
    if (moveDist < 18) {
      pc.flying = true;
      pc.flyT = 0;
      pc.flyStartX = pc.x;
      pc.flyStartY = pc.y;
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

    for (let i = 0; i < PUZZLE_BUILDERS.length; i++) {
      const dx = startX + i * 48;
      ctx.beginPath();
      ctx.arc(dx, y, i === this.puzzleIndex ? 14 : 10, 0, Math.PI * 2);
      ctx.fillStyle =
        i === this.puzzleIndex ? this.puzzle.accent : i < this.puzzleIndex ? '#66BB6A' : '#E0D6C8';
      ctx.fill();
    }
    ctx.restore();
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

    // Left tray for loose pieces (well above bottom 90px swipe bar)
    ctx.save();
    ctx.fillStyle = '#F7E7CF';
    ctx.strokeStyle = '#D4B48C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(80, 118, 370, 458, 32);
    ctx.fill();
    ctx.stroke();

    // Right wooden puzzle board
    ctx.fillStyle = '#E8C597';
    ctx.strokeStyle = '#C69760';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(515, 118, 695, 458, 36);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.roundRect(542, 144, 641, 406, 26);
    ctx.fill();
    ctx.restore();

    // Boat water ripples when completed
    if (this.puzzle.id === 'boat' && this.celebrated) {
      ctx.save();
      ctx.strokeStyle = '#4FC3F7';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const rx = 710 + i * 105 + Math.sin(this.time * 3 + i) * 14;
        ctx.beginPath();
        ctx.moveTo(rx - 30, 504);
        ctx.quadraticCurveTo(rx, 492, rx + 30, 504);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Target ghost silhouettes
    for (const pc of this.puzzle.pieces) {
      if (pc.snapped) continue;
      ctx.save();
      ctx.translate(pc.targetX, pc.targetY);
      pc.drawShape(ctx, true, this.time);
      ctx.restore();
    }

    // Highlight active target while dragging
    if (this.draggingPiece) {
      ctx.save();
      ctx.translate(this.draggingPiece.targetX, this.draggingPiece.targetY);
      ctx.strokeStyle = '#FFB300';
      ctx.lineWidth = 6;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 72 + Math.sin(this.time * 6) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Snapped pieces (animate gently when full puzzle is complete)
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
      ctx.moveTo(845, 495 + celebrateOffsetY);
      ctx.lineTo(885, 495 + celebrateOffsetY);
      ctx.lineTo(865, 542 + Math.sin(this.time * 24) * 12 + celebrateOffsetY);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const pc of this.puzzle.pieces) {
      if (!pc.snapped) continue;
      const b = 1 + Math.sin(pc.snapBounce * Math.PI) * 0.14;
      ctx.save();
      ctx.translate(pc.x, pc.y + celebrateOffsetY);
      ctx.scale(b, b);
      pc.drawShape(ctx, false, this.time);
      ctx.restore();
    }

    // Loose pieces in tray or flying
    for (const pc of this.puzzle.pieces) {
      if (pc.snapped || pc === this.draggingPiece) continue;
      const scale = pc.flying ? 0.92 : 0.68;
      ctx.save();
      ctx.translate(pc.x, pc.y);
      ctx.scale(scale, scale);
      pc.drawShape(ctx, false, this.time);
      ctx.restore();
    }

    // Dragged piece on top
    if (this.draggingPiece) {
      ctx.save();
      ctx.translate(this.draggingPiece.x, this.draggingPiece.y);
      ctx.scale(1.06, 1.06);
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      this.draggingPiece.drawShape(ctx, false, this.time);
      ctx.restore();
    }

    this.particles.render(ctx);

    if (this.celebrated) {
      drawEndDishButtons(ctx, this.time, (c, x, y, r) => {
        drawPuzzleIcon(c, x, y, r * 0.85);
      });
    }

    this.hint.render(ctx);
    this.homeButton.render(ctx);
  }
}
