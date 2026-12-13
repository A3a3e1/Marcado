import { audio } from './audio';
import { PointerState } from './input';
import { getSprite, SpriteKey } from './sprites';
import { Viewport } from './viewport';

export function drawKitchenBackground(ctx: CanvasRenderingContext2D, viewport: Viewport): void {
  const b = viewport.getVisibleWorldBounds();
  const width = b.right - b.left;
  const height = b.bottom - b.top;

  const bg = getSprite('kitchen-bg');
  if (bg) {
    const imgAspect = bg.naturalWidth / bg.naturalHeight;
    const viewAspect = width / height;
    let dw = width;
    let dh = height;
    if (viewAspect > imgAspect) {
      dw = width;
      dh = width / imgAspect;
    } else {
      dh = height;
      dw = height * imgAspect;
    }
    const dx = b.left + (width - dw) * 0.5;
    const dy = b.top + (height - dh) * 0.5;
    ctx.drawImage(bg, dx, dy, dw, dh);
    return;
  }

  const counterY = 470;

  // Warm pastel kitchen wall
  const wallGrad = ctx.createLinearGradient(0, b.top, 0, counterY);
  wallGrad.addColorStop(0, '#FFF6E8');
  wallGrad.addColorStop(1, '#FFE8CC');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(b.left, b.top, width, counterY - b.top);

  // Subtle wall tile lines
  ctx.save();
  ctx.strokeStyle = 'rgba(235, 196, 155, 0.35)';
  ctx.lineWidth = 2;
  const tileW = 120;
  const tileH = 75;
  const startX = Math.floor(b.left / tileW) * tileW;
  const startY = Math.floor(b.top / tileH) * tileH;
  for (let y = startY; y < counterY; y += tileH) {
    ctx.beginPath();
    ctx.moveTo(b.left, y);
    ctx.lineTo(b.right, y);
    ctx.stroke();
    const rowOffset = Math.round(y / tileH) % 2 === 0 ? 0 : tileW * 0.5;
    for (let x = startX + rowOffset; x < b.right; x += tileW) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, Math.min(y + tileH, counterY));
      ctx.stroke();
    }
  }
  ctx.restore();

  // Countertop shadow edge
  ctx.fillStyle = '#D99B66';
  ctx.fillRect(b.left, counterY - 10, width, 16);

  // Warm wooden counter
  const woodGrad = ctx.createLinearGradient(0, counterY, 0, b.bottom);
  woodGrad.addColorStop(0, '#F5C694');
  woodGrad.addColorStop(1, '#E0A36B');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(b.left, counterY, width, b.bottom - counterY);

  // Subtle wood grain bands
  ctx.save();
  ctx.strokeStyle = 'rgba(184, 114, 58, 0.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const gy = counterY + 45 + i * 58;
    ctx.beginPath();
    ctx.moveTo(b.left, gy);
    ctx.bezierCurveTo(320, gy - 8, 960, gy + 8, b.right, gy);
    ctx.stroke();
  }
  ctx.restore();
}

export interface CircleButton {
  x: number;
  y: number;
  r: number;
}

export function hitTestCircle(btn: CircleButton, px: number, py: number, extraPadding = 8): boolean {
  const dx = px - btn.x;
  const dy = py - btn.y;
  const r = btn.r + extraPadding;
  return dx * dx + dy * dy <= r * r;
}

