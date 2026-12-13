import { audio } from '../../engine/audio';
import { TastingCharacter } from '../../engine/character';
import {
  drawEndDishButtons,
  END_HOME_BTN,
  END_REPLAY_BTN,
  hitTestCircle
} from '../../engine/drawing';
import { PointerState } from '../../engine/input';
import { DishStep, FlowContext } from '../shared/StepTypes';
import {
  drawFullIceCream,
  drawIceCreamContainer,
  drawIceCreamIcon,
  drawIceToppingItem,
  drawScoop
} from './iceCreamRenderer';
import {
  CONE_TYPES,
  ConeType,
  getScoopColors,
  ICE_TOPPINGS,
  IceCreamState,
  IceToppingType,
  SCOOP_FLAVORS,
  ScoopFlavor
} from './iceCreamState';

const CONE_CARDS: { type: ConeType; x: number; y: number; w: number; h: number }[] = CONE_TYPES.map(
  (type, idx) => ({
    type,
    x: 290 + idx * 350,
    y: 385,
    w: 270,
    h: 340
  })
);

export class ConePickStep implements DishStep {
  private readonly state: IceCreamState;
  private ctx!: FlowContext;
  private time = 0;

  constructor(state: IceCreamState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.time = 0;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: CONE_CARDS[0].x, y1: CONE_CARDS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false;
  }

  public update(dt: number): void {
    this.time += dt;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < CONE_CARDS.length; i++) {
      const c = CONE_CARDS[i];
      const bob = Math.sin(this.time * 2.5 + i) * 5;
      ctx.save();
      ctx.translate(c.x, c.y + bob);

      ctx.fillStyle = 'rgba(93, 64, 55, 0.16)';
      ctx.beginPath();
      ctx.roundRect(-c.w * 0.5, -c.h * 0.5 + 10, c.w, c.h, 36);
      ctx.fill();

      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = '#FF9EBB';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h, 36);
      ctx.fill();
      ctx.stroke();

      drawIceCreamContainer(ctx, c.type, 0, -40, 1.05);
      ctx.restore();
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const c of CONE_CARDS) {
      if (
        p.x >= c.x - c.w * 0.5 &&
        p.x <= c.x + c.w * 0.5 &&
        p.y >= c.y - c.h * 0.5 &&
        p.y <= c.y + c.h * 0.5
      ) {
        this.state.coneType = c.type;
        audio.playPop(1.15);
        this.ctx.particles.burst(c.x, c.y, 14, ['#FFD166', '#FF8FAB', '#8CE0B8'], {
          shape: 'star',
          minSize: 7,
          maxSize: 14
        });
        this.ctx.advance();
        return;
      }
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}

const SCOOP_TUBS: { flavor: ScoopFlavor; x: number; y: number; r: number }[] = SCOOP_FLAVORS.map(
  (flavor, idx) => ({
    flavor,
    x: 225 + idx * 185,
    y: 565,
    r: 62
  })
);

