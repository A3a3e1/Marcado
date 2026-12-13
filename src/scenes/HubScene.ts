import { drawPizzaIcon } from '../dishes/pizza/pizzaRenderer';
import { audio } from '../engine/audio';
import { drawKitchenBackground } from '../engine/drawing';
import { IdleHint } from '../engine/hint';
import { PointerState } from '../engine/input';
import { ParticleSystem } from '../engine/particles';
import { Scene } from '../engine/scene';
import { getSprite, SpriteKey } from '../engine/sprites';
import { Viewport } from '../engine/viewport';
import { drawBalloonIcon } from '../games/balloons/BalloonPopScene';
import { drawVehicle } from '../games/carwash/carWashRenderer';
import { drawHideSeekIcon } from '../games/hideandseek/HideAndSeekScene';
import { drawMusicIcon } from '../games/music/MusicRoomScene';
import { drawPuzzleIcon } from '../games/puzzles/PuzzleScene';

export type MiniGameId =
  | 'kitchen'
  | 'carwash'
  | 'hideandseek'
  | 'balloons'
  | 'puzzles'
  | 'music';

interface GameCard {
  id: MiniGameId;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
  press: number;
}

export class HubScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onSelectGame: (game: MiniGameId) => void;

  private time = 0;
  private cards: GameCard[] = [];

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onSelectGame: (game: MiniGameId) => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onSelectGame = onSelectGame;
  }

  public enter(): void {
    this.time = 0;
    this.particles.clear();
    const specs: { id: MiniGameId; bg: string; border: string }[] = [
      { id: 'kitchen', bg: '#FFF8EC', border: '#FF7B54' },
      { id: 'carwash', bg: '#EFF8FF', border: '#42A5F5' },
      { id: 'hideandseek', bg: '#F1FAED', border: '#66BB6A' },
      { id: 'balloons', bg: '#F2FAFF', border: '#AB7BFF' },
      { id: 'puzzles', bg: '#FFF6EA', border: '#FFB300' },
      { id: 'music', bg: '#FDF2F8', border: '#EC4899' }
    ];
    const cols = [285, 640, 995];
    const rows = [225, 475];
    this.cards = specs.map((spec, idx) => ({
      id: spec.id,
      x: cols[idx % 3],
      y: rows[Math.floor(idx / 3)],
      w: 300,
      h: 215,
      bg: spec.bg,
      border: spec.border,
      press: 0
    }));
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: 285, y1: 225 });
  }

  public exit(): void {
    this.hint.setConfig(null);
  }

  public update(dt: number): void {
    this.time += dt;
    for (const c of this.cards) {
      if (c.press > 0) c.press = Math.max(0, c.press - dt * 5);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawKitchenBackground(ctx, this.viewport);
    drawHubBunting(ctx, this.time);

    for (let i = 0; i < this.cards.length; i++) {
      drawHubCard(ctx, this.cards[i], this.time, i);
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const card of this.cards) {
      if (
        p.x >= card.x - card.w * 0.5 &&
        p.x <= card.x + card.w * 0.5 &&
        p.y >= card.y - card.h * 0.5 &&
        p.y <= card.y + card.h * 0.5
      ) {
        card.press = 1;
        if (card.id === 'carwash') {
          audio.playHonk();
        } else {
          audio.playPop(1.15);
        }
        this.particles.burst(card.x, card.y, 18, ['#FFD166', card.border, '#66BB6A'], {
          shape: 'star',
          minSize: 8,
          maxSize: 16
        });
        this.onSelectGame(card.id);
        return;
      }
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}

function drawHubBunting(ctx: CanvasRenderingContext2D, time: number): void {
  const colors = ['#FF7B54', '#FFD166', '#66BB6A', '#4FC3F7', '#FF85A1'];
  ctx.save();
  ctx.strokeStyle = '#C9966B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-40, 24);
  ctx.quadraticCurveTo(640, 62, 1320, 24);
  ctx.stroke();

  const count = 13;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = -20 + t * 1320;
    const curveY = 24 + 38 * (1 - Math.pow(2 * t - 1, 2)) - 18;
    const sway = Math.sin(time * 2 + i * 0.6) * 0.06;

    ctx.save();
    ctx.translate(x, curveY + 12);
    ctx.rotate(sway);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(22, 0);
    ctx.lineTo(0, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawHubCard(ctx: CanvasRenderingContext2D, card: GameCard, time: number, idx: number): void {
  const bob = Math.sin(time * 2.4 + idx * 1.4) * 5;
  const scale = 1 - card.press * 0.06 + Math.sin(time * 2.4 + idx * 1.4) * 0.015;

  ctx.save();
  ctx.translate(card.x, card.y + bob);
  ctx.scale(scale, scale);

  // Drop shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.roundRect(-card.w * 0.5, -card.h * 0.5 + 12, card.w, card.h, 40);
  ctx.fill();

  // Card body
  ctx.fillStyle = card.bg;
  ctx.strokeStyle = card.border;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-card.w * 0.5, -card.h * 0.5, card.w, card.h, 40);
  ctx.fill();
  ctx.stroke();

  if (card.id === 'kitchen') {
    const pizzaSprite = getSprite('dish-pizza');
    if (pizzaSprite) {
      ctx.drawImage(pizzaSprite, -74, -92, 148, 148);
    } else {
      drawPizzaIcon(ctx, 0, -22, 68);
    }
    const teddySprite = getSprite('teddy-chef');
    if (teddySprite) {
      ctx.drawImage(teddySprite, -112, -96, 68, 68);
    }
  } else if (card.id === 'carwash') {
    drawVehicle(ctx, 'firetruck', 0, -14, 0.46, time, { cleanShine: true });
    for (const [bx, by, br] of [
      [-86, -60, 12],
      [82, -55, 14],
      [96, -22, 9]
    ]) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.strokeStyle = '#81D4FA';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by + Math.sin(time * 3 + bx) * 3, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    const hubSpriteMap: Partial<Record<MiniGameId, SpriteKey>> = {
      hideandseek: 'hub-hideandseek',
      balloons: 'hub-balloons',
      puzzles: 'hub-puzzles',
      music: 'hub-music'
    };
    const hubKey = hubSpriteMap[card.id];
    const hubSprite = hubKey ? getSprite(hubKey) : null;
    if (hubSprite) {
      ctx.drawImage(hubSprite, -70, -90, 140, 140);
    } else if (card.id === 'hideandseek') {
      drawHideSeekIcon(ctx, 0, -22, 66);
    } else if (card.id === 'balloons') {
      drawBalloonIcon(ctx, 0, -22, 66);
    } else if (card.id === 'puzzles') {
      drawPuzzleIcon(ctx, 0, -22, 66);
    } else {
      drawMusicIcon(ctx, 0, -22, 66);
    }
  }

  // Friendly green Play pill at bottom of card
  ctx.fillStyle = '#58B957';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-48, 56, 96, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-9, 65);
  ctx.lineTo(14, 74);
  ctx.lineTo(-9, 83);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
