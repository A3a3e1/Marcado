import { getSprite, SpriteKey } from '../../engine/sprites';
import { SandwichLayerType, SandwichState } from './sandwichState';

const LAYER_SPRITES: Record<SandwichLayerType, SpriteKey> = {
  cheese: 'ing-cheese',
  pepperoni: 'ing-pepperoni',
  tomato: 'ing-tomato-slice',
  lettuce: 'ing-lettuce',
  pickle: 'ing-pickle',
  olive: 'ing-olive'
};

export function drawToastSlice(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  toastedRatio = 1
): void {
  ctx.save();
  ctx.translate(x, y);

  // Crust
  const crustGrad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  crustGrad.addColorStop(0, toastedRatio > 0.5 ? '#C47A38' : '#E5B278');
  crustGrad.addColorStop(1, toastedRatio > 0.5 ? '#8D4E1D' : '#C48A4D');
  ctx.fillStyle = crustGrad;
  ctx.strokeStyle = '#6E3B14';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 22);
  ctx.fill();
  ctx.stroke();

  // Inner crumb
  const innerGrad = ctx.createRadialGradient(-w * 0.15, -h * 0.15, 10, 0, 0, w * 0.6);
  innerGrad.addColorStop(0, toastedRatio > 0.5 ? '#F5CC8A' : '#FFF7E0');
  innerGrad.addColorStop(1, toastedRatio > 0.5 ? '#DFA05A' : '#F4DFB6');
  ctx.fillStyle = innerGrad;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5 + 10, -h * 0.5 + 10, w - 20, h - 20, 14);
  ctx.fill();

  ctx.restore();
}

export function drawSandwichIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r * 0.92;

  // Bottom toast slice
  ctx.fillStyle = '#D9934C';
  ctx.strokeStyle = '#7A441A';
  ctx.lineWidth = Math.max(2.5, r * 0.045);
  ctx.beginPath();
  ctx.roundRect(-s * 0.95, s * 0.28, s * 1.9, s * 0.32, s * 0.14);
  ctx.fill();
  ctx.stroke();

  // Realistic filling layers from AI sprites
  const lettuce = getSprite('ing-lettuce');
  const cheese = getSprite('ing-cheese');
  const tomato = getSprite('ing-tomato-slice');
  const pep = getSprite('ing-pepperoni');

  if (lettuce) ctx.drawImage(lettuce, -s * 0.9, -s * 0.05, s * 1.8, s * 0.45);
  if (tomato) ctx.drawImage(tomato, -s * 0.72, -s * 0.18, s * 0.85, s * 0.42);
  if (pep) ctx.drawImage(pep, -s * 0.05, -s * 0.18, s * 0.8, s * 0.42);
  if (cheese) ctx.drawImage(cheese, -s * 0.65, -s * 0.34, s * 1.3, s * 0.44);

  // Top toast slice
  ctx.fillStyle = '#E8A85C';
  ctx.beginPath();
  ctx.roundRect(-s * 0.95, -s * 0.58, s * 1.9, s * 0.34, s * 0.16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8D49A';
  ctx.beginPath();
  ctx.roundRect(-s * 0.84, -s * 0.51, s * 1.68, s * 0.2, s * 0.1);
  ctx.fill();

  ctx.restore();
}

export function drawSandwichLayer(
  ctx: CanvasRenderingContext2D,
  type: SandwichLayerType,
  x: number,
  y: number,
  scale = 1,
  inStack = false
): void {
  const sprite = getSprite(LAYER_SPRITES[type]);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (sprite) {
    if (inStack) {
      const w = type === 'lettuce' ? 90 : 82;
      const h = type === 'lettuce' ? 38 : 30;
      ctx.drawImage(sprite, -w * 0.5, -h * 0.5, w, h);
    } else {
      const size = type === 'olive' ? 68 : 78;
      ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
    }
  } else {
    ctx.fillStyle = '#FFD15C';
    ctx.beginPath();
    ctx.roundRect(-36, -12, 72, 24, 8);
    ctx.fill();
  }

  ctx.restore();
}

export function drawSandwichStack(
  ctx: CanvasRenderingContext2D,
  state: SandwichState,
  cx: number,
  cy: number,
  scale: number,
  options?: { showTopToast?: boolean; topToastOffsetY?: number; bitesTaken?: number }
): void {
  const showTop = options?.showTopToast ?? false;
  const topOffset = options?.topToastOffsetY ?? 0;
  const bites = options?.bitesTaken ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // 10-bite scalloped clipping
  if (bites > 0) {
    ctx.beginPath();
    const leftClip = -210 + bites * 38;
    ctx.moveTo(leftClip, -360);
    ctx.lineTo(220, -360);
    ctx.lineTo(220, 120);
    ctx.lineTo(leftClip, 120);
    for (let y = 110; y >= -340; y -= 56) {
      ctx.quadraticCurveTo(leftClip + 28, y - 28, leftClip, y - 56);
    }
    ctx.closePath();
    ctx.clip();
  }

  // Bottom toast slice
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 40, 152, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#D9934C';
  ctx.strokeStyle = '#7A441A';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-146, -10, 292, 50, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F7D294';
  ctx.beginPath();
  ctx.roundRect(-134, -4, 268, 34, 12);
  ctx.fill();

  let currentY = -18;
  for (const layer of state.layers) {
    const bounce = layer.bounce > 0 ? Math.sin(layer.bounce * Math.PI * 3) * 0.16 * layer.bounce : 0;
    ctx.save();
    ctx.translate(0, currentY);
    ctx.scale(3.0 * (1 + bounce), 3.0 * (1 - bounce * 0.6));
    drawSandwichLayer(ctx, layer.type, 0, 0, 1, true);
    ctx.restore();
    currentY -= 22;
  }

  if (showTop) {
    ctx.save();
    ctx.translate(0, currentY - 6 + topOffset);

    ctx.fillStyle = '#E8A85C';
    ctx.strokeStyle = '#7A441A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-146, -24, 292, 48, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FAE0AE';
    ctx.beginPath();
    ctx.roundRect(-132, -16, 264, 28, 12);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
