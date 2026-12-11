import { InputListener, PointerState } from './input';

export interface Scene extends InputListener {
  enter(): void;
  exit(): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
}

export class SceneManager implements InputListener {
  private current: Scene | null = null;
  private next: Scene | null = null;
  private fadeAlpha = 0;
  private fadingOut = false;
  private readonly fadeSpeed = 3.6;

  public switchTo(scene: Scene, immediate = false): void {
    if (immediate || !this.current) {
      this.current?.exit();
      this.current = scene;
      this.current.enter();
      this.next = null;
      this.fadeAlpha = 0;
      this.fadingOut = false;
      return;
    }
    this.next = scene;
    this.fadingOut = true;
  }

  public update(dt: number): void {
    if (this.fadingOut) {
      this.fadeAlpha += dt * this.fadeSpeed;
      if (this.fadeAlpha >= 1) {
        this.fadeAlpha = 1;
        this.fadingOut = false;
        this.current?.exit();
        this.current = this.next;
        this.next = null;
        this.current?.enter();
      }
    } else if (this.fadeAlpha > 0) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * this.fadeSpeed);
    }

    this.current?.update(dt);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    this.current?.render(ctx);

    if (this.fadeAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 244, 224, ${this.fadeAlpha})`;
      ctx.fillRect(-400, -400, 2080, 1520);
      ctx.restore();
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.fadingOut) return;
    this.current?.onPointerDown(p);
  }

  public onPointerMove(p: PointerState): void {
    if (this.fadingOut) return;
    this.current?.onPointerMove(p);
  }

  public onPointerUp(p: PointerState): void {
    if (this.fadingOut) return;
    this.current?.onPointerUp(p);
  }
}
