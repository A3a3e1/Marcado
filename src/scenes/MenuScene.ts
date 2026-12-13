import { drawBorschtIcon } from '../dishes/borscht/borschtRenderer';
import { drawBurgerIcon } from '../dishes/burger/burgerRenderer';
import { drawCakeIcon } from '../dishes/cake/cakeRenderer';
import { drawIceCreamIcon } from '../dishes/icecream/iceCreamRenderer';
import { drawPancakeIcon } from '../dishes/pancakes/pancakeRenderer';
import { drawPizzaIcon } from '../dishes/pizza/pizzaRenderer';
import { audio } from '../engine/audio';
import { drawKitchenBackground } from '../engine/drawing';
import { IdleHint } from '../engine/hint';
import { PointerState } from '../engine/input';
import { ParticleSystem } from '../engine/particles';
import { Scene } from '../engine/scene';
import { getSprite, SpriteKey } from '../engine/sprites';
import { Viewport } from '../engine/viewport';

export type DishId = 'pizza' | 'burger' | 'cake' | 'icecream' | 'borscht' | 'pancakes';

interface DishCard {
  id: DishId;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
  press: number;
}

export class MenuScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onSelectDish: (dish: DishId) => void;

  private time = 0;
  private cards: DishCard[] = [];

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onSelectDish: (dish: DishId) => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onSelectDish = onSelectDish;
  }

  public enter(): void {
    this.time = 0;
    this.particles.clear();

    const cols = [285, 640, 995];
    const rows = [240, 490];
    const cardW = 300;
    const cardH = 220;

    this.cards = [
      { id: 'pizza', x: cols[0], y: rows[0], w: cardW, h: cardH, bg: '#FFF8EC', border: '#FF7B54', press: 0 },
      { id: 'burger', x: cols[1], y: rows[0], w: cardW, h: cardH, bg: '#FFF5E6', border: '#E89B4B', press: 0 },
      { id: 'cake', x: cols[2], y: rows[0], w: cardW, h: cardH, bg: '#FFF0F6', border: '#F472B6', press: 0 },
      { id: 'icecream', x: cols[0], y: rows[1], w: cardW, h: cardH, bg: '#EFFBFF', border: '#4FC3F7', press: 0 },
      { id: 'borscht', x: cols[1], y: rows[1], w: cardW, h: cardH, bg: '#FFF2F2', border: '#E55353', press: 0 },
      { id: 'pancakes', x: cols[2], y: rows[1], w: cardW, h: cardH, bg: '#FFFBEB', border: '#F59E0B', press: 0 }
    ];

    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: cols[0], y1: rows[0] + 15 });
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
    drawBunting(ctx, this.time);

    for (let i = 0; i < this.cards.length; i++) {
      drawDishCard(ctx, this.cards[i], this.time, i);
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
        audio.playPop(1.15);
        this.particles.burst(card.x, card.y, 16, ['#FFD166', card.border, '#66BB6A'], {
          shape: 'star',
          minSize: 8,
          maxSize: 16
        });
        this.onSelectDish(card.id);
        return;
      }
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}

function drawBunting(ctx: CanvasRenderingContext2D, time: number): void {
  const colors = ['#FF7B54', '#FFD166', '#66BB6A', '#4FC3F7', '#FF85A1'];
  ctx.save();
  ctx.strokeStyle = '#C9966B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-40, 22);
  ctx.quadraticCurveTo(640, 58, 1320, 22);
  ctx.stroke();

  const count = 13;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = -20 + t * 1320;
    const curveY = 22 + 36 * (1 - Math.pow(2 * t - 1, 2)) - 18;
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

function drawDishCard(ctx: CanvasRenderingContext2D, card: DishCard, time: number, idx: number): void {
  const bob = Math.sin(time * 2.4 + idx * 0.9) * 4;
  const scale = 1 - card.press * 0.06 + Math.sin(time * 2.4 + idx * 0.9) * 0.012;

  ctx.save();
  ctx.translate(card.x, card.y + bob);
  ctx.scale(scale, scale);

  // Soft shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
  ctx.beginPath();
  ctx.roundRect(-card.w * 0.5, -card.h * 0.5 + 11, card.w, card.h, 36);
  ctx.fill();

  // Card body
  ctx.fillStyle = card.bg;
  ctx.strokeStyle = card.border;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-card.w * 0.5, -card.h * 0.5, card.w, card.h, 36);
  ctx.fill();
  ctx.stroke();

  const spriteMap: Record<DishId, SpriteKey> = {
    pizza: 'dish-pizza',
    burger: 'dish-burger',
    cake: 'dish-cake',
    icecream: 'dish-icecream',
    borscht: 'dish-borscht',
    pancakes: 'dish-pancakes'
  };

  const sprite = getSprite(spriteMap[card.id]);
  if (sprite) {
    ctx.drawImage(sprite, -88, -94, 176, 176);
  } else {
    switch (card.id) {
      case 'pizza':
        drawPizzaIcon(ctx, 0, -6, 76);
        break;
      case 'burger':
        drawBurgerIcon(ctx, 0, -4, 72);
        break;
      case 'cake':
        drawCakeIcon(ctx, 0, 6, 70);
        break;
      case 'icecream':
        drawIceCreamIcon(ctx, 0, 6, 70);
        break;
      case 'borscht':
        drawBorschtIcon(ctx, 0, -6, 76);
        break;
      case 'pancakes':
        drawPancakeIcon(ctx, 0, 2, 72);
        break;
    }
  }

  // Cute small green play pill badge at bottom-right corner
  ctx.fillStyle = '#58B957';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(card.w * 0.5 - 32, card.h * 0.5 - 30, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(card.w * 0.5 - 37, card.h * 0.5 - 38);
  ctx.lineTo(card.w * 0.5 - 23, card.h * 0.5 - 30);
  ctx.lineTo(card.w * 0.5 - 37, card.h * 0.5 - 22);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