export class ScoopStep implements DishStep {
  private readonly state: IceCreamState;
  private ctx!: FlowContext;
  private dragging: {
    flavor: ScoopFlavor;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  constructor(state: IceCreamState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.dragging = null;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: SCOOP_TUBS[0].x, y1: SCOOP_TUBS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.scoops.length >= 1;
  }

  public update(dt: number): void {
    for (const s of this.state.scoops) {
      if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - dt * 3);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawFullIceCream(ctx, this.state, 640, 325, 0.92);

    for (const tub of SCOOP_TUBS) {
      const { main, shade } = getScoopColors(tub.flavor);
      ctx.save();
      ctx.translate(tub.x, tub.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, tub.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = shade;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, tub.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.arc(0, 0, tub.r * 0.78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.ellipse(-18, -18, 16, 9, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (this.dragging) {
      drawScoop(ctx, this.dragging.flavor, this.dragging.x, this.dragging.y, 56, false);
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const tub of SCOOP_TUBS) {
      if (hitTestCircle(tub, p.x, p.y, 14)) {
        this.dragging = {
          flavor: tub.flavor,
          x: p.x,
          y: p.y,
          startX: p.x,
          startY: p.y,
          moved: false
        };
        audio.playPop(1.0);
        return;
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    if (!this.dragging) return;
    this.dragging.x = p.x;
    this.dragging.y = p.y;
    if (Math.hypot(p.x - this.dragging.startX, p.y - this.dragging.startY) > 18) {
      this.dragging.moved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    if (!this.dragging) return;
    const d = this.dragging;
    this.dragging = null;

    if (!d.moved || Math.hypot(p.x - 640, p.y - 300) < 250) {
      if (this.state.scoops.length >= 4) {
        this.state.scoops.shift();
      }
      this.state.scoops.push({ flavor: d.flavor, bounce: 1 });
      audio.playPop(1.1 + this.state.scoops.length * 0.08);
      const { main } = getScoopColors(d.flavor);
      this.ctx.particles.burst(640, 320 - this.state.scoops.length * 50, 8, [main, '#FFFFFF'], {
        shape: 'star',
        minSize: 6,
        maxSize: 11,
        life: 0.45
      });
    }
  }
}

const TOP_BOWLS: { type: IceToppingType; x: number; y: number; r: number }[] = ICE_TOPPINGS.map(
  (type, idx) => ({
    type,
    x: 225 + idx * 185,
    y: 565,
    r: 62
  })
);

export class IceCreamTopStep implements DishStep {
  private readonly state: IceCreamState;
  private ctx!: FlowContext;
  private dragging: {
    type: IceToppingType;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null = null;

  constructor(state: IceCreamState) {
    this.state = state;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.dragging = null;
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: TOP_BOWLS[0].x, y1: TOP_BOWLS[0].y });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return this.state.hasSyrup || this.state.toppings.length >= 1;
  }

  public update(dt: number): void {
    for (const t of this.state.toppings) {
      if (t.bounce > 0) t.bounce = Math.max(0, t.bounce - dt * 3);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawFullIceCream(ctx, this.state, 640, 325, 0.92);

    for (const bowl of TOP_BOWLS) {
      ctx.save();
      ctx.translate(bowl.x, bowl.y);
      ctx.fillStyle = 'rgba(93, 64, 55, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 8, bowl.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#90CAF9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, bowl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawIceToppingItem(ctx, bowl.type, 0, 0, 1.3);
      ctx.restore();
    }

    if (this.dragging) {
      drawIceToppingItem(ctx, this.dragging.type, this.dragging.x, this.dragging.y, 1.5);
    }
  }

  public onPointerDown(p: PointerState): void {
    for (const bowl of TOP_BOWLS) {
      if (hitTestCircle(bowl, p.x, p.y, 14)) {
        this.dragging = {
          type: bowl.type,
          x: p.x,
          y: p.y,
          startX: p.x,
          startY: p.y,
          moved: false
        };
        audio.playPop(1.0);
        return;
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    if (!this.dragging) return;
    this.dragging.x = p.x;
    this.dragging.y = p.y;
    if (Math.hypot(p.x - this.dragging.startX, p.y - this.dragging.startY) > 18) {
      this.dragging.moved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    if (!this.dragging) return;
    const d = this.dragging;
    this.dragging = null;

    if (d.moved && Math.hypot(p.x - 640, p.y - 260) > 250) return;

    if (d.type === 'syrup') {
      this.state.hasSyrup = true;
      audio.playSplash();
      this.ctx.particles.burst(640, 230, 10, ['#6D3B2E', '#FFD166'], {
        minSize: 5,
        maxSize: 10,
        life: 0.45
      });
      return;
    }

    if (this.state.toppings.length >= 16) {
      this.state.toppings.shift();
    }
    this.state.toppings.push({
      type: d.type,
      nx: (Math.random() - 0.5) * 1.4,
      ny: (Math.random() - 0.5) * 0.9,
      bounce: 1
    });
    audio.playPop(1.2);
    this.ctx.particles.burst(640, 220, 7, ['#FFD166', '#FF8FAB'], {
      shape: 'star',
      minSize: 5,
      maxSize: 10,
      life: 0.45
    });
  }
}

const ICE_EAT_X = 515;

export class IceCreamEatStep implements DishStep {
  private readonly state: IceCreamState;
  private readonly onReplay: () => void;
  private readonly onGoHome: () => void;
  private readonly character = new TastingCharacter();
  private ctx!: FlowContext;

  private eatenScoops = 0;
  private topScoopBites = 0;
  private coneBites = 0;
  private bounce = 0;
  private finished = false;
  private time = 0;

  constructor(state: IceCreamState, onReplay: () => void, onGoHome: () => void) {
    this.state = state;
    this.onReplay = onReplay;
    this.onGoHome = onGoHome;
  }

  public enter(ctx: FlowContext): void {
    this.ctx = ctx;
    this.eatenScoops = 0;
    this.topScoopBites = 0;
    this.coneBites = 0;
    this.bounce = 0;
    this.finished = false;
    this.time = 0;
    this.character.reset();
    this.ctx.hint.setEnabled(true);
    this.ctx.hint.setConfig({ mode: 'tap', x1: ICE_EAT_X, y1: 310 });
  }

  public exit(): void {
    this.ctx.hint.setConfig(null);
  }

  public isReadyToAdvance(): boolean {
    return false;
  }

  public update(dt: number): void {
    this.time += dt;
    this.character.update(dt);
    if (this.bounce > 0) this.bounce = Math.max(0, this.bounce - dt * 3.5);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.character.render(ctx, 1045, 415, 0.95);

    if (!this.finished) {
      const scale = 1.08 + Math.sin(this.bounce * Math.PI * 3) * 0.06 * this.bounce;
      drawFullIceCream(
        ctx,
        this.state,
        ICE_EAT_X,
        415,
        scale,
        this.eatenScoops,
        this.topScoopBites,
        this.coneBites
      );
    } else {
      drawEndDishButtons(ctx, this.time, drawIceCreamIcon, 'dish-icecream');
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.finished) {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y, 12)) {
        audio.playPop(1.15);
        this.onReplay();
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y, 12)) {
        audio.playPop(1.0);
        this.onGoHome();
      }
      return;
    }

    if (Math.hypot(p.x - ICE_EAT_X, p.y - 360) > 270) return;

    this.bounce = 1;
    this.character.triggerEat();
    if (this.eatenScoops < this.state.scoops.length) {
      this.topScoopBites++;
      if (this.topScoopBites >= 3) {
        this.topScoopBites = 0;
        this.eatenScoops++;
      }
      audio.playSlurp();
      this.ctx.particles.burst(p.x, p.y, 10, ['#FF8FAB', '#FFF5CC', '#8CE0B8'], {
        shape: 'star',
        minSpeed: 70,
        maxSpeed: 210,
        minSize: 6,
        maxSize: 12
      });
    } else {
      this.coneBites++;
      audio.playCrunch();
      this.ctx.particles.burst(ICE_EAT_X, 460 + this.coneBites * 18, 12, ['#E6A964', '#FFFFFF'], {
        shape: 'crumb',
        minSpeed: 80,
        maxSpeed: 220,
        minSize: 6,
        maxSize: 13
      });
      if (this.coneBites >= 3) {
        this.finished = true;
        this.character.celebrate();
        this.ctx.hint.setConfig(null);
        audio.playFanfare();
        this.ctx.particles.confetti(640, 340, 64);
      }
    }
  }

  public onPointerMove(_p: PointerState): void {}
  public onPointerUp(_p: PointerState): void {}
}
