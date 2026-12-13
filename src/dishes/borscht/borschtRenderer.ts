import { getSprite, SpriteKey } from '../../engine/sprites';
import { BorschtState, BorschtVeggieType } from './borschtState';

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * c);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * c);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * c);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function drawBorschtIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r * 0.94;

  // Bowl body
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#D9534F';
  ctx.lineWidth = Math.max(2.5, r * 0.05);
  ctx.beginPath();
  ctx.arc(0, s * 0.08, s * 0.88, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bowl top rim
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.08, s * 0.92, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ruby borscht soup
  ctx.fillStyle = '#B71C3C';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.08, s * 0.78, s * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sour cream swirl
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.26, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dill leaf
  ctx.fillStyle = '#52B788';
  ctx.beginPath();
  ctx.ellipse(s * 0.05, s * 0.03, s * 0.11, s * 0.04, -0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawBorschtVeggieWhole(
  ctx: CanvasRenderingContext2D,
  type: BorschtVeggieType,
  x: number,
  y: number,
  scale = 1
): void {
  const spriteMap: Record<BorschtVeggieType, SpriteKey> = {
    beet: 'ing-beet',
    carrot: 'ing-carrot',
    potato: 'ing-potato',
    cabbage: 'ing-cabbage',
    tomato: 'ing-tomato'
  };
  const sprite = getSprite(spriteMap[type]);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (sprite) {
    ctx.drawImage(sprite, -46, -46, 92, 92);
    ctx.restore();
    return;
  }

  switch (type) {
    case 'beet': {
      ctx.fillStyle = '#9E1946';
      ctx.strokeStyle = '#5C0B27';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 4, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Leaves
      ctx.fillStyle = '#4CAF50';
      ctx.strokeStyle = '#2E7D32';
      ctx.lineWidth = 2.5;
      for (const a of [-0.35, 0, 0.35]) {
        ctx.save();
        ctx.translate(0, -28);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -14, 7, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'carrot': {
      ctx.fillStyle = '#FF7B00';
      ctx.strokeStyle = '#B24B00';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-42, -16);
      ctx.lineTo(44, 0);
      ctx.lineTo(-42, 16);
      ctx.quadraticCurveTo(-52, 0, -42, -16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#52B788';
      ctx.beginPath();
      ctx.ellipse(-52, 0, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'potato': {
      ctx.fillStyle = '#D9A76A';
      ctx.strokeStyle = '#8A5A2B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 40, 28, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#A4713F';
      ctx.beginPath();
      ctx.arc(-14, -6, 3, 0, Math.PI * 2);
      ctx.arc(12, 8, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cabbage': {
      ctx.fillStyle = '#74C69D';
      ctx.strokeStyle = '#2D6A4F';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#D8F3DC';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-6, -4, 18, 0.3, Math.PI * 1.4);
      ctx.stroke();
      break;
    }
    case 'tomato': {
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#9E231B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 4, 38, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.ellipse(0, -24, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function drawBorschtVeggieSlice(
  ctx: CanvasRenderingContext2D,
  type: BorschtVeggieType,
  x: number,
  y: number,
  scale = 1,
  rot = 0
): void {
  const spriteMap: Record<BorschtVeggieType, SpriteKey> = {
    beet: 'ing-beet',
    carrot: 'ing-carrot',
    potato: 'ing-potato',
    cabbage: 'ing-cabbage',
    tomato: 'ing-tomato-slice'
  };
  const sprite = getSprite(spriteMap[type]);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  if (sprite) {
    ctx.drawImage(sprite, -22, -22, 44, 44);
    ctx.restore();
    return;
  }

  switch (type) {
    case 'beet': {
      ctx.fillStyle = '#A4133C';
      ctx.strokeStyle = '#590D22';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-16, -12, 32, 24, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'carrot': {
      ctx.fillStyle = '#FF7B00';
      ctx.strokeStyle = '#B24B00';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'potato': {
      ctx.fillStyle = '#FCE19C';
      ctx.strokeStyle = '#B88746';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-15, -13, 30, 26, 7);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'cabbage': {
      ctx.fillStyle = '#95D5B2';
      ctx.strokeStyle = '#40916C';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-18, -7, 36, 14, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'tomato': {
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#9E231B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawEnamelPot(
  ctx: CanvasRenderingContext2D,
  state: BorschtState,
  cx: number,
  cy: number,
  swirlAngle: number
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Side handles
  ctx.strokeStyle = '#8D1B22';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 198, -10, 28, side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5, side === -1 ? Math.PI * 1.5 : Math.PI * 0.5);
    ctx.stroke();
  }

  // Pot shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 128, 198, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Red polka-dot pot body
  ctx.fillStyle = '#E53935';
  ctx.strokeStyle = '#8E0000';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-195, -65, 390, 200, [24, 24, 72, 72]);
  ctx.fill();
  ctx.stroke();

  // Polka dots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (const [dx, dy] of [
    [-125, 35],
    [-45, 72],
    [45, 40],
    [125, 72],
    [-85, -10],
    [88, -10]
  ]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rim
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#8E0000';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, -65, 196, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Broth inside
  const brothColor = lerpColor('#FCE9A8', '#B71C3C', state.rubyLevel);
  ctx.fillStyle = brothColor;
  ctx.beginPath();
  ctx.ellipse(0, -65, 176, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating veggies clipped to broth ellipse
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -65, 172, 45, 0, 0, Math.PI * 2);
  ctx.clip();

  for (const v of state.inPot) {
    const a = v.angle + swirlAngle;
    const vx = Math.cos(a) * v.dist * 145;
    const vy = -65 + Math.sin(a) * v.dist * 34;
    drawBorschtVeggieSlice(ctx, v.type, vx, vy, 0.9, v.rot + swirlAngle);
  }
  ctx.restore();

  ctx.restore();
}

export function drawBorschtBowl(
  ctx: CanvasRenderingContext2D,
  state: BorschtState,
  cx: number,
  cy: number,
  scale: number,
  spoonfulsEaten: number
): void {
  const fillRatio = Math.max(0.1, 1 - spoonfulsEaten / 12);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Drop shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 128, 185, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ceramic bowl base
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E57373';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Traditional red ornament wave on bowl front
  ctx.strokeStyle = '#D32F2F';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 8, 170, 0.35, Math.PI - 0.35);
  ctx.stroke();

  // Top rim
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, 0, 215, 76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner bowl depth
  ctx.fillStyle = '#FCE8E6';
  ctx.beginPath();
  ctx.ellipse(0, 0, 188, 60, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ruby borscht surface (shrinks slightly as eaten)
  if (spoonfulsEaten < 12) {
    const rx = 182 * (0.55 + 0.45 * fillRatio);
    const ry = 56 * (0.55 + 0.45 * fillRatio);
    const soupY = (1 - fillRatio) * 18;

    ctx.fillStyle = '#B71C3C';
    ctx.beginPath();
    ctx.ellipse(0, soupY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Veggie pieces floating in bowl
    for (let i = 0; i < Math.min(8, state.inPot.length); i++) {
      const v = state.inPot[i];
      const vx = Math.cos(v.angle) * rx * 0.65;
      const vy = soupY + Math.sin(v.angle) * ry * 0.55;
      drawBorschtVeggieSlice(ctx, v.type, vx, vy, 0.85, v.rot);
    }

    if (state.hasSourCream) {
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(0, soupY - 2, rx * 0.36, ry * 0.42, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.hasDill) {
      drawDillSprig(ctx, -6, soupY - 4, 0.9, -0.2);
      drawDillSprig(ctx, 10, soupY + 4, 0.85, 0.45);
    }
  }

  ctx.restore();
}

export function drawDillSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  rot = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  const dillSprite = getSprite('ing-dill');
  if (dillSprite) {
    ctx.drawImage(dillSprite, -22, -22, 44, 44);
    ctx.restore();
    return;
  }

  // Main stem
  ctx.strokeStyle = '#2D6A4F';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 12);
  ctx.quadraticCurveTo(-2, 0, 18, -14);
  ctx.stroke();

  // Feathery dill fronds
  ctx.strokeStyle = '#52B788';
  ctx.lineWidth = 2.2;
  for (let i = -2; i <= 2; i++) {
    const bx = i * 6;
    const by = -i * 4.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + side * 6, by - 8, bx + side * 12, by - 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + side * 9, by - 2, bx + side * 14, by - 5);
      ctx.stroke();
    }
  }

  ctx.restore();
}