export function drawHomeButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 34,
  holdProgress = 0
): void {
  const clamped = Math.max(0, Math.min(1, holdProgress));
  const pressScale = 1 - clamped * 0.08;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pressScale, pressScale);

  // Warm hold glow
  if (clamped > 0.01) {
    ctx.fillStyle = `rgba(255, 123, 84, ${0.18 + clamped * 0.2})`;
    ctx.beginPath();
    ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.16)';
  ctx.beginPath();
  ctx.arc(0, 4, r, 0, Math.PI * 2);
  ctx.fill();

  // Circle body
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = '#E6C29F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // House icon
  ctx.fillStyle = '#FF7B54';
  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';

  // Roof
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(16, -2);
  ctx.lineTo(-16, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // House base
  ctx.fillStyle = '#FFE8CC';
  ctx.beginPath();
  ctx.roundRect(-11, -2, 22, 16, 3);
  ctx.fill();
  ctx.stroke();

  // Door
  ctx.fillStyle = '#8D5B4C';
  ctx.beginPath();
  ctx.roundRect(-4, 4, 8, 10, 2);
  ctx.fill();

  // Hold-to-exit circular progress ring
  if (clamped > 0.01) {
    ctx.strokeStyle = clamped > 0.85 ? '#66BB6A' : '#FF7B54';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, -Math.PI * 0.5, -Math.PI * 0.5 + clamped * Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export class HomeHoldButton {
  public readonly bounds: CircleButton = { x: 56, y: 50, r: 34 };
  private readonly holdDuration = 0.7;
  private readonly onConfirm: () => void;

  private activePointerId: number | null = null;
  private holdTime = 0;
  private triggered = false;

  constructor(onConfirm: () => void) {
    this.onConfirm = onConfirm;
  }

  public reset(): void {
    this.activePointerId = null;
    this.holdTime = 0;
    this.triggered = false;
  }

  public onPointerDown(p: PointerState): boolean {
    if (hitTestCircle(this.bounds, p.x, p.y, 8)) {
      this.activePointerId = p.id;
      this.triggered = false;
      audio.playPop(0.9);
      return true;
    }
    return false;
  }

  public onPointerMove(p: PointerState): boolean {
    if (this.activePointerId !== p.id) return false;
    if (!hitTestCircle(this.bounds, p.x, p.y, 26)) {
      this.activePointerId = null;
    }
    return true;
  }

  public onPointerUp(p: PointerState): boolean {
    if (this.activePointerId !== p.id) return false;
    this.activePointerId = null;
    return true;
  }

  public update(dt: number): void {
    if (this.triggered) return;

    if (this.activePointerId !== null) {
      this.holdTime = Math.min(this.holdDuration, this.holdTime + dt);
      if (this.holdTime >= this.holdDuration) {
        this.triggered = true;
        this.activePointerId = null;
        audio.playPop(1.1);
        this.onConfirm();
      }
    } else if (this.holdTime > 0) {
      this.holdTime = Math.max(0, this.holdTime - dt * 2.5);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const progress = this.holdTime / this.holdDuration;
    drawHomeButton(ctx, this.bounds.x, this.bounds.y, this.bounds.r, progress);
  }
}

export function drawNextButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time: number,
  icon: 'arrow' | 'oven' = 'arrow'
): void {
  const pulse = 1 + Math.sin(time * 4.5) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);

  // Soft glow
  ctx.fillStyle = 'rgba(76, 175, 80, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
  ctx.fill();

  // Drop shadow
  ctx.fillStyle = '#2E7D32';
  ctx.beginPath();
  ctx.arc(0, 6, r, 0, Math.PI * 2);
  ctx.fill();

  // Green button face
  const grad = ctx.createLinearGradient(0, -r, 0, r);
  grad.addColorStop(0, '#66BB6A');
  grad.addColorStop(1, '#43A047');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (icon === 'oven') {
    // Little warm oven flame + arrow
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-20, -16, 40, 32, 7);
    ctx.fill();
    ctx.fillStyle = '#FF7043';
    ctx.beginPath();
    ctx.roundRect(-12, -8, 24, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Bold friendly arrow
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(14, 0);
    ctx.moveTo(2, -13);
    ctx.lineTo(16, 0);
    ctx.lineTo(2, 13);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawStepProgressBar(
  ctx: CanvasRenderingContext2D,
  currentStepIndex: number,
  totalSteps: number
): void {
  const stepSpacing = 54;
  const totalWidth = (totalSteps - 1) * stepSpacing;
  const startX = 640 - totalWidth * 0.5;
  const y = 46;

  ctx.save();

  // Soft pill backdrop
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.strokeStyle = 'rgba(215, 168, 122, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(startX - 34, y - 24, totalWidth + 68, 48, 24);
  ctx.fill();
  ctx.stroke();

  // Connecting bar
  ctx.strokeStyle = '#EAD2B5';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(startX, y);
  ctx.lineTo(startX + totalWidth, y);
  ctx.stroke();

  if (currentStepIndex > 0) {
    ctx.strokeStyle = '#66BB6A';
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(startX + Math.min(currentStepIndex, totalSteps - 1) * stepSpacing, y);
    ctx.stroke();
  }

  for (let i = 0; i < totalSteps; i++) {
    const sx = startX + i * stepSpacing;
    const isDone = i < currentStepIndex;
    const isActive = i === currentStepIndex;
    const radius = isActive ? 17 : 13;

    ctx.beginPath();
    ctx.arc(sx, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = isDone ? '#66BB6A' : isActive ? '#FF7B54' : '#F3DFC8';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    if (isDone) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx - 5, y);
      ctx.lineTo(sx - 1, y + 4);
      ctx.lineTo(sx + 6, y - 4);
      ctx.stroke();
    } else if (isActive) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawWoodenBoard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 38
): void {
  ctx.save();
  ctx.translate(x, y);

  // Drop shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5 + 10, w, h, radius);
  ctx.fill();

  // Board thickness
  ctx.fillStyle = '#B87A4B';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5 + 6, w, h, radius);
  ctx.fill();

  // Main surface
  const grad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  grad.addColorStop(0, '#E8B886');
  grad.addColorStop(1, '#D69E68');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#A6693B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, radius);
  ctx.fill();
  ctx.stroke();

  // Inner subtle highlight
  ctx.strokeStyle = 'rgba(255, 240, 218, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5 + 10, -h * 0.5 + 10, w - 20, h - 20, Math.max(12, radius - 10));
  ctx.stroke();

  ctx.restore();
}

export function drawFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number
): void {
  const sway = Math.sin(time * 11 + x * 0.1) * 0.14;
  const flicker = 1 + Math.sin(time * 15 + y * 0.1) * 0.1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale * flicker);
  ctx.rotate(sway);

  // Outer orange flame
  ctx.fillStyle = '#FF6D00';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(18, -6, 14, 10);
  ctx.quadraticCurveTo(0, 20, -14, 10);
  ctx.quadraticCurveTo(-18, -6, 0, -28);
  ctx.fill();

  // Inner bright yellow core
  ctx.fillStyle = '#FFD54F';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(9, -2, 7, 8);
  ctx.quadraticCurveTo(0, 14, -7, 8);
  ctx.quadraticCurveTo(-9, -2, 0, -16);
  ctx.fill();

  ctx.restore();
}

