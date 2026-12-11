export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;

export class Viewport {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;

  public cssWidth = 1280;
  public cssHeight = 720;
  public dpr = 1;
  public scale = 1;
  public offsetX = 0;
  public offsetY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.cssWidth = Math.max(1, rect.width || window.innerWidth);
    this.cssHeight = Math.max(1, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.cssWidth * this.dpr);
    this.canvas.height = Math.round(this.cssHeight * this.dpr);

    this.scale = Math.min(this.cssWidth / VIRTUAL_WIDTH, this.cssHeight / VIRTUAL_HEIGHT);
    this.offsetX = (this.cssWidth - VIRTUAL_WIDTH * this.scale) * 0.5;
    this.offsetY = (this.cssHeight - VIRTUAL_HEIGHT * this.scale) * 0.5;
  }

  public screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale
    };
  }

  /**
   * Returns the visible world-space bounds extending past [0..1280, 0..720]
   * so backgrounds can fill edge-to-edge without black bars.
   */
  public getVisibleWorldBounds(): { left: number; top: number; right: number; bottom: number } {
    const left = -this.offsetX / this.scale;
    const top = -this.offsetY / this.scale;
    const right = VIRTUAL_WIDTH + this.offsetX / this.scale;
    const bottom = VIRTUAL_HEIGHT + this.offsetY / this.scale;
    return { left, top, right, bottom };
  }

  public beginFrame(): void {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);
    this.ctx.translate(this.offsetX, this.offsetY);
    this.ctx.scale(this.scale, this.scale);
  }
}
