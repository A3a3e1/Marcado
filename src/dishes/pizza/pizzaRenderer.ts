import { getSprite, SpriteKey } from '../../engine/sprites';
import { PizzaState, ToppingType } from './pizzaState';

export interface PizzaDrawOptions {
  /** Optional slice visibility flags (6 slices) for EatStep */
  slicesPresent?: boolean[];
  /** Optional per-slice bite counts (0 = whole, 1 = half-eaten, 2+ = gone) */
  slicesBites?: number[];
  /** Scale multiplier */
  scale?: number;
  /** Draw slice cut lines */
  showSliceLines?: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, clamped));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, clamped));
  const bl = Math.round(lerp(a & 255, b & 255, clamped));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function drawPizza(
  ctx: CanvasRenderingContext2D,
  state: PizzaState,
  cx: number,
  cy: number,
  radius: number,
  options?: PizzaDrawOptions
): void {
  const scale = options?.scale ?? 1;
  const bake = state.bakeProgress;
  const slices = options?.slicesPresent;
  const bites = options?.slicesBites;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (bites) {
    for (let i = 0; i < 6; i++) {
      const b = bites[i] ?? 0;
      if (b >= 3) continue;
      const startAngle = (i * Math.PI) / 3 - Math.PI / 2;
      const endAngle = startAngle + Math.PI / 3;
      ctx.save();
      ctx.beginPath();
      if (b === 0) {
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius + 16, startAngle, endAngle);
      } else {
        // Scalloped bite taken progressively from tip outward (b=1, b=2)
        const biteR = b === 1 ? radius * 0.34 : radius * 0.64;
        const midA = (startAngle + endAngle) * 0.5;
        ctx.arc(0, 0, radius + 16, startAngle, endAngle);
        ctx.lineTo(Math.cos(endAngle) * biteR, Math.sin(endAngle) * biteR);
        ctx.quadraticCurveTo(
          Math.cos(midA + 0.16) * (biteR + 22),
          Math.sin(midA + 0.16) * (biteR + 22),
          Math.cos(midA) * (biteR + 6),
          Math.sin(midA) * (biteR + 6)
        );
        ctx.quadraticCurveTo(
          Math.cos(midA - 0.16) * (biteR + 22),
          Math.sin(midA - 0.16) * (biteR + 22),
          Math.cos(startAngle) * biteR,
          Math.sin(startAngle) * biteR
        );
      }
      ctx.closePath();
      ctx.clip();
      drawPizzaCore(ctx, state, radius, bake, false);
      ctx.restore();
    }
  } else if (slices) {
    for (let i = 0; i < 6; i++) {
      if (!slices[i]) continue;
      const startAngle = (i * Math.PI) / 3 - Math.PI / 2;
      const endAngle = startAngle + Math.PI / 3;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius + 16, startAngle, endAngle);
      ctx.closePath();
      ctx.clip();
      drawPizzaCore(ctx, state, radius, bake, false);
      ctx.restore();
    }
  } else {
    drawPizzaCore(ctx, state, radius, bake, options?.showSliceLines ?? false);
  }

  ctx.restore();
}

