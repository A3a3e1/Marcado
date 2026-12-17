import { getSprite, SpriteKey } from '../../engine/sprites';
import { SaladItemType, SaladState } from './saladState';

const SALAD_SPRITES: Record<SaladItemType, SpriteKey> = {
  lettuce: 'ing-lettuce',
  tomato: 'ing-tomato-slice',
  carrot: 'ing-carrot',
  pickle: 'ing-pickle',
  olive: 'ing-olive',
  cheese: 'ing-cheese'
};

export function drawSaladIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r * 0.94;

  // Wooden salad bowl
  const bowlGrad = ctx.createLinearGradient(0, -s * 0.1, 0, s * 0.85);
  bowlGrad.addColorStop(0, '#D9934C');
  bowlGrad.addColorStop(1, '#9C5C24');
  ctx.fillStyle = bowlGrad;
  ctx.strokeStyle = '#6E3B14';
  ctx.lineWidth = Math.max(2.5, r * 0.045);
  ctx.beginPath();
  ctx.arc(0, s * 0.06, s * 0.88, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim
  ctx.fillStyle = '#E8B278';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.9, s * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brimming realistic veggies
  const lettuce = getSprite('ing-lettuce');
  const tomato = getSprite('ing-tomato-slice');
  const carrot = getSprite('ing-carrot');
  const pickle = getSprite('ing-pickle');
  const cheese = getSprite('ing-cheese');

  if (lettuce) ctx.drawImage(lettuce, -s * 0.72, -s * 0.38, s * 0.95, s * 0.65);
  if (lettuce) ctx.drawImage(lettuce, -s * 0.15, -s * 0.42, s * 0.92, s * 0.65);
  if (carrot) ctx.drawImage(carrot, -s * 0.52, -s * 0.48, s * 0.68, s * 0.68);
  if (tomato) ctx.drawImage(tomato, -s * 0.25, -s * 0.28, s * 0.56, s * 0.56);
  if (pickle) ctx.drawImage(pickle, s * 0.12, -s * 0.25, s * 0.5, s * 0.5);
  if (cheese) ctx.drawImage(cheese, -s * 0.58, -s * 0.2, s * 0.5, s * 0.5);

  ctx.restore();
}

export function drawSaladItem(
  ctx: CanvasRenderingContext2D,
  type: SaladItemType,
  x: number,
  y: number,
  scale = 1,
  rot = 0
): void {
  const sprite = getSprite(SALAD_SPRITES[type]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  if (sprite) {
    const size = type === 'olive' ? 42 : 52;
    ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
  } else {
    ctx.fillStyle = '#6BCB54';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawSaladBowl(
  ctx: CanvasRenderingContext2D,
  state: SaladState,
  cx: number,
  cy: number,
  scale: number,
  swirlAngle: number,
  forkfulsEaten = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Drop shadow
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 128, 195, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden salad bowl outer body
  const bowlGrad = ctx.createLinearGradient(0, 0, 0, 200);
  bowlGrad.addColorStop(0, '#E0A160');
  bowlGrad.addColorStop(1, '#9C5C24');
  ctx.fillStyle = bowlGrad;
  ctx.strokeStyle = '#6E3B14';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 215, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top rim
  ctx.fillStyle = '#EAC090';
  ctx.beginPath();
  ctx.ellipse(0, 0, 220, 78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner dark wooden well
  ctx.fillStyle = '#C98A4F';
  ctx.beginPath();
  ctx.ellipse(0, 0, 194, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp lettuce cushion bed (shrinks gently as salad is eaten)
  const remainRatio = Math.max(0, 1 - forkfulsEaten / 12);
  if (remainRatio > 0.05) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 190, 58, 0, 0, Math.PI * 2);
    ctx.clip();

    const visibleItems =
      state.inBowl.length === 0
        ? 0
        : Math.min(
            state.inBowl.length,
            Math.max(forkfulsEaten >= 12 ? 0 : 1, Math.ceil(state.inBowl.length * remainRatio))
          );
    for (let i = 0; i < visibleItems; i++) {
      const item = state.inBowl[i];
      const a = item.angle + swirlAngle;
      const vx = Math.cos(a) * item.dist * 140;
      const vy = Math.sin(a) * item.dist * 40;
      const b = item.bounce > 0 ? 1 + Math.sin(item.bounce * Math.PI * 4) * 0.25 * item.bounce : 1;
      drawSaladItem(ctx, item.type, vx, vy, 1.3 * b, item.rot + swirlAngle);
    }

    if (state.hasOil) {
      ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
      ctx.beginPath();
      ctx.ellipse(-35, -10, 90, 22, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}