export function drawScallopedBiteMask(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.arc(-r * 0.42, -r * 0.18, r * 0.46, 0, Math.PI * 2);
  ctx.arc(r * 0.42, -r * 0.18, r * 0.46, 0, Math.PI * 2);
  ctx.arc(0, -r * 0.44, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const END_REPLAY_BTN: CircleButton = { x: 525, y: 425, r: 86 };
export const END_HOME_BTN: CircleButton = { x: 755, y: 425, r: 86 };

export function drawEndDishButtons(
  ctx: CanvasRenderingContext2D,
  time: number,
  drawThumb: (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => void,
  spriteKey?: SpriteKey
): void {
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  const starBob = Math.sin(time * 3.5) * 8;

  // Happy celebratory golden star badge above buttons
  ctx.save();
  ctx.translate(640, 225 + starBob);
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = '#FF9F1C';
  ctx.lineWidth = 5;
  ctx.beginPath();
  const spikes = 5;
  let rot = (Math.PI / 2) * 3;
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(Math.cos(rot) * 58, Math.sin(rot) * 58);
    rot += Math.PI / spikes;
    ctx.lineTo(Math.cos(rot) * 28, Math.sin(rot) * 28);
    rot += Math.PI / spikes;
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute smile on the star
  ctx.fillStyle = '#5D4037';
  ctx.beginPath();
  ctx.arc(-11, -4, 4.5, 0, Math.PI * 2);
  ctx.arc(11, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 4, 11, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();

  // Replay button
  ctx.save();
  ctx.translate(END_REPLAY_BTN.x, END_REPLAY_BTN.y);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 10, END_REPLAY_BTN.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#66BB6A';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, END_REPLAY_BTN.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const sprite = spriteKey ? getSprite(spriteKey) : null;
  if (sprite) {
    ctx.drawImage(sprite, -58, -58, 116, 116);
  } else {
    drawThumb(ctx, 0, 0, 48);
  }

  // Replay arrow badge
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#2E7D32';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(54, 54, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#2E7D32';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(54, 54, 12, 0.4, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(64, 46);
  ctx.lineTo(66, 55);
  ctx.lineTo(57, 54);
  ctx.stroke();
  ctx.restore();

  // Home button
  ctx.save();
  ctx.translate(END_HOME_BTN.x, END_HOME_BTN.y);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 10, END_HOME_BTN.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FF7B54';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, END_HOME_BTN.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(36, -2);
  ctx.lineTo(-36, -2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-24, -4, 48, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#FF7B54';
  ctx.beginPath();
  ctx.roundRect(-9, 10, 18, 22, 4);
  ctx.fill();

  ctx.restore();
}

export const SOUND_BTN: CircleButton = { x: 1224, y: 50, r: 34 };

export function drawSoundButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  muted: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  // Drop shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.16)';
  ctx.beginPath();
  ctx.arc(0, 4, r, 0, Math.PI * 2);
  ctx.fill();

  // Circle body
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = muted ? '#EF9A9A' : '#E6C29F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Speaker body
  ctx.fillStyle = muted ? '#9E9E9E' : '#FF7B54';
  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-6, -6);
  ctx.lineTo(4, -14);
  ctx.lineTo(4, 14);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-14, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (muted) {
    // Red slash
    ctx.strokeStyle = '#E53935';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(15, -14);
    ctx.stroke();
  } else {
    // Sound waves
    ctx.strokeStyle = '#5D4037';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(4, 0, 9, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, 0, 15, -0.7, 0.7);
    ctx.stroke();
  }

  ctx.restore();
}

export const FULLSCREEN_BTN: CircleButton = { x: 1142, y: 50, r: 34 };

export function drawFullscreenButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  isFullscreen: boolean
): void {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(93, 64, 55, 0.16)';
  ctx.beginPath();
  ctx.arc(0, 4, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = isFullscreen ? '#66BB6A' : '#E6C29F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = isFullscreen ? '#2E7D32' : '#5D4037';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const d = 13;
  const arm = 7;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ]) {
    if (isFullscreen) {
      // Inward corners
      ctx.beginPath();
      ctx.moveTo(sx * d, sy * (d - arm));
      ctx.lineTo(sx * (d - arm), sy * (d - arm));
      ctx.lineTo(sx * (d - arm), sy * d);
      ctx.stroke();
    } else {
      // Outward corners
      ctx.beginPath();
      ctx.moveTo(sx * (d - arm), sy * d);
      ctx.lineTo(sx * d, sy * d);
      ctx.lineTo(sx * d, sy * (d - arm));
      ctx.stroke();
    }
  }

  ctx.restore();
}
