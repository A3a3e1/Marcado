import { getSprite, SpriteKey } from '../../engine/sprites';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  AnimalKind,
  DecoyEntity,
  HIDER_COLORS,
  HiderKind,
  HideSeekMode,
  HidingSpot,
  isVehicleHider,
  ModeCardSpec,
  SpotKind,
  VehicleHiderKind
} from './hideAndSeekTypes';

function drawRoundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawAnimal(
  ctx: CanvasRenderingContext2D,
  kind: AnimalKind,
  x: number,
  y: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (kind !== 'teddy') {
    const animalSpriteMap: Record<Exclude<AnimalKind, 'teddy'>, SpriteKey> = {
      bunny: 'hide-bunny',
      cat: 'hide-cat',
      duck: 'hide-duck',
      frog: 'hide-frog',
      puppy: 'hide-puppy',
      fox: 'hide-fox',
      owl: 'hide-owl'
    };
    const animalSprite = getSprite(animalSpriteMap[kind]);
    if (animalSprite) {
      ctx.drawImage(animalSprite, -52, -52, 104, 104);
      ctx.restore();
      return;
    }
  }

  if (kind === 'teddy') {
    const sprite = getSprite('teddy-chef');
    if (sprite) {
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF8EC';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#E5B97E';
      ctx.stroke();
      ctx.drawImage(sprite, -50, -54, 100, 104);
      ctx.restore();
      return;
    }
  }

  // Vector fallback
  ctx.fillStyle = HIDER_COLORS[kind];
  ctx.strokeStyle = '#4E342E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-26, -30, 14, 0, Math.PI * 2);
  ctx.arc(26, -30, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 4, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3E2723';
  ctx.beginPath();
  ctx.arc(-14, -2, 5, 0, Math.PI * 2);
  ctx.arc(14, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHider(
  ctx: CanvasRenderingContext2D,
  kind: HiderKind,
  x: number,
  y: number,
  scale = 1
): void {
  if (!isVehicleHider(kind)) {
    drawAnimal(ctx, kind, x, y, scale);
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const spriteMap: Record<VehicleHiderKind, SpriteKey> = {
    firetruck: 'car-firetruck',
    tractor: 'car-tractor',
    police: 'car-police',
    dumptruck: 'car-dumptruck',
    rocket: 'puzzle-rocket',
    train: 'puzzle-train'
  };
  const sprite = getSprite(spriteMap[kind]);

  // Subtle cream circular badge so vehicles pop against dark spots/cards
  ctx.fillStyle = 'rgba(255, 250, 240, 0.92)';
  ctx.strokeStyle = HIDER_COLORS[kind];
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (sprite) {
    const aspect = sprite.naturalWidth / Math.max(1, sprite.naturalHeight);
    const dw = aspect > 1.15 ? 96 : 84;
    const dh = dw / aspect;
    ctx.drawImage(sprite, -dw * 0.5, -dh * 0.5, dw, dh);
  } else {
    ctx.fillStyle = HIDER_COLORS[kind];
    drawRoundedPath(ctx, -34, -20, 68, 40, 12);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHideSeekIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  ctx.fillStyle = '#FFF5F8';
  ctx.strokeStyle = '#E2A9BC';
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 16, -24);
    ctx.rotate(side * 0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8BBD0';
    ctx.beginPath();
    ctx.ellipse(0, 2, 5, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF5F8';
    ctx.restore();
  }

  ctx.fillStyle = '#4CAF50';
  ctx.strokeStyle = '#2E7D32';
  ctx.lineWidth = 3;
  const puffs = [
    { px: -28, py: 12, pr: 24 },
    { px: 28, py: 12, pr: 24 },
    { px: 0, py: -2, pr: 30 },
    { px: -14, py: 18, pr: 22 },
    { px: 14, py: 18, pr: 22 }
  ];
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.px, p.py, p.pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(-28, 12, 24, Math.PI * 0.65, Math.PI * 1.65);
  ctx.arc(0, -2, 30, Math.PI * 1.1, Math.PI * 1.9);
  ctx.arc(28, 12, 24, Math.PI * 1.35, Math.PI * 0.35);
  ctx.closePath();
  ctx.stroke();

  for (const fx of [-22, 18, 2]) {
    const fy = fx === 2 ? 18 : 6;
    ctx.fillStyle = fx === 18 ? '#FFD54F' : '#FF80AB';
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDecoy(ctx: CanvasRenderingContext2D, d: DecoyEntity, time: number): void {
  const alpha = Math.min(1, d.life / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(d.x, d.y);

  if (d.kind === 'firefly') {
    const glowR = 22 + Math.sin(time * 12 + d.phase) * 5;
    ctx.fillStyle = 'rgba(255, 238, 88, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFEE58';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-6, -8, 6, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(6, -8, 6, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (d.kind === 'butterfly') {
    const flap = Math.abs(Math.sin(time * 16 + d.phase));
    ctx.fillStyle = '#BA68C8';
    ctx.strokeStyle = '#7B1FA2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-10 * flap - 4, -5, 11 * flap + 4, 14, -0.4, 0, Math.PI * 2);
    ctx.ellipse(10 * flap + 4, -5, 11 * flap + 4, 14, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3E2723';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'ladybug') {
    ctx.fillStyle = '#EF5350';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.arc(-5, -4, 3, 0, Math.PI * 2);
    ctx.arc(5, -4, 3, 0, Math.PI * 2);
    ctx.arc(0, 5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'apple') {
    ctx.fillStyle = '#FF5252';
    ctx.strokeStyle = '#C62828';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#66BB6A';
    ctx.beginPath();
    ctx.ellipse(6, -15, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const flap = Math.sin(time * 18 + d.phase) * 7;
    ctx.fillStyle = '#4FC3F7';
    ctx.strokeStyle = '#0288D1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-18, -16 + flap, -20, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFB300';
    ctx.beginPath();
    ctx.moveTo(14, -3);
    ctx.lineTo(23, 1);
    ctx.lineTo(14, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
  mode: HideSeekMode,
  time: number,
  clouds: { x: number; y: number; scale: number }[]
): void {
  const bounds = viewport.getVisibleWorldBounds();
  const bw = bounds.right - bounds.left;
  const bh = bounds.bottom - bounds.top;

  if (mode === 'night') {
    const sky = ctx.createLinearGradient(0, bounds.top, 0, VIRTUAL_HEIGHT);
    sky.addColorStop(0, '#10193F');
    sky.addColorStop(0.55, '#253978');
    sky.addColorStop(0.56, '#234F37');
    sky.addColorStop(1, '#193827');
    ctx.fillStyle = sky;
    ctx.fillRect(bounds.left, bounds.top, bw, bh);

    // Twinkling stars
    ctx.fillStyle = '#FFF9C4';
    for (let i = 0; i < 24; i++) {
      const sx = 80 + ((i * 173) % 1120);
      const sy = 36 + ((i * 89) % 240);
      const r = 1.6 + Math.abs(Math.sin(time * 2.4 + i)) * 2.4;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing moon
    ctx.save();
    ctx.translate(1080, 96);
    ctx.fillStyle = 'rgba(255, 241, 118, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF59D';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1F3168';
    ctx.beginPath();
    ctx.arc(14, -8, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#295B3E';
    ctx.beginPath();
    ctx.ellipse(320, 415, 450, 95, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#214E34';
    ctx.beginPath();
    ctx.ellipse(980, 425, 480, 105, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    return;
  }

  const bgKey: SpriteKey = mode === 'vehicles' ? 'carwash-bg' : 'hide-bg';
  const bgSprite = getSprite(bgKey);
  if (bgSprite) {
    const scale = Math.max(bw / bgSprite.naturalWidth, bh / bgSprite.naturalHeight);
    const dw = bgSprite.naturalWidth * scale;
    const dh = bgSprite.naturalHeight * scale;
    const dx = bounds.left + (bw - dw) * 0.5;
    const dy = bounds.top + (bh - dh) * 0.5;
    ctx.drawImage(bgSprite, dx, dy, dw, dh);
    return;
  }

  const sky = ctx.createLinearGradient(0, bounds.top, 0, VIRTUAL_HEIGHT);
  sky.addColorStop(0, '#78CCFF');
  sky.addColorStop(0.55, '#DDF4FF');
  sky.addColorStop(0.56, '#A3DF72');
  sky.addColorStop(1, '#79C44B');
  ctx.fillStyle = sky;
  ctx.fillRect(bounds.left, bounds.top, bw, bh);

  for (const c of clouds) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(-28, 6, 22, 0, Math.PI * 2);
    ctx.arc(0, -6, 30, 0, Math.PI * 2);
    ctx.arc(30, 6, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawGlowingPeekEyes(
  ctx: CanvasRenderingContext2D,
  spotId: number,
  litGlow: number,
  time: number
): void {
  ctx.save();

  // Warm golden aura around the spot silhouette
  ctx.fillStyle = `rgba(255, 241, 118, ${0.28 * litGlow})`;
  ctx.beginPath();
  ctx.arc(0, -8, 66, 0, Math.PI * 2);
  ctx.fill();

  // Shadowed peek recess so glowing eyes contrast cleanly on any prop
  ctx.fillStyle = `rgba(12, 18, 42, ${0.78 * litGlow})`;
  ctx.beginPath();
  ctx.ellipse(0, -10, 32, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  const blinkCycle = (time * 0.85 + spotId * 1.3) % 3.1;
  const eyeScaleY = blinkCycle > 2.88 ? 0.15 : 1;
  const glanceX = Math.sin(time * 2.4 + spotId) * 2.2;

  for (const side of [-1, 1]) {
    const ex = side * 13;
    const ey = -10;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, eyeScaleY);

    ctx.fillStyle = `rgba(255, 238, 88, ${0.45 * litGlow})`;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha *= litGlow;
    ctx.fillStyle = '#FFF9C4';
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1C1528';
    ctx.beginPath();
    ctx.arc(glanceX, 0.5, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(glanceX - 1.8, -1.8, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawSpotProp(
  ctx: CanvasRenderingContext2D,
  spot: HidingSpot,
  time: number,
  spotScale = 1,
  isNightMode = false
): void {
  const shake = spot.shakeAnim > 0 ? Math.sin(spot.shakeAnim * Math.PI * 6) * 0.12 : 0;
  const hasNightClue = isNightMode && spot.isTarget && !spot.found && spot.litGlow > 0.15;
  const nightRustle = hasNightClue
    ? Math.sin(time * 16 + spot.id * 1.7) * 0.065 * spot.litGlow
    : 0;

  ctx.save();
  ctx.translate(spot.x, spot.y);
  ctx.scale(spotScale, spotScale);
  ctx.rotate(shake + nightRustle);

  if (spot.checked || spot.found) {
    ctx.globalAlpha = 0.36;
    ctx.translate(0, 24);
    ctx.scale(0.84, 0.72);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(30, 60, 20, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 52, 76, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Half-peek ONLY after player tapped this correct spot once
  if (!spot.found && spot.peekLevel === 1 && spot.occupant) {
    drawHider(ctx, spot.occupant, 0, -64 + Math.sin(time * 8) * 3, 0.88);
  }

  const spotSpriteMap: Record<SpotKind, SpriteKey> = {
    bush: 'spot-bush',
    tree: 'spot-tree',
    gift: 'spot-gift',
    hay: 'spot-hay',
    tent: 'spot-tent',
    flowers: 'spot-flowers',
    mushroom: 'spot-mushroom',
    basket: 'spot-basket'
  };
  const spotSprite = getSprite(spotSpriteMap[spot.kind]);
  if (spotSprite) {
    ctx.drawImage(spotSprite, -80, -88, 160, 160);
  } else {
    // Vector fallback
    ctx.fillStyle = spot.kind === 'mushroom' ? '#EF5350' : '#4CAF50';
    ctx.strokeStyle = '#2E7D32';
    ctx.lineWidth = 3;
    drawRoundedPath(ctx, -64, -46, 128, 96, 28);
    ctx.fill();
    ctx.stroke();
  }

  if (hasNightClue) {
    drawGlowingPeekEyes(ctx, spot.id, spot.litGlow, time);
  }
  ctx.restore();
}

export function drawFlashlightOverlay(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
  lightX: number,
  lightY: number,
  radius: number,
  dimAlpha: number,
  time: number
): void {
  if (dimAlpha <= 0.02) return;
  const b = viewport.getVisibleWorldBounds();
  const bw = b.right - b.left;
  const bh = b.bottom - b.top;

  ctx.save();
  const grad = ctx.createRadialGradient(lightX, lightY, radius * 0.2, lightX, lightY, radius);
  grad.addColorStop(0, 'rgba(255, 250, 210, 0)');
  grad.addColorStop(0.56, `rgba(16, 22, 52, ${dimAlpha * 0.2})`);
  grad.addColorStop(0.86, `rgba(6, 10, 28, ${dimAlpha})`);
  grad.addColorStop(1, `rgba(6, 10, 28, ${dimAlpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(b.left, b.top, bw, bh);

  let fx = Math.min(VIRTUAL_WIDTH - 58, lightX + 108);
  let fy = Math.min(VIRTUAL_HEIGHT - 68, lightY + 98);
  if (Math.hypot(lightX - fx, lightY - fy) < 60) {
    fx = Math.max(60, lightX - 108);
  }
  const angleToBeam = Math.atan2(lightY - fy, lightX - fx);

  // Warm conical light beam from flashlight lens to spotlight area
  const lx = fx + Math.cos(angleToBeam) * 34;
  const ly = fy + Math.sin(angleToBeam) * 34;
  const nx = -Math.sin(angleToBeam);
  const ny = Math.cos(angleToBeam);
  const coneEndR = radius * 0.72;
  const coneGrad = ctx.createLinearGradient(lx, ly, lightX, lightY);
  coneGrad.addColorStop(0, `rgba(255, 245, 165, ${0.32 * dimAlpha})`);
  coneGrad.addColorStop(1, 'rgba(255, 245, 165, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(lx + nx * 16, ly + ny * 16);
  ctx.lineTo(lightX + nx * coneEndR, lightY + ny * coneEndR);
  ctx.lineTo(lightX - nx * coneEndR, lightY - ny * coneEndR);
  ctx.lineTo(lx - nx * 16, ly - ny * 16);
  ctx.closePath();
  ctx.fill();

  // Warm flashlight halo rim
  ctx.strokeStyle = `rgba(255, 241, 118, ${0.42 * dimAlpha})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(lightX, lightY, radius * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  // Gentle ambient drifting fireflies in the dark
  for (let i = 0; i < 6; i++) {
    const fxFly = 160 + i * 195 + Math.sin(time * 1.4 + i * 2) * 35;
    const fyFly = 210 + ((i % 2) * 230) + Math.cos(time * 1.8 + i) * 24;
    const glow = Math.max(0, Math.sin(time * 3.5 + i * 1.7)) * dimAlpha;
    if (glow < 0.15) continue;
    ctx.fillStyle = `rgba(255, 238, 88, ${glow * 0.7})`;
    ctx.beginPath();
    ctx.arc(fxFly, fyFly, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Handheld flashlight body drawn on top of darkness overlay
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(angleToBeam + Math.PI * 0.82);
  ctx.globalAlpha = Math.min(1, dimAlpha * 1.4);

  const flashlightSprite = getSprite('tool-flashlight');
  if (flashlightSprite) {
    ctx.drawImage(flashlightSprite, -62, -62, 124, 124);
  } else {
    // Vector toy flashlight fallback pointing toward lens side (~ -150 deg)
    ctx.rotate(-Math.PI * 0.82);
    ctx.fillStyle = '#FFD54F';
    ctx.strokeStyle = '#E09F1F';
    ctx.lineWidth = 3;
    drawRoundedPath(ctx, -18, -14, 58, 28, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#42A5F5';
    ctx.strokeStyle = '#1E88E5';
    drawRoundedPath(ctx, 20, -22, 22, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF5350';
    ctx.beginPath();
    ctx.arc(-2, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

function drawStarBadge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#FFD54F';
  ctx.strokeStyle = '#E09F1F';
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

export function drawModeCards(
  ctx: CanvasRenderingContext2D,
  cards: ModeCardSpec[],
  time: number,
  pressMap: Record<HideSeekMode, number>
): void {
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const press = pressMap[c.id] ?? 0;
    const bob = Math.sin(time * 2.4 + i * 1.1) * 4;
    const scale = 1 - press * 0.06 + Math.sin(time * 2.4 + i * 1.1) * 0.012;

    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(40, 50, 70, 0.2)';
    drawRoundedPath(ctx, -c.w * 0.5, -c.h * 0.5 + 10, c.w, c.h, 34);
    ctx.fill();

    // Card frame
    ctx.fillStyle = c.bg;
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 7;
    drawRoundedPath(ctx, -c.w * 0.5, -c.h * 0.5, c.w, c.h, 34);
    ctx.fill();
    ctx.stroke();

    // Difficulty stars in upper-right
    for (let s = 0; s < c.stars; s++) {
      drawStarBadge(ctx, c.w * 0.5 - 32 - s * 28, -c.h * 0.5 + 30, 12);
    }

    // Visual mode icon (zero text)
    if (c.id === 'classic') {
      const bush = getSprite('spot-bush');
      if (bush) ctx.drawImage(bush, -90, -76, 130, 130);
      drawAnimal(ctx, 'bunny', 52, -16, 0.92);
    } else if (c.id === 'night') {
      ctx.fillStyle = '#1E2B58';
      ctx.beginPath();
      ctx.arc(-18, -14, 72, 0, Math.PI * 2);
      ctx.fill();

      // Warm beam cone shining from bottom-right flashlight onto owl
      const beamGrad = ctx.createLinearGradient(56, 28, -32, -26);
      beamGrad.addColorStop(0, 'rgba(255, 241, 118, 0.55)');
      beamGrad.addColorStop(1, 'rgba(255, 241, 118, 0.12)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(54, 24);
      ctx.lineTo(-42, -74);
      ctx.lineTo(-76, 12);
      ctx.closePath();
      ctx.fill();

      // Crescent moon & tiny stars
      ctx.fillStyle = '#FFF59D';
      ctx.beginPath();
      ctx.arc(-58, -50, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E2B58';
      ctx.beginPath();
      ctx.arc(-53, -53, 9, 0, Math.PI * 2);
      ctx.fill();

      drawAnimal(ctx, 'owl', -18, -14, 0.88);

      const flashlight = getSprite('tool-flashlight');
      if (flashlight) {
        ctx.drawImage(flashlight, 25, -5, 78, 78);
      }
    } else if (c.id === 'double') {
      drawAnimal(ctx, 'fox', -52, -18, 0.88);
      drawAnimal(ctx, 'puppy', 44, -12, 0.88);
      const gift = getSprite('spot-gift');
      if (gift) ctx.drawImage(gift, -36, 6, 72, 72);
    } else {
      const mush = getSprite('spot-mushroom');
      if (mush) ctx.drawImage(mush, -110, -72, 118, 118);
      drawHider(ctx, 'firetruck', 48, -14, 0.92);
    }

    // Play pill at bottom-right
    ctx.fillStyle = '#58B957';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(c.w * 0.5 - 38, c.h * 0.5 - 34, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(c.w * 0.5 - 44, c.h * 0.5 - 42);
    ctx.lineTo(c.w * 0.5 - 29, c.h * 0.5 - 34);
    ctx.lineTo(c.w * 0.5 - 44, c.h * 0.5 - 26);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
  void VIRTUAL_WIDTH;
}