function drawPizzaCore(
  ctx: CanvasRenderingContext2D,
  state: PizzaState,
  radius: number,
  bake: number,
  showSliceLines: boolean
): void {
  // Drop shadow
  ctx.fillStyle = 'rgba(78, 52, 46, 0.2)';
  ctx.beginPath();
  ctx.arc(0, 10, radius + 4, 0, Math.PI * 2);
  ctx.fill();

  // Outer puffy crust
  const crustColor = lerpHex('#F5D7A1', '#DDA059', bake);
  const crustRimColor = lerpHex('#E6BE7A', '#B87234', bake);
  const innerDoughColor = lerpHex('#FFF1D0', '#F5CC8A', bake);

  ctx.fillStyle = crustColor;
  ctx.strokeStyle = crustRimColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle baked crust bubbles
  if (bake > 0.1) {
    ctx.save();
    ctx.globalAlpha = bake * 0.45;
    ctx.fillStyle = '#9C5523';
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.25;
      const dist = radius * 0.9;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(ang) * dist,
        Math.sin(ang) * dist,
        10 + (i % 3) * 4,
        6 + (i % 2) * 3,
        ang + Math.PI * 0.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // Inner dough well
  const innerR = radius * 0.83;
  ctx.fillStyle = innerDoughColor;
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();

  // Sauce layer (from offscreen 512x512 canvas)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.clip();
  const sauceSize = radius * 2;
  ctx.drawImage(state.sauceCanvas, -sauceSize * 0.5, -sauceSize * 0.5, sauceSize, sauceSize);
  if (bake > 0.1) {
    ctx.fillStyle = `rgba(180, 60, 20, ${bake * 0.12})`;
    ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
  }
  ctx.restore();

  // Placed toppings
  const toppingRadiusLimit = innerR * 0.88;
  for (const t of state.toppings) {
    const px = t.x * toppingRadiusLimit;
    const py = t.y * toppingRadiusLimit;
    const bounceScale = t.bounce > 0 ? 1 + Math.sin(t.bounce * Math.PI * 4) * 0.22 * t.bounce : 1;
    drawSlicedIngredient(
      ctx,
      t.type,
      px,
      py,
      t.scale * (radius / 210) * bounceScale,
      t.rotation,
      bake
    );
  }

  if (showSliceLines) {
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 70, 30, 0.32)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * radius, Math.sin(ang) * radius);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawWholeIngredient(
  ctx: CanvasRenderingContext2D,
  type: ToppingType,
  x: number,
  y: number,
  scale = 1,
  rotation = 0
): void {
  const spriteMap: Record<ToppingType, SpriteKey> = {
    pepperoni: 'ing-pepperoni',
    tomato: 'ing-tomato',
    cheese: 'ing-cheese',
    mushroom: 'ing-mushroom',
    olive: 'ing-olive'
  };
  const sprite = getSprite(spriteMap[type]);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);

  if (sprite) {
    const size = type === 'olive' ? 76 : 90;
    ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
    ctx.restore();
    return;
  }

  switch (type) {
    case 'pepperoni': {
      // Whole salami link
      ctx.fillStyle = '#B83228';
      ctx.strokeStyle = '#6E1C16';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-58, -24, 116, 48, 24);
      ctx.fill();
      ctx.stroke();

      // Fat speckles
      ctx.fillStyle = '#F7C9B6';
      const spots = [
        [-32, -8, 4],
        [-12, 8, 5],
        [10, -10, 4],
        [30, 6, 4],
        [0, 0, 3.5]
      ];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tied end
      ctx.fillStyle = '#F4DFC8';
      ctx.fillRect(-62, -6, 8, 12);
      break;
    }

    case 'tomato': {
      // Plump tomato
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#9E231B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 4, 42, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glossy highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-14, -8, 11, 6, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // Green stem leaves
      ctx.fillStyle = '#4CAF50';
      ctx.strokeStyle = '#2E7D32';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(8, -24);
      ctx.lineTo(18, -28);
      ctx.lineTo(6, -18);
      ctx.lineTo(0, -14);
      ctx.lineTo(-6, -18);
      ctx.lineTo(-18, -28);
      ctx.lineTo(-8, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cheese': {
      // Cheese wedge
      ctx.fillStyle = '#FFD15C';
      ctx.strokeStyle = '#C98A1C';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-44, 18);
      ctx.lineTo(44, 24);
      ctx.lineTo(44, -8);
      ctx.lineTo(-10, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top face
      ctx.fillStyle = '#FFE28A';
      ctx.beginPath();
      ctx.moveTo(-44, 18);
      ctx.lineTo(44, -8);
      ctx.lineTo(-10, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Holes
      ctx.fillStyle = '#E09D2B';
      ctx.beginPath();
      ctx.arc(8, 10, 6, 0, Math.PI * 2);
      ctx.arc(-14, 12, 4.5, 0, Math.PI * 2);
      ctx.arc(24, 4, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mushroom': {
      // Whole mushroom
      ctx.fillStyle = '#F5E8D8';
      ctx.strokeStyle = '#8D6E63';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-14, 2, 28, 34, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#D7B99D';
      ctx.beginPath();
      ctx.arc(0, 4, 38, Math.PI, 0);
      ctx.quadraticCurveTo(38, 14, 0, 12);
      ctx.quadraticCurveTo(-38, 14, -38, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'olive': {
      // Cluster of 2 shiny black olives
      for (const [ox, oy] of [
        [-14, 4],
        [16, -4]
      ]) {
        ctx.fillStyle = '#2F3242';
        ctx.strokeStyle = '#181A24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 20, 24, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(ox - 6, oy - 8, 5, 8, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }

  ctx.restore();
}

export function drawSlicedIngredient(
  ctx: CanvasRenderingContext2D,
  type: ToppingType,
  x: number,
  y: number,
  scale = 1,
  rotation = 0,
  bakeProgress = 0
): void {
  const spriteMap: Record<ToppingType, SpriteKey> = {
    pepperoni: 'ing-pepperoni',
    tomato: 'ing-tomato-slice',
    cheese: 'ing-cheese',
    mushroom: 'ing-mushroom',
    olive: 'ing-olive'
  };
  const sprite = getSprite(spriteMap[type]);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const meltExpand = type === 'cheese' ? 1 + bakeProgress * 0.24 : 1;
  ctx.scale(scale * meltExpand, scale * meltExpand);

  if (sprite) {
    const size = type === 'olive' ? 34 : type === 'cheese' ? 50 : 46;
    ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
    ctx.restore();
    return;
  }

  switch (type) {
    case 'pepperoni': {
      ctx.fillStyle = lerpHex('#D83B2E', '#B8291E', bakeProgress);
      ctx.strokeStyle = '#8A1F16';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F7C9B6';
      const spots = [
        [-8, -7, 3],
        [7, -6, 2.5],
        [-5, 8, 2.5],
        [8, 7, 3],
        [0, 0, 2]
      ];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'tomato': {
      ctx.fillStyle = '#EF473A';
      ctx.strokeStyle = '#B8281E';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Juicy pulp ring
      ctx.fillStyle = '#FF7A6B';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      // Seeds
      ctx.fillStyle = '#FFE28A';
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(ang) * 9, Math.sin(ang) * 9, 2.6, 1.5, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cheese': {
      ctx.fillStyle = lerpHex('#FFE066', '#FFC93C', bakeProgress);
      ctx.strokeStyle = '#D99B1E';
      ctx.lineWidth = 2;
      if (bakeProgress > 0.2) {
        // Melted gooey cheese blob
        ctx.beginPath();
        ctx.moveTo(-18, -8);
        ctx.quadraticCurveTo(0, -22, 18, -6);
        ctx.quadraticCurveTo(22, 14, 0, 18);
        ctx.quadraticCurveTo(-22, 14, -18, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Crisp shredded cheese strips
        for (const [rx, ry, ang] of [
          [-8, -4, 0.3],
          [4, 2, -0.4],
          [-2, 7, 0.15]
        ]) {
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.roundRect(-14, -4, 28, 8, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      break;
    }

    case 'mushroom': {
      ctx.fillStyle = lerpHex('#EFE1D1', '#D9C0A6', bakeProgress);
      ctx.strokeStyle = '#8D6E63';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-7, 4);
      ctx.lineTo(-7, 17);
      ctx.quadraticCurveTo(0, 20, 7, 17);
      ctx.lineTo(7, 4);
      ctx.quadraticCurveTo(21, 6, 20, -4);
      ctx.arc(0, -4, 20, 0, Math.PI, true);
      ctx.quadraticCurveTo(-21, 6, -7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gill lines
      ctx.strokeStyle = '#A1887F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.lineTo(-7, -4);
      ctx.moveTo(11, 2);
      ctx.lineTo(7, -4);
      ctx.stroke();
      break;
    }

    case 'olive': {
      ctx.fillStyle = '#2D3142';
      ctx.strokeStyle = '#14161F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cutout center
      ctx.fillStyle = '#E6B89C';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function drawPizzaIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#E6A15C';
  ctx.strokeStyle = '#8D4E2A';
  ctx.lineWidth = Math.max(3, r * 0.06);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E84A3C';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();

  const pep = [
    [-0.3, -0.25],
    [0.28, -0.28],
    [0.05, 0.25],
    [-0.35, 0.24],
    [0.36, 0.2]
  ];
  ctx.fillStyle = '#D6362C';
  for (const [px, py] of pep) {
    ctx.beginPath();
    ctx.arc(px * r, py * r, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Basil leaves
  ctx.fillStyle = '#52B788';
  for (const [bx, by, rot] of [
    [-0.08, -0.05, -0.4],
    [0.24, 0.02, 0.6],
    [-0.14, 0.42, 0.2]
  ]) {
    ctx.save();
    ctx.translate(bx * r, by * r);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.09, r * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
