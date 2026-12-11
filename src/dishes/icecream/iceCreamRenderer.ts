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

  // Ruffled bottom scoop skirt
  ctx.fillStyle = main;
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
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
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

  switch (type) {
    case 'syrup': {
      ctx.fillStyle = '#6D3B2E';
      ctx.strokeStyle = '#3E2723';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-16, -20, 32, 44, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.moveTo(-8, -20);
      ctx.lineTo(8, -20);
      ctx.lineTo(3, -36);
      ctx.lineTo(-3, -36);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'cherry': {
      ctx.strokeStyle = '#4CAF50';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(6, -24, 16, -28);
      ctx.stroke();
      ctx.fillStyle = '#D90429';
      ctx.strokeStyle = '#780000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 4, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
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
        ctx.fillStyle = cols[idx % cols.length];
        ctx.beginPath();
        ctx.roundRect(-8, -3, 16, 6, 3);
        ctx.fill();
        ctx.restore();
      });
      break;
    }
    case 'wafer': {
      ctx.rotate(0.35);
      ctx.fillStyle = '#E6A964';
      ctx.strokeStyle = '#8A5224';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-8, -32, 16, 64, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#6D3B2E';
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
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#F2B5D4';
      ctx.lineWidth = 3;
      for (const [mx, my] of [
        [-12, 4],
        [12, 6],
        [0, -10]
      ]) {
        ctx.beginPath();
        ctx.roundRect(mx - 10, my - 9, 20, 18, 6);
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
  eatenScoops = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  drawIceCreamContainer(ctx, state.coneType, 0, 75, 1);

  const visibleCount = Math.max(0, state.scoops.length - eatenScoops);
  let topScoopY = 42;
  for (let i = 0; i < visibleCount; i++) {
    const scoop = state.scoops[i];
    const bounce = scoop.bounce > 0 ? Math.sin(scoop.bounce * Math.PI * 3) * 0.14 * scoop.bounce : 0;
    const sy = 42 - i * 68;
    topScoopY = sy;
    const isTop = i === visibleCount - 1;
    ctx.save();
    ctx.translate(0, sy);
    ctx.scale(1 + bounce, 1 - bounce * 0.7);
    drawScoop(ctx, scoop.flavor, 0, 0, 68, isTop && state.hasSyrup);
    ctx.restore();
  }

  if (visibleCount > 0) {
    for (const t of state.toppings) {
      const b = t.bounce > 0 ? 1 + Math.sin(t.bounce * Math.PI * 4) * 0.25 * t.bounce : 1;
      drawIceToppingItem(ctx, t.type, t.nx * 48, topScoopY - 22 + t.ny * 26, 0.95 * b);
    }
  }

  ctx.restore();
}
