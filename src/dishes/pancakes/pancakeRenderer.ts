import { PancakeState, PancakeToppingType } from './pancakeState';

export function drawPancakeIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r * 0.92;

  for (let i = 0; i < 3; i++) {
    const py = s * 0.42 - i * s * 0.28;
    ctx.fillStyle = '#E6A15C';
    ctx.strokeStyle = '#9C5C24';
    ctx.lineWidth = Math.max(2.5, r * 0.045);
    ctx.beginPath();
    ctx.ellipse(0, py, s * 0.88, s * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F5C47B';
    ctx.beginPath();
    ctx.ellipse(0, py - s * 0.04, s * 0.8, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Syrup drip
  ctx.fillStyle = '#C96A1B';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.18, s * 0.48, s * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Butter pat
  ctx.fillStyle = '#FFE066';
  ctx.strokeStyle = '#D99B1E';
  ctx.beginPath();
  ctx.roundRect(-s * 0.2, -s * 0.34, s * 0.4, s * 0.22, s * 0.06);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawPancakeToppingItem(
  ctx: CanvasRenderingContext2D,
  type: PancakeToppingType,
  x: number,
  y: number,
  scale = 1,
  rot = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  switch (type) {
    case 'syrup': {
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-16, -20, 32, 44, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(0, 2, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'butter': {
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#D99B1E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-22, -14, 44, 28, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'strawberry': {
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#9E231B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.quadraticCurveTo(20, 2, 15, -13);
      ctx.quadraticCurveTo(0, -20, -15, -13);
      ctx.quadraticCurveTo(-20, 2, 0, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.ellipse(0, -14, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'blueberry': {
      ctx.fillStyle = '#3B5BDB';
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 2.5;
      for (const [bx, by] of [
        [-10, 4],
        [10, 5],
        [0, -9]
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'banana': {
      ctx.fillStyle = '#FFF3B0';
      ctx.strokeStyle = '#E09F3E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E09F3E';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function drawPancakeStack(
  ctx: CanvasRenderingContext2D,
  state: PancakeState,
  cx: number,
  cy: number,
  scale = 1,
  options?: { countOverride?: number; bitesTaken?: number }
): void {
  const count = options?.countOverride ?? state.pancakesCooked;
  const bites = options?.bitesTaken ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Plate
  ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 52, 210, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFD166';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 38, 205, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (bites > 0) {
    ctx.beginPath();
    const leftClip = -210 + bites * 76;
    ctx.moveTo(leftClip, -280);
    ctx.lineTo(220, -280);
    ctx.lineTo(220, 110);
    ctx.lineTo(leftClip, 110);
    for (let y = 100; y >= -260; y -= 55) {
      ctx.quadraticCurveTo(leftClip + 28, y - 27, leftClip, y - 55);
    }
    ctx.closePath();
    ctx.clip();
  }

  let topY = 20;
  for (let i = 0; i < count; i++) {
    const py = 20 - i * 38;
    topY = py;
    ctx.fillStyle = '#D98A3C';
    ctx.strokeStyle = '#9C5C24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, py + 8, 146, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F7C873';
    ctx.beginPath();
    ctx.ellipse(0, py, 146, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (count > 0) {
    if (state.hasSyrup) {
      ctx.fillStyle = 'rgba(201, 106, 27, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, topY - 4, 96, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [dx, dh] of [
        [-64, 42],
        [-10, 56],
        [48, 44]
      ]) {
        ctx.beginPath();
        ctx.roundRect(dx - 12, topY + 2, 24, dh, 12);
        ctx.fill();
      }
    }

    if (state.hasButter) {
      drawPancakeToppingItem(ctx, 'butter', 0, topY - 12, 1.35, -0.1);
    }

    for (const t of state.toppings) {
      const b = t.bounce > 0 ? 1 + Math.sin(t.bounce * Math.PI * 4) * 0.22 * t.bounce : 1;
      drawPancakeToppingItem(ctx, t.type, t.nx * 105, topY + t.ny * 22, 1.05 * b, t.rot);
    }
  }

  ctx.restore();
}
