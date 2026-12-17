import { getSprite, SpriteKey } from '../../engine/sprites';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';

export type GeometricShape = 'circle' | 'square' | 'triangle' | 'star' | 'heart';

export interface BackdropPalette {
  skyTop: string;
  skyBottom: string;
  hillColor: string;
  groundTop: string;
  groundBottom: string;
}

export function drawPastelBackdrop(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
  palette: BackdropPalette,
  groundY = 470
): void {
  const b = viewport.getVisibleWorldBounds();
  const w = b.right - b.left;
  const h = b.bottom - b.top;

  const bg = getSprite('hide-bg');
  if (bg) {
    const scale = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
    const dw = bg.naturalWidth * scale;
    const dh = bg.naturalHeight * scale;
    const dx = b.left + (w - dw) * 0.5;
    const dy = b.top + (h - dh) * 0.5;
    ctx.drawImage(bg, dx, dy, dw, dh);

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = palette.skyTop;
    ctx.fillRect(b.left, b.top, w, h);
    ctx.restore();
    return;
  }

  const skyGrad = ctx.createLinearGradient(0, b.top, 0, groundY);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(b.left, b.top, w, groundY - b.top + 4);

  // Soft rolling hills
  ctx.fillStyle = palette.hillColor;
  ctx.beginPath();
  ctx.ellipse(VIRTUAL_WIDTH * 0.24, groundY + 12, 460, 110, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(VIRTUAL_WIDTH * 0.78, groundY + 16, 480, 125, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  const groundGrad = ctx.createLinearGradient(0, groundY, 0, b.bottom);
  groundGrad.addColorStop(0, palette.groundTop);
  groundGrad.addColorStop(1, palette.groundBottom);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(b.left, groundY, w, b.bottom - groundY);
}

export function drawMiniStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill = '#FFD54F',
  stroke = '#E09F1F'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawRoundDots(
  ctx: CanvasRenderingContext2D,
  current: number,
  total: number,
  y = 48
): void {
  const spacing = 46;
  const totalWidth = (total - 1) * spacing;
  const startX = VIRTUAL_WIDTH * 0.5 - totalWidth * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.strokeStyle = 'rgba(130, 150, 180, 0.38)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(startX - 30, y - 22, totalWidth + 60, 44, 22);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#E0E7EF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(startX, y);
  ctx.lineTo(startX + totalWidth, y);
  ctx.stroke();

  if (current > 0) {
    ctx.strokeStyle = '#66BB6A';
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(startX + Math.min(current, total - 1) * spacing, y);
    ctx.stroke();
  }

  for (let i = 0; i < total; i++) {
    const sx = startX + i * spacing;
    const isDone = i < current;
    const isActive = i === current;
    ctx.beginPath();
    ctx.arc(sx, y, isActive ? 14 : 11, 0, Math.PI * 2);
    ctx.fillStyle = isDone ? '#66BB6A' : isActive ? '#FF8A3D' : '#DFE7F0';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawModeCardBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bg: string,
  border: string,
  stars: number,
  press: number,
  bob: number
): void {
  const scale = 1 - press * 0.06;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);

  // Drop shadow
  ctx.fillStyle = 'rgba(40, 55, 80, 0.18)';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5 + 10, w, h, 34);
  ctx.fill();

  // Body
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 34);
  ctx.fill();
  ctx.stroke();

  for (let s = 0; s < stars; s++) {
    drawMiniStar(ctx, w * 0.5 - 30 - s * 26, -h * 0.5 + 28, 11);
  }

  // Green play badge bottom-right
  ctx.fillStyle = '#58B957';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(w * 0.5 - 36, h * 0.5 - 32, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 42, h * 0.5 - 39);
  ctx.lineTo(w * 0.5 - 28, h * 0.5 - 32);
  ctx.lineTo(w * 0.5 - 42, h * 0.5 - 25);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawShape(
  ctx: CanvasRenderingContext2D,
  shape: GeometricShape,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = '#FFFFFF'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(2.5, r * 0.11);
  ctx.lineJoin = 'round';
  ctx.beginPath();

  if (shape === 'circle') {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (shape === 'square') {
    const s = r * 1.65;
    ctx.roundRect(-s * 0.5, -s * 0.5, s, s, r * 0.28);
  } else if (shape === 'triangle') {
    ctx.moveTo(0, -r * 1.05);
    ctx.lineTo(r * 0.98, r * 0.82);
    ctx.lineTo(-r * 0.98, r * 0.82);
    ctx.closePath();
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r * 1.08 : r * 0.48;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    const s = r * 0.95;
    ctx.moveTo(0, s * 0.85);
    ctx.bezierCurveTo(-s * 1.3, -s * 0.15, -s * 0.85, -s * 1.15, 0, -s * 0.32);
    ctx.bezierCurveTo(s * 0.85, -s * 1.15, s * 1.3, -s * 0.15, 0, s * 0.85);
    ctx.closePath();
  }

  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawSpriteContained(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey,
  x: number,
  y: number,
  maxW: number,
  maxH: number
): boolean {
  const sprite = getSprite(key);
  if (!sprite) return false;
  const aspect = sprite.naturalWidth / Math.max(1, sprite.naturalHeight);
  let dw = maxW;
  let dh = maxW / aspect;
  if (dh > maxH) {
    dh = maxH;
    dw = maxH * aspect;
  }
  ctx.drawImage(sprite, x - dw * 0.5, y - dh * 0.5, dw, dh);
  return true;
}

export function shuffleCopy<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
