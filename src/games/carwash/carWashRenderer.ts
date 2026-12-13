import { getSprite, SpriteKey } from '../../engine/sprites';
import { Viewport } from '../../engine/viewport';
import { FoamPuff, MudSpot, VehicleId } from './carWashState';

const VEHICLE_SPRITES: Record<VehicleId, SpriteKey> = {
  firetruck: 'car-firetruck',
  tractor: 'car-tractor',
  police: 'car-police',
  dumptruck: 'car-dumptruck'
};

export function drawCarWashBackground(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
  time: number
): void {
  const b = viewport.getVisibleWorldBounds();
  const bgSprite = getSprite('carwash-bg');
  if (bgSprite) {
    const bw = b.right - b.left;
    const bh = b.bottom - b.top;
    const scale = Math.max(bw / bgSprite.naturalWidth, bh / bgSprite.naturalHeight);
    const dw = bgSprite.naturalWidth * scale;
    const dh = bgSprite.naturalHeight * scale;
    const dx = b.left + (bw - dw) * 0.5;
    const dy = b.top + (bh - dh) * 0.5;
    ctx.drawImage(bgSprite, dx, dy, dw, dh);
    return;
  }

  const width = b.right - b.left;
  const roadY = 475;

  // Sunny pastel sky
  const skyGrad = ctx.createLinearGradient(0, b.top, 0, roadY);
  skyGrad.addColorStop(0, '#BCE6FF');
  skyGrad.addColorStop(1, '#E8F7FF');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(b.left, b.top, width, roadY - b.top);

  // Warm sun in upper-left
  ctx.save();
  ctx.translate(150, 110);
  ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, 74 + Math.sin(time * 2) * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Fluffy drifting clouds
  drawCloud(ctx, 430 + Math.sin(time * 0.25) * 28, 105, 1.0);
  drawCloud(ctx, 960 + Math.cos(time * 0.2) * 32, 125, 0.85);

  // Cute car wash bay arch backdrop
  ctx.save();
  ctx.translate(640, roadY);
  ctx.fillStyle = '#FFE8CC';
  ctx.strokeStyle = '#E6B88A';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-340, -345, 680, 350, [68, 68, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Striped colorful awning
  const stripeColors = ['#FF7B54', '#FFFFFF', '#4FC3F7', '#FFFFFF', '#FFD166', '#FFFFFF', '#66BB6A', '#FFFFFF'];
  const stripeW = 680 / stripeColors.length;
  for (let i = 0; i < stripeColors.length; i++) {
    ctx.fillStyle = stripeColors[i];
    ctx.beginPath();
    ctx.roundRect(-340 + i * stripeW, -345, stripeW + 1, 56, i === 0 ? [48, 0, 0, 14] : i === stripeColors.length - 1 ? [0, 48, 14, 0] : [0, 0, 14, 14]);
    ctx.fill();
  }

  // Bay interior shadow
  ctx.fillStyle = '#D9EEF9';
  ctx.beginPath();
  ctx.roundRect(-290, -270, 580, 275, [44, 44, 0, 0]);
  ctx.fill();
  ctx.restore();

  // Wet blue-gray asphalt pavement
  const roadGrad = ctx.createLinearGradient(0, roadY, 0, b.bottom);
  roadGrad.addColorStop(0, '#8FA8B8');
  roadGrad.addColorStop(1, '#688294');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(b.left, roadY, width, b.bottom - roadY);

  // Curb highlight
  ctx.fillStyle = '#CBD8E0';
  ctx.fillRect(b.left, roadY - 8, width, 12);

  // Soft water puddle reflection on floor
  ctx.fillStyle = 'rgba(180, 232, 255, 0.35)';
  ctx.beginPath();
  ctx.ellipse(640, roadY + 72, 290, 28, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(-36, 8, 28, 0, Math.PI * 2);
  ctx.arc(0, -4, 38, 0, Math.PI * 2);
  ctx.arc(40, 8, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface VehicleDrawOptions {
  wheelRot?: number;
  mudSpots?: MudSpot[];
  foamPuffs?: FoamPuff[];
  honkFlash?: number;
  cleanShine?: boolean;
}

export function drawVehicle(
  ctx: CanvasRenderingContext2D,
  id: VehicleId,
  cx: number,
  cy: number,
  scale: number,
  time: number,
  options?: VehicleDrawOptions
): void {
  const wheelRot = options?.wheelRot ?? 0;
  const honkFlash = options?.honkFlash ?? 0;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(38, 50, 56, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 96, 215, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  const spriteKey = VEHICLE_SPRITES[id];
  const vehicleSprite = spriteKey ? getSprite(spriteKey) : null;
  if (vehicleSprite) {
    const drawW = 450;
    const drawH = drawW * (vehicleSprite.naturalHeight / vehicleSprite.naturalWidth);
    ctx.drawImage(vehicleSprite, -drawW * 0.5, -drawH * 0.5 - 38, drawW, drawH);
    if (honkFlash > 0) {
      drawHeadlightGlow(ctx, 206, 20, honkFlash);
    }
  } else {
    switch (id) {
      case 'firetruck':
        drawFireTruckBody(ctx, time, wheelRot, honkFlash);
        break;
      case 'tractor':
        drawTractorBody(ctx, time, wheelRot, honkFlash);
        break;
      case 'police':
        drawPoliceCarBody(ctx, time, wheelRot, honkFlash);
        break;
      case 'dumptruck':
        drawDumpTruckBody(ctx, wheelRot, honkFlash);
        break;
    }
  }

  // Mud splatters
  if (options?.mudSpots) {
    const mudSprite = getSprite('fx-mud');
    for (const m of options.mudSpots) {
      if (m.clean >= 1) continue;
      const alpha = Math.pow(1 - m.clean, 0.85);
      const shrink = 1 - m.clean * 0.4;
      const meltY = m.clean * 16;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(m.ox, m.oy + meltY);
      ctx.rotate(m.rot);
      if (mudSprite) {
        const size = m.r * 2.55 * shrink;
        ctx.drawImage(mudSprite, -size * 0.5, -size * 0.5, size, size);
      } else {
        const r = m.r * shrink;
        ctx.fillStyle = '#795548';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.arc(-r * 0.55, r * 0.25, r * 0.52, 0, Math.PI * 2);
        ctx.arc(r * 0.52, -r * 0.2, r * 0.48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#5D4037';
        ctx.beginPath();
        ctx.arc(r * 0.15, r * 0.15, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Soap foam puffs
  if (options?.foamPuffs) {
    const foamSprite = getSprite('fx-foam');
    for (const f of options.foamPuffs) {
      if (f.rinsed >= 1) continue;
      const alpha = 1 - f.rinsed;
      const breathe = 1 + Math.sin(time * 3.5 + f.ox * 0.1) * 0.05;
      const shrink = (1 - f.rinsed * 0.4) * breathe;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(f.ox, f.oy);
      ctx.rotate(f.rot);
      if (foamSprite) {
        const size = f.r * 2.65 * shrink;
        ctx.drawImage(foamSprite, -size * 0.5, -size * 0.5, size, size);
      } else {
        const r = f.r * shrink;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#B3E5FC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E1F5FE';
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.28, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Clean sparkle glints
  if (options?.cleanShine) {
    const pts = [
      [-150, -55, 0],
      [20, -105, 1.4],
      [160, -45, 2.8],
      [-40, 20, 4.1]
    ];
    for (const [sx, sy, phase] of pts) {
      const s = Math.max(0, Math.sin(time * 4.5 + phase));
      if (s < 0.2) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(s, s);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(5, -5);
      ctx.lineTo(18, 0);
      ctx.lineTo(5, 5);
      ctx.lineTo(0, 18);
      ctx.lineTo(-5, 5);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-5, -5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawWheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  ctx.fillStyle = '#263238';
  ctx.strokeStyle = '#11181C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ECEFF1';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#90A4AE';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeadlightGlow(ctx: CanvasRenderingContext2D, x: number, y: number, flash: number): void {
  if (flash <= 0.05) return;
  ctx.save();
  ctx.globalAlpha = flash * 0.75;
  ctx.fillStyle = '#FFF59D';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 95, y - 35);
  ctx.lineTo(x + 95, y + 35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFireTruckBody(
  ctx: CanvasRenderingContext2D,
  time: number,
  wheelRot: number,
  honkFlash: number
): void {
  // Ladder on top
  ctx.fillStyle = '#CFD8DC';
  ctx.strokeStyle = '#607D8B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-185, -92, 230, 22, 8);
  ctx.fill();
  ctx.stroke();
  for (let rx = -165; rx <= 20; rx += 26) {
    ctx.fillRect(rx, -92, 6, 22);
  }

  // Flashing blue/red siren
  const sirenOn = Math.sin(time * 10) > 0;
  ctx.fillStyle = sirenOn ? '#29B6F6' : '#FF5252';
  ctx.beginPath();
  ctx.roundRect(75, -104, 34, 24, 12);
  ctx.fill();
  ctx.stroke();

  // Truck body
  const bodyGrad = ctx.createLinearGradient(0, -82, 0, 58);
  bodyGrad.addColorStop(0, '#FF5E4D');
  bodyGrad.addColorStop(1, '#C62828');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#7F0000';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-200, -68, 400, 126, [24, 36, 18, 18]);
  ctx.fill();
  ctx.stroke();

  // Cab window
  ctx.fillStyle = '#B3E5FC';
  ctx.strokeStyle = '#37474F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(75, -52, 92, 54, [10, 22, 10, 10]);
  ctx.fill();
  ctx.stroke();

  // White stripe + yellow roll-up door
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-195, 16, 390, 16);
  ctx.fillStyle = '#ECEFF1';
  ctx.strokeStyle = '#90A4AE';
  ctx.beginPath();
  ctx.roundRect(-168, -42, 180, 48, 10);
  ctx.fill();
  ctx.stroke();

  // Headlight
  ctx.fillStyle = '#FFF176';
  ctx.beginPath();
  ctx.arc(192, 24, 14, 0, Math.PI * 2);
  ctx.fill();
  drawHeadlightGlow(ctx, 196, 24, honkFlash);

  drawWheel(ctx, -115, 58, 42, wheelRot);
  drawWheel(ctx, 115, 58, 42, wheelRot);
}

function drawTractorBody(
  ctx: CanvasRenderingContext2D,
  _time: number,
  wheelRot: number,
  honkFlash: number
): void {
  // Smokestack pipe
  ctx.fillStyle = '#546E7A';
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(85, -108, 22, 62, 8);
  ctx.fill();
  ctx.stroke();

  // Cab roof & window
  ctx.fillStyle = '#66BB6A';
  ctx.strokeStyle = '#1B5E20';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-155, -108, 155, 96, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#B3E5FC';
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-135, -90, 112, 64, 14);
  ctx.fill();
  ctx.stroke();

  // Hood
  const hoodGrad = ctx.createLinearGradient(0, -48, 0, 52);
  hoodGrad.addColorStop(0, '#66BB6A');
  hoodGrad.addColorStop(1, '#2E7D32');
  ctx.fillStyle = hoodGrad;
  ctx.strokeStyle = '#1B5E20';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-170, -42, 345, 92, [18, 28, 18, 18]);
  ctx.fill();
  ctx.stroke();

  // Yellow stripe
  ctx.fillStyle = '#FFD166';
  ctx.fillRect(-10, -10, 180, 14);

  ctx.fillStyle = '#FFF176';
  ctx.beginPath();
  ctx.arc(170, 12, 13, 0, Math.PI * 2);
  ctx.fill();
  drawHeadlightGlow(ctx, 174, 12, honkFlash);

  // Big back tractor wheel + smaller front wheel
  drawWheel(ctx, -102, 46, 56, wheelRot);
  drawWheel(ctx, 118, 60, 36, wheelRot * 1.4);
}

function drawPoliceCarBody(
  ctx: CanvasRenderingContext2D,
  time: number,
  wheelRot: number,
  honkFlash: number
): void {
  // Flashing lightbar
  const flash = Math.sin(time * 12) > 0;
  ctx.fillStyle = flash ? '#29B6F6' : '#FF5252';
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-30, -102, 56, 22, 10);
  ctx.fill();
  ctx.stroke();

  // Upper cabin
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1A237E';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-118, -82, 225, 76, 30);
  ctx.fill();
  ctx.stroke();

  // Windows
  ctx.fillStyle = '#B3E5FC';
  ctx.strokeStyle = '#37474F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-96, -68, 82, 48, 12);
  ctx.roundRect(-2, -68, 86, 48, 12);
  ctx.fill();
  ctx.stroke();

  // Main blue body + white door
  const bodyGrad = ctx.createLinearGradient(0, -24, 0, 56);
  bodyGrad.addColorStop(0, '#42A5F5');
  bodyGrad.addColorStop(1, '#1565C0');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#0D47A1';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-200, -24, 400, 82, [20, 30, 18, 18]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-75, -18, 145, 68, 10);
  ctx.fill();

  // Star emblem
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(0, 16, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFF176';
  ctx.beginPath();
  ctx.arc(192, 18, 13, 0, Math.PI * 2);
  ctx.fill();
  drawHeadlightGlow(ctx, 196, 18, honkFlash);

  drawWheel(ctx, -112, 58, 40, wheelRot);
  drawWheel(ctx, 118, 58, 40, wheelRot);
}

function drawDumpTruckBody(
  ctx: CanvasRenderingContext2D,
  wheelRot: number,
  honkFlash: number
): void {
  // Dump bed
  const bedGrad = ctx.createLinearGradient(0, -96, 0, 18);
  bedGrad.addColorStop(0, '#FFD54F');
  bedGrad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = bedGrad;
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-205, -88);
  ctx.lineTo(35, -88);
  ctx.lineTo(35, 22);
  ctx.lineTo(-185, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cab
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.roundRect(35, -62, 148, 88, [16, 30, 14, 14]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#B3E5FC';
  ctx.strokeStyle = '#37474F';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(68, -46, 94, 48, [10, 18, 10, 10]);
  ctx.fill();
  ctx.stroke();

  // Chassis
  ctx.fillStyle = '#455A64';
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-195, 18, 390, 40, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF176';
  ctx.beginPath();
  ctx.arc(185, 34, 13, 0, Math.PI * 2);
  ctx.fill();
  drawHeadlightGlow(ctx, 188, 34, honkFlash);

  drawWheel(ctx, -112, 58, 42, wheelRot);
  drawWheel(ctx, 112, 58, 42, wheelRot);
}

export function drawWaterHose(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spraying: boolean,
  time = 0,
  showCord = true
): void {
  ctx.save();
  ctx.translate(x, y);

  // Smooth rubber hose going toward off-screen bottom-right
  if (showCord) {
    const endX = Math.max(160, 1340 - x);
    const endY = Math.max(150, 680 - y);
    ctx.strokeStyle = '#1E88E5';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, 32);
    ctx.bezierCurveTo(60, 110, endX * 0.45, endY + 40, endX, endY);
    ctx.stroke();

    ctx.strokeStyle = '#64B5F6';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(26, 30);
    ctx.bezierCurveTo(60, 108, endX * 0.45, endY + 38, endX, endY - 2);
    ctx.stroke();
  }

  // Animated pressurized water spray fan shooting toward bottom-left
  if (spraying) {
    const nozX = -38;
    const nozY = 14;
    const coneLen = 145;

    ctx.save();
    const sprayGrad = ctx.createLinearGradient(nozX, nozY, nozX - coneLen, nozY + 85);
    sprayGrad.addColorStop(0, 'rgba(180, 238, 255, 0.72)');
    sprayGrad.addColorStop(0.65, 'rgba(125, 218, 255, 0.42)');
    sprayGrad.addColorStop(1, 'rgba(225, 248, 255, 0)');
    ctx.fillStyle = sprayGrad;
    ctx.beginPath();
    ctx.moveTo(nozX + 6, nozY - 12);
    ctx.lineTo(nozX - coneLen - 16, nozY + 42);
    ctx.quadraticCurveTo(nozX - coneLen, nozY + 95, nozX - coneLen + 36, nozY + 114);
    ctx.lineTo(nozX - 4, nozY + 14);
    ctx.closePath();
    ctx.fill();

    // Animated jet streaks
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const spread = -0.35 + (i / 6) * 0.65;
      const angle = Math.PI * 0.8 + spread;
      const phase = (time * 320 + i * 28) % 120;
      const startDist = phase;
      const len = 26 + (i % 3) * 8;
      const x1 = nozX + Math.cos(angle) * startDist;
      const y1 = nozY + Math.sin(angle) * startDist;
      const x2 = nozX + Math.cos(angle) * (startDist + len);
      const y2 = nozY + Math.sin(angle) * (startDist + len);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(129, 212, 250, 0.88)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Impact splash ring
    const splashPulse = 0.6 + Math.sin(time * 22) * 0.3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(nozX - 96, nozY + 70, 26 * splashPulse, 13 * splashPulse, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Slight spray vibration when trigger is held
  const jitterX = spraying ? Math.sin(time * 48) * 1.5 : 0;
  const jitterY = spraying ? Math.cos(time * 52) * 1.5 : 0;
  ctx.translate(jitterX, jitterY);

  const showerSprite = getSprite('tool-shower');
  if (showerSprite) {
    ctx.drawImage(showerSprite, -58, -56, 116, 116);
    ctx.restore();
    return;
  }

  // Vector fallback nozzle
  ctx.rotate(-0.45);
  ctx.fillStyle = '#0288D1';
  ctx.strokeStyle = '#01579B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-34, -14, 62, 28, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawYellowSponge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scrubbing = false,
  time = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  if (scrubbing) {
    const sx = 1 + Math.sin(time * 24) * 0.09;
    const sy = 1 - Math.sin(time * 24) * 0.08;
    ctx.scale(sx, sy);
    ctx.rotate(Math.sin(time * 18) * 0.08);
  }

  const spongeSprite = getSprite('tool-sponge');
  if (spongeSprite) {
    ctx.drawImage(spongeSprite, -56, -56, 112, 112);
    ctx.restore();
    return;
  }

  ctx.rotate(-0.18);
  ctx.fillStyle = 'rgba(93, 64, 55, 0.2)';
  ctx.beginPath();
  ctx.roundRect(-48, -22, 96, 56, 18);
  ctx.fill();

  const spGrad = ctx.createLinearGradient(0, -28, 0, 28);
  spGrad.addColorStop(0, '#FFF176');
  spGrad.addColorStop(1, '#FBC02D');
  ctx.fillStyle = spGrad;
  ctx.strokeStyle = '#C98A1C';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-48, -28, 96, 56, 18);
  ctx.fill();
  ctx.stroke();

  // Sponge pores
  ctx.fillStyle = 'rgba(217, 138, 20, 0.45)';
  for (const [px, py, pr] of [
    [-24, -8, 5],
    [4, -12, 4],
    [26, 2, 5.5],
    [-10, 12, 4.5],
    [14, 14, 3.5]
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
