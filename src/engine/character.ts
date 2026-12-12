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
      ? Math.abs(Math.sin(this.time * 7)) * -22
      : Math.sin(this.time * 2.4) * 5;
    const tilt = isCelebrating ? Math.sin(this.time * 7) * 0.06 : 0;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    // Shadow on counter
    ctx.fillStyle = 'rgba(93, 64, 55, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 138 - bob * 0.4, 96, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute teddy body + blue chef apron
    ctx.fillStyle = '#C98A55';
    ctx.strokeStyle = '#6D4322';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 72, 82, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White apron bib
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CFD8DC';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-52, 24, 104, 92, 24);
    ctx.fill();
    ctx.stroke();

    // Ears
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#C98A55';
      ctx.strokeStyle = '#6D4322';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(side * 66, -72, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F3C7A4';
      ctx.beginPath();
      ctx.arc(side * 66, -72, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Round teddy head
    ctx.fillStyle = '#D99B66';
    ctx.strokeStyle = '#6D4322';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -24, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White chef hat
    ctx.save();
    ctx.translate(0, -104);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#B0BEC5';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-28, -16, 24, 0, Math.PI * 2);
    ctx.arc(28, -16, 24, 0, Math.PI * 2);
    ctx.arc(0, -26, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-44, -8, 88, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Snout patch
    ctx.fillStyle = '#F7DEC3';
    ctx.beginPath();
    ctx.ellipse(0, -2, 38, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks
    const cheekSize = isEating || isBlowing ? 18 : 13;
    ctx.fillStyle = 'rgba(255, 115, 130, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-46, -6, cheekSize, cheekSize * 0.72, 0, 0, Math.PI * 2);
    ctx.ellipse(46, -6, cheekSize, cheekSize * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (blinking in idle, happy ^ ^ when eating or celebrating)
    const isBlinking = this.mood === 'idle' && Math.sin(this.time * 1.4) > 0.96;
    ctx.strokeStyle = '#3E2723';
    ctx.fillStyle = '#3E2723';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    if (isEating || isCelebrating) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 30, -28, 10, Math.PI + 0.3, -0.3);
        ctx.stroke();
      }
    } else if (isBlinking) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 30 - 9, -30);
        ctx.lineTo(side * 30 + 9, -30);
        ctx.stroke();
      }
    } else {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 30, -32, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(side * 30 - 3, -35, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3E2723';
      }
    }

    // Cute dark nose
    ctx.fillStyle = '#4E342E';
    ctx.beginPath();
    ctx.ellipse(0, -14, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    if (isBlowing) {
      ctx.fillStyle = '#FF7043';
      ctx.strokeStyle = '#4E342E';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isEating) {
      const chewOpen = (Math.sin(this.time * 22) + 1) * 0.5;
      ctx.fillStyle = '#D84315';
      ctx.strokeStyle = '#4E342E';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 5, 16, 4 + chewOpen * 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isCelebrating) {
      ctx.fillStyle = '#E55353';
      ctx.strokeStyle = '#4E342E';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#4E342E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-8, 2, 8, 0.1, Math.PI - 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, 2, 8, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }

    // Paws
    for (const side of [-1, 1]) {
      const pawLift = isCelebrating
        ? -45 + Math.sin(this.time * 10 + side) * 12
        : isEating
          ? -14 + Math.sin(this.time * 16 + side) * 8
          : 0;
      ctx.fillStyle = '#D99B66';
      ctx.strokeStyle = '#6D4322';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(side * 78, 72 + pawLift, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
