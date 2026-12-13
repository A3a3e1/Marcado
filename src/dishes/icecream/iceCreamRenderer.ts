import { getSprite, SpriteKey } from '../../engine/sprites';
import {
  ConeType,
  getScoopColors,
  IceCreamState,
  IceToppingType,
  ScoopFlavor
} from './iceCreamState';

export function drawIceCreamIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r * 0.92;

  ctx.fillStyle = '#E6A964';
  ctx.strokeStyle = '#9C5C24';
  ctx.lineWidth = Math.max(2.5, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s * 0.56, -s * 0.04);
  ctx.lineTo(s * 0.56, -s * 0.04);
  ctx.lineTo(0, s * 0.96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF8FAB';
  ctx.beginPath();
  ctx.arc(-s * 0.25, -s * 0.22, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8CE0B8';
  ctx.beginPath();
  ctx.arc(s * 0.25, -s * 0.22, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF5CC';
  ctx.beginPath();
  ctx.arc(0, -s * 0.54, s * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawIceCreamContainer(
  ctx: CanvasRenderingContext2D,
  coneType: ConeType,
  x: number,
  y: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (coneType === 'cup') {
    ctx.fillStyle = '#FFCAD4';
    ctx.strokeStyle = '#D87A90';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-88, -10);
    ctx.lineTo(88, -10);
    ctx.lineTo(64, 118);
    ctx.lineTo(-64, 118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-96, -24, 192, 26, 13);
    ctx.fill();
    ctx.stroke();

    // Cute polka dots
    ctx.fillStyle = '#FFFFFF';
    for (const [dx, dy] of [
      [-38, 35],
      [0, 52],
      [38, 35],
      [-22, 84],
      [24, 84]
    ]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Waffle cone
    ctx.fillStyle = '#E6A964';
    ctx.strokeStyle = '#9C5C24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-78, -12);
    ctx.lineTo(78, -12);
    ctx.lineTo(0, 175);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Waffle grid
    ctx.strokeStyle = 'rgba(156, 92, 36, 0.35)';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 22, -6);
      ctx.lineTo(i * 6, 120 - Math.abs(i) * 20);
      ctx.stroke();
    }

    if (coneType === 'choco') {
      ctx.fillStyle = '#5D3A2E';
      ctx.beginPath();
      ctx.moveTo(-78, -12);
      ctx.lineTo(78, -12);
      ctx.lineTo(54, 42);
      ctx.quadraticCurveTo(25, 22, 0, 54);
      ctx.quadraticCurveTo(-25, 22, -54, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawScoop(
  ctx: CanvasRenderingContext2D,
  flavor: ScoopFlavor,
  x: number,
  y: number,
  r: number,
  hasSyrup = false
): void {
  const { main, shade } = getScoopColors(flavor);
  ctx.save();
  ctx.translate(x, y);

  // Ruffled bottom scoop skirt with 3D radial shading
  const scoopGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
  scoopGrad.addColorStop(0, '#FFFFFF');
  scoopGrad.addColorStop(0.25, main);
  scoopGrad.addColorStop(1, shade);
  ctx.fillStyle = scoopGrad;
  ctx.strokeStyle = shade;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0);
  for (let i = 3; i >= -3; i--) {
    ctx.arc((i / 3) * (r * 0.72), r * 0.28, r * 0.24, 0, Math.PI, false);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glossy highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.24, r * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fill();

  if (hasSyrup) {
    ctx.fillStyle = '#6D3B2E';
    ctx.beginPath();
    ctx.arc(0, -r * 0.12, r * 0.74, Math.PI * 1.1, -0.1);
    ctx.quadraticCurveTo(r * 0.55, r * 0.35, r * 0.32, r * 0.1);
    ctx.quadraticCurveTo(0, r * 0.5, -r * 0.25, r * 0.15);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.38, -r * 0.68, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawIceToppingItem(
  ctx: CanvasRenderingContext2D,
  type: IceToppingType,
  x: number,
  y: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const iceSpriteMap: Partial<Record<IceToppingType, SpriteKey>> = {
    cherry: 'ing-cherry',
    sprinkles: 'ing-sprinkles',
    wafer: 'ing-wafer',
    marshmallow: 'ing-marshmallow'
  };
  const spriteKey = iceSpriteMap[type];
  const toppingSprite = spriteKey ? getSprite(spriteKey) : null;
  if (toppingSprite) {
    const size = type === 'wafer' ? 58 : 48;
    ctx.drawImage(toppingSprite, -size * 0.5, -size * 0.5, size, size);
    ctx.restore();
    return;
  }

  switch (type) {
    case 'syrup': {
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-7, -19);
      ctx.lineTo(7, -19);
      ctx.lineTo(3, -35);
      ctx.lineTo(-3, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const bGrad = ctx.createLinearGradient(-16, 0, 16, 0);
      bGrad.addColorStop(0, '#5D3227');
      bGrad.addColorStop(0.35, '#8D5547');
      bGrad.addColorStop(1, '#4A251B');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = '#3E2723';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-16, -20, 32, 44, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF8F0';
      ctx.beginPath();
      ctx.roundRect(-10, -7, 20, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#6D3B2E';
      ctx.beginPath();
      ctx.arc(0, 2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cherry': {
      ctx.strokeStyle = '#4CAF50';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(6, -24, 16, -28);
      ctx.stroke();
      const cGrad = ctx.createRadialGradient(-5, -1, 2, 0, 4, 16);
      cGrad.addColorStop(0, '#FF4D6D');
      cGrad.addColorStop(0.55, '#D90429');
      cGrad.addColorStop(1, '#800F2F');
      ctx.fillStyle = cGrad;
      ctx.strokeStyle = '#6B0018';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 4, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-5, -2, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sprinkles': {
      const cols = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#C77DFF'];
      [
        [-14, -6, 0.4],
        [12, -8, -0.5],
        [-2, 8, 0.2],
        [14, 9, 0.7]
      ].forEach(([px, py, a], idx) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
        ctx.beginPath();
        ctx.roundRect(-8, -1, 16, 6, 3);
        ctx.fill();
        ctx.fillStyle = cols[idx % cols.length];
        ctx.beginPath();
        ctx.roundRect(-8, -3, 16, 6, 3);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.roundRect(-6, -2.5, 11, 2, 1);
        ctx.fill();
        ctx.restore();
      });
      break;
    }
    case 'wafer': {
      ctx.rotate(0.35);
      const wGrad = ctx.createLinearGradient(-8, 0, 8, 0);
      wGrad.addColorStop(0, '#D9934C');
      wGrad.addColorStop(0.4, '#F5C487');
      wGrad.addColorStop(1, '#B87230');
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = '#7A441A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-8, -32, 16, 64, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#5D3227';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(6, -10);
      ctx.moveTo(-6, 4);
      ctx.lineTo(6, 12);
      ctx.stroke();
      break;
    }
    case 'marshmallow': {
      for (const [mx, my, col] of [
        [-12, 5, '#FFFFFF'],
        [12, 6, '#FFE5EC'],
        [0, -10, '#FFF8E7']
      ] as const) {
        const mGrad = ctx.createRadialGradient(mx - 3, my - 4, 2, mx, my, 12);
        mGrad.addColorStop(0, '#FFFFFF');
        mGrad.addColorStop(1, col === '#FFFFFF' ? '#F3E5F5' : col);
        ctx.fillStyle = mGrad;
        ctx.strokeStyle = '#E6A8C4';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(mx - 10, my - 9, 20, 18, 7);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
  }

  ctx.restore();
}

export function drawFullIceCream(
  ctx: CanvasRenderingContext2D,
  state: IceCreamState,
  cx: number,
  cy: number,
  scale = 1,
  eatenScoops = 0,
  topScoopBites = 0,
  coneBites = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Cone / cup with progressive bite clip from top down
  ctx.save();
  if (coneBites > 0) {
    const clipTop = -30 + coneBites * 68;
    ctx.beginPath();
    ctx.rect(-140, clipTop, 280, 260);
    ctx.clip();
  }
  drawIceCreamContainer(ctx, state.coneType, 0, 75, 1);
  ctx.restore();

  const visibleCount = Math.max(0, state.scoops.length - eatenScoops);
  let topScoopY = 42;
  for (let i = 0; i < visibleCount; i++) {
    const scoop = state.scoops[i];
    const bounce = scoop.bounce > 0 ? Math.sin(scoop.bounce * Math.PI * 3) * 0.14 * scoop.bounce : 0;
    const sy = 42 - i * 68;
    topScoopY = sy;
    const isTop = i === visibleCount - 1;
    const biteShrink = isTop ? 1 - topScoopBites * 0.24 : 1;
    ctx.save();
    ctx.translate(0, sy + (isTop ? topScoopBites * 14 : 0));
    ctx.scale((1 + bounce) * biteShrink, (1 - bounce * 0.7) * biteShrink);
    drawScoop(ctx, scoop.flavor, 0, 0, 68, isTop && state.hasSyrup);
    ctx.restore();
  }

  if (visibleCount > 0 && topScoopBites < 2) {
    for (const t of state.toppings) {
      const b = t.bounce > 0 ? 1 + Math.sin(t.bounce * Math.PI * 4) * 0.25 * t.bounce : 1;
      drawIceToppingItem(ctx, t.type, t.nx * 48, topScoopY - 22 + t.ny * 26, 0.95 * b);
    }
  }

  ctx.restore();
}
