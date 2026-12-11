import { drawFlame } from '../../engine/drawing';
import { CakeDecorType, CakeState, getFrostingColor, getFrostingShade } from './cakeState';

export function drawCakeIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r * 0.92;

  ctx.fillStyle = '#F7C59F';
  ctx.strokeStyle = '#9C5C24';
  ctx.lineWidth = Math.max(2.5, r * 0.05);
  ctx.beginPath();
  ctx.roundRect(-s * 0.9, -s * 0.22, s * 1.8, s * 0.9, s * 0.18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF8FAB';
  ctx.beginPath();
  ctx.roundRect(-s * 0.96, -s * 0.36, s * 1.92, s * 0.38, s * 0.18);
  ctx.fill();
  ctx.stroke();

  // Candle
  ctx.fillStyle = '#4FC3F7';
  ctx.fillRect(-s * 0.09, -s * 0.82, s * 0.18, s * 0.48);
  ctx.fillStyle = '#FFB703';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.96, s * 0.11, s * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCakeDecorItem(
  ctx: CanvasRenderingContext2D,
  type: CakeDecorType,
  x: number,
  y: number,
  scale = 1,
  rot = 0,
  candlesLit = true,
  time = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  switch (type) {
    case 'strawberry': {
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#9E231B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.quadraticCurveTo(22, 2, 16, -14);
      ctx.quadraticCurveTo(0, -22, -16, -14);
      ctx.quadraticCurveTo(-22, 2, 0, 22);
      ctx.fill();
      ctx.stroke();

      // Seeds
      ctx.fillStyle = '#FFE082';
      for (const [sx, sy] of [
        [-6, -4],
        [6, -4],
        [0, 6]
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Leaf cap
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.ellipse(0, -16, 12, 5, 0, 0, Math.PI * 2);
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

      ctx.fillStyle = '#D90429';
      ctx.strokeStyle = '#780000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(-5, -1, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sprinkles': {
      const cols = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#C77DFF'];
      const pts = [
        [-14, -6, 0.4],
        [10, -8, -0.5],
        [-4, 8, 0.2],
        [14, 7, 0.7],
        [-16, 8, -0.3]
      ];
      pts.forEach(([px, py, a], idx) => {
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

    case 'star': {
      ctx.fillStyle = '#6D4C41';
      ctx.strokeStyle = '#3E2723';
      ctx.lineWidth = 3;
      ctx.beginPath();
      let r = (Math.PI / 2) * 3;
      for (let i = 0; i < 5; i++) {
        ctx.lineTo(Math.cos(r) * 20, Math.sin(r) * 20);
        r += Math.PI / 5;
        ctx.lineTo(Math.cos(r) * 9, Math.sin(r) * 9);
        r += Math.PI / 5;
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'candle': {
      ctx.fillStyle = '#4FC3F7';
      ctx.strokeStyle = '#0288D1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-7, -34, 14, 42, 5);
      ctx.fill();
      ctx.stroke();

      // Stripes
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -22);
      ctx.lineTo(6, -16);
      ctx.moveTo(-6, -8);
      ctx.lineTo(6, -2);
      ctx.stroke();

      if (candlesLit) {
        drawFlame(ctx, 0, -48, 0.65, time);
      }
      break;
    }
  }

  ctx.restore();
}

export function drawCake(
  ctx: CanvasRenderingContext2D,
  state: CakeState,
  cx: number,
  cy: number,
  scale: number,
  time: number,
  options?: { bitesTaken?: number }
): void {
  const bites = options?.bitesTaken ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Scalloped cake stand
  ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 128, 170, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E0C097';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-36, 78, 72, 46, 12);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 78, 220, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bite clipping for EatStep
  if (bites > 0) {
    ctx.beginPath();
    const leftClip = -240 + bites * 84;
    ctx.moveTo(leftClip, -280);
    ctx.lineTo(250, -280);
    ctx.lineTo(250, 120);
    ctx.lineTo(leftClip, 120);
    for (let y = 110; y >= -260; y -= 55) {
      ctx.quadraticCurveTo(leftClip + 30, y - 27, leftClip, y - 55);
    }
    ctx.closePath();
    ctx.clip();
  }

  // Sponge cake body
  const cakeW = 340;
  const cakeH = 148;
  const cakeTop = -72;

  ctx.fillStyle = '#F7C59F';
  ctx.strokeStyle = '#B87A4B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-cakeW * 0.5, cakeTop, cakeW, cakeH, [36, 36, 26, 26]);
  ctx.fill();
  ctx.stroke();

  // Jam filling stripe
  ctx.fillStyle = '#FF758F';
  ctx.fillRect(-cakeW * 0.5 + 4, cakeTop + 72, cakeW - 8, 14);

  // Frosting layer (grows smoothly with frostingProgress)
  if (state.frostingProgress > 0.02) {
    const f = Math.min(1, state.frostingProgress);
    const fColor = getFrostingColor(state.frostingFlavor);
    const fShade = getFrostingShade(state.frostingFlavor);

    ctx.save();
    ctx.globalAlpha = Math.min(1, 0.35 + f * 0.65);
    ctx.fillStyle = fColor;
    ctx.strokeStyle = fShade;
    ctx.lineWidth = 4;

    const dripScale = f;
    ctx.beginPath();
    ctx.roundRect(-cakeW * 0.5 - 6, cakeTop - 8, cakeW + 12, 46 + 18 * dripScale, 26);
    ctx.fill();
    ctx.stroke();

    // Cute frosting drips along front edge
    if (f > 0.35) {
      ctx.fillStyle = fColor;
      for (const [dx, dh] of [
        [-125, 42],
        [-58, 56],
        [15, 44],
        [82, 58],
        [135, 38]
      ]) {
        ctx.beginPath();
        ctx.roundRect(dx - 16, cakeTop + 22, 32, dh * dripScale, 16);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Top surface highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, cakeTop + 14, 130, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Placed decorations
  for (const d of state.decors) {
    const bounce = d.bounce > 0 ? 1 + Math.sin(d.bounce * Math.PI * 4) * 0.25 * d.bounce : 1;
    const px = d.nx * 135;
    const py = cakeTop + 8 + d.ny * 26;
    drawCakeDecorItem(ctx, d.type, px, py, 1.05 * bounce, d.rot, state.candlesLit, time);
  }

  ctx.restore();
}
