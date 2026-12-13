import { getSprite, SpriteKey } from '../../engine/sprites';
import { BurgerLayerType, BurgerState } from './burgerState';

export function drawBurgerIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r * 0.92;

  // Bottom bun
  ctx.fillStyle = '#E8A85C';
  ctx.strokeStyle = '#9C5C24';
  ctx.lineWidth = Math.max(2.5, r * 0.05);
  ctx.beginPath();
  ctx.roundRect(-s, s * 0.34, s * 2, s * 0.4, s * 0.24);
  ctx.fill();
  ctx.stroke();

  // Patty
  ctx.fillStyle = '#7A3E24';
  ctx.beginPath();
  ctx.roundRect(-s * 1.05, s * 0.06, s * 2.1, s * 0.32, s * 0.16);
  ctx.fill();
  ctx.stroke();

  // Melted cheese
  ctx.fillStyle = '#FFD15C';
  ctx.beginPath();
  ctx.moveTo(-s * 0.96, s * 0.08);
  ctx.lineTo(s * 0.96, s * 0.08);
  ctx.lineTo(s * 0.52, s * 0.28);
  ctx.lineTo(0, s * 0.16);
  ctx.lineTo(-s * 0.5, s * 0.32);
  ctx.closePath();
  ctx.fill();

  // Lettuce
  ctx.fillStyle = '#70C152';
  ctx.beginPath();
  ctx.roundRect(-s * 1.06, -s * 0.14, s * 2.12, s * 0.22, s * 0.11);
  ctx.fill();

  // Top sesame bun
  ctx.fillStyle = '#F2B56B';
  ctx.beginPath();
  ctx.arc(0, -s * 0.12, s, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sesame seeds
  ctx.fillStyle = '#FFF7DF';
  for (const [sx, sy, rot] of [
    [-0.42, -0.52, -0.3],
    [0, -0.68, 0.1],
    [0.42, -0.5, 0.35]
  ]) {
    ctx.save();
    ctx.translate(sx * s, sy * s);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.1, s * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawBurgerIngredientWhole(
  ctx: CanvasRenderingContext2D,
  id: 'tomato' | 'lettuce' | 'cheese' | 'pickle',
  x: number,
  y: number,
  scale = 1
): void {
  const spriteMap: Record<'tomato' | 'lettuce' | 'cheese' | 'pickle', SpriteKey> = {
    tomato: 'ing-tomato',
    lettuce: 'ing-lettuce',
    cheese: 'ing-cheese',
    pickle: 'ing-pickle'
  };
  const sprite = getSprite(spriteMap[id]);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (sprite) {
    ctx.drawImage(sprite, -45, -45, 90, 90);
    ctx.restore();
    return;
  }

  switch (id) {
    case 'tomato': {
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#9E231B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 4, 42, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.ellipse(0, -28, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lettuce': {
      ctx.fillStyle = '#6BCB54';
      ctx.strokeStyle = '#2E7D32';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 40 : 32;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'cheese': {
      ctx.fillStyle = '#FFD15C';
      ctx.strokeStyle = '#C98A1C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-38, -28, 76, 56, 8);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'pickle': {
      ctx.fillStyle = '#58A540';
      ctx.strokeStyle = '#2D611E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 18, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#387A26';
      ctx.beginPath();
      ctx.arc(-18, -3, 3.5, 0, Math.PI * 2);
      ctx.arc(6, 4, 3.5, 0, Math.PI * 2);
      ctx.arc(24, -4, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function drawBurgerIngredientSlice(
  ctx: CanvasRenderingContext2D,
  id: BurgerLayerType,
  x: number,
  y: number,
  scale = 1,
  rot = 0,
  inStack = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  if (id !== 'sauce') {
    const spriteMap: Record<Exclude<BurgerLayerType, 'sauce'>, SpriteKey> = {
      patty: 'ing-patty',
      cheese: 'ing-cheese',
      tomato: 'ing-tomato-slice',
      lettuce: 'ing-lettuce',
      pickle: 'ing-pickle'
    };
    const sprite = getSprite(spriteMap[id]);
    if (sprite) {
      if (inStack) {
        // Side-stacked aspect on the burger tower
        const w = id === 'lettuce' ? 92 : 84;
        const h = id === 'patty' ? 42 : id === 'lettuce' ? 38 : 30;
        ctx.drawImage(sprite, -w * 0.5, -h * 0.5, w, h);
      } else {
        const size = id === 'patty' ? 84 : 74;
        ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
      }
      ctx.restore();
      return;
    }
  }

  switch (id) {
    case 'patty': {
      ctx.fillStyle = '#7A3E24';
      ctx.strokeStyle = '#4A2212';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-42, -13, 84, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#431D0E';
      ctx.lineWidth = 3;
      for (const sx of [-20, 0, 20]) {
        ctx.beginPath();
        ctx.moveTo(sx - 6, -8);
        ctx.lineTo(sx + 6, 8);
        ctx.stroke();
      }
      break;
    }
    case 'cheese': {
      ctx.fillStyle = '#FFD15C';
      ctx.strokeStyle = '#D99B1E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-38, -8);
      ctx.lineTo(38, -8);
      ctx.lineTo(32, 8);
      ctx.lineTo(12, 16);
      ctx.lineTo(-4, 6);
      ctx.lineTo(-22, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'tomato': {
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#B8281E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-36, -9, 72, 18, 9);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'lettuce': {
      ctx.fillStyle = '#6BCB54';
      ctx.strokeStyle = '#2E7D32';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      for (let i = -3; i <= 3; i++) {
        ctx.quadraticCurveTo(i * 12, i % 2 === 0 ? -16 : 12, (i + 1) * 11, 0);
      }
      ctx.quadraticCurveTo(0, 14, -42, 0);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'pickle': {
      ctx.fillStyle = '#62B249';
      ctx.strokeStyle = '#2D611E';
      ctx.lineWidth = 2.5;
      for (const ox of [-18, 18]) {
        ctx.beginPath();
        ctx.ellipse(ox, 0, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'sauce': {
      if (inStack) {
        // Glossy wavy ketchup ribbon on burger
        ctx.fillStyle = '#E63946';
        ctx.strokeStyle = '#9E1F29';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-36, 2);
        ctx.bezierCurveTo(-22, -9, -10, 9, 4, -5);
        ctx.bezierCurveTo(18, -11, 26, 8, 36, 0);
        ctx.lineTo(36, 7);
        ctx.bezierCurveTo(24, 14, 16, -2, 4, 4);
        ctx.bezierCurveTo(-10, 16, -22, 0, -36, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const ketchupSprite = getSprite('ing-ketchup');
        if (ketchupSprite) {
          ctx.drawImage(ketchupSprite, -28, -32, 56, 56);
          break;
        }
        // Cute shaded red ketchup squeeze bottle in bowl
        ctx.fillStyle = '#B71C1C';
        ctx.beginPath();
        ctx.moveTo(-6, -20);
        ctx.lineTo(6, -20);
        ctx.lineTo(2, -33);
        ctx.lineTo(-2, -33);
        ctx.closePath();
        ctx.fill();

        const bGrad = ctx.createLinearGradient(-16, 0, 16, 0);
        bGrad.addColorStop(0, '#D32F2F');
        bGrad.addColorStop(0.35, '#FF5252');
        bGrad.addColorStop(1, '#B71C1C');
        ctx.fillStyle = bGrad;
        ctx.strokeStyle = '#7F0000';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-16, -20, 32, 46, 10);
        ctx.fill();
        ctx.stroke();

        // White label emblem with tiny tomato
        ctx.fillStyle = '#FFF8F0';
        ctx.beginPath();
        ctx.roundRect(-11, -8, 22, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#E53935';
        ctx.beginPath();
        ctx.arc(0, 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(-3, -4, 6, 3);
      }
      break;
    }
  }

  ctx.restore();
}

export function drawBurgerStack(
  ctx: CanvasRenderingContext2D,
  state: BurgerState,
  cx: number,
  cy: number,
  scale: number,
  options?: { showTopBun?: boolean; topBunOffsetY?: number; bitesTaken?: number }
): void {
  const showTop = options?.showTopBun ?? false;
  const topOffset = options?.topBunOffsetY ?? 0;
  const bites = options?.bitesTaken ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Scalloped bite clipping for EatStep (bites 0..9)
  if (bites > 0) {
    ctx.beginPath();
    const leftClip = -200 + bites * 36;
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

  // Bottom bun
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 42, 148, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E8A85C';
  ctx.strokeStyle = '#9C5C24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-142, -8, 284, 54, [14, 14, 34, 34]);
  ctx.fill();
  ctx.stroke();

  let currentY = -18;
  for (const layer of state.layers) {
    const bounce = layer.bounce > 0 ? Math.sin(layer.bounce * Math.PI * 3) * 0.16 * layer.bounce : 0;
    const layerHeight = layer.type === 'patty' ? 30 : layer.type === 'sauce' ? 12 : 20;
    ctx.save();
    ctx.translate(0, currentY);
    ctx.scale(3.1 * (1 + bounce), 3.1 * (1 - bounce * 0.6));
    drawBurgerIngredientSlice(ctx, layer.type, 0, 0, 1, 0, true);
    ctx.restore();
    currentY -= layerHeight;
  }

  if (showTop) {
    ctx.save();
    ctx.translate(0, currentY + 8 + topOffset);

    ctx.fillStyle = '#F2B56B';
    ctx.strokeStyle = '#9C5C24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 144, Math.PI, 0);
    ctx.quadraticCurveTo(144, 18, 0, 18);
    ctx.quadraticCurveTo(-144, 18, -144, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Highlight
    ctx.fillStyle = 'rgba(255, 245, 220, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-45, -72, 46, 20, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Sesame seeds
    ctx.fillStyle = '#FFF8E1';
    for (const [sx, sy, rot] of [
      [-68, -58, -0.3],
      [-22, -88, 0.15],
      [28, -84, -0.2],
      [74, -52, 0.4],
      [0, -45, 0.05]
    ]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.restore();
}
