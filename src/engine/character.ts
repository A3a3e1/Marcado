import { getSprite } from './sprites';

export type CharacterMood = 'idle' | 'eating' | 'blowing' | 'celebrate';

export class TastingCharacter {
  private mood: CharacterMood = 'idle';
  private moodTimer = 0;
  private time = 0;

  public reset(): void {
    this.mood = 'idle';
    this.moodTimer = 0;
    this.time = 0;
  }

  public triggerEat(): void {
    this.mood = 'eating';
    this.moodTimer = 0.85;
  }

  public triggerBlow(): void {
    this.mood = 'blowing';
    this.moodTimer = 0.65;
  }

  public celebrate(): void {
    this.mood = 'celebrate';
    this.moodTimer = 0;
  }

  public update(dt: number): void {
    this.time += dt;
    if ((this.mood === 'eating' || this.mood === 'blowing') && this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0) {
        this.mood = 'idle';
        this.moodTimer = 0;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1): void {
    const isEating = this.mood === 'eating';
    const isBlowing = this.mood === 'blowing';
    const isCelebrating = this.mood === 'celebrate';

    const bob = isCelebrating
      ? Math.abs(Math.sin(this.time * 7)) * -24
      : isEating
        ? Math.sin(this.time * 18) * 6
        : Math.sin(this.time * 2.4) * 5;
    const tilt = isCelebrating
      ? Math.sin(this.time * 7) * 0.07
      : isEating
        ? Math.sin(this.time * 14) * 0.04
        : 0;

    const sprite = getSprite('teddy-chef');
    if (sprite) {
      const chewStretch = isEating ? 1 + Math.sin(this.time * 22) * 0.05 : 1 + Math.sin(this.time * 2.4) * 0.015;
      const sx = scale * chewStretch;
      const sy = scale * (2 - chewStretch);

      ctx.save();
      ctx.translate(x, y + bob);
      ctx.rotate(tilt);
      ctx.scale(sx, sy);

      // Shadow on counter
      ctx.fillStyle = 'rgba(93, 64, 55, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 148 - bob * 0.4, 98, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(sprite, -155, -165, 310, 310);

      // Animated wind puff lines when blowing candles
      if (isBlowing) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        for (const [wy, len] of [
          [-24, 52],
          [-10, 68],
          [4, 48]
        ]) {
          ctx.beginPath();
          ctx.moveTo(-75, wy);
          ctx.quadraticCurveTo(-75 - len * 0.5, wy - 8, -75 - len, wy);
          ctx.stroke();
        }
      }

      // Celebratory little sparkle stars around teddy chef
      if (isCelebrating || isEating) {
        ctx.fillStyle = '#FFD166';
        for (let i = 0; i < 3; i++) {
          const a = this.time * 3 + i * 2.1;
          const ox = Math.cos(a) * 120;
          const oy = -110 + Math.sin(a * 1.4) * 28;
          ctx.beginPath();
          ctx.arc(ox, oy, isCelebrating ? 7 : 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      return;
    }

    // Fallback procedural teddy while PNG loads
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(93, 64, 55, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 138 - bob * 0.4, 96, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#C98A55';
    ctx.strokeStyle = '#6D4322';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 72, 82, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CFD8DC';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-52, 24, 104, 92, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D99B66';
    ctx.strokeStyle = '#6D4322';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -24, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
