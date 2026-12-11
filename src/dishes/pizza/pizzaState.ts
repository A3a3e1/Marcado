export type ToppingType = 'pepperoni' | 'tomato' | 'cheese' | 'mushroom' | 'olive';
export type SauceType = 'tomato' | 'cream';

export const TOPPING_LIST: ToppingType[] = [
  'pepperoni',
  'tomato',
  'cheese',
  'mushroom',
  'olive'
];

export interface PlacedTopping {
  type: ToppingType;
  /** Normalized X relative to pizza radius (-1 .. 1) */
  x: number;
  /** Normalized Y relative to pizza radius (-1 .. 1) */
  y: number;
  rotation: number;
  scale: number;
  /** Temporary bounce animation timer (seconds) */
  bounce: number;
}

export class PizzaState {
  public sauceType: SauceType = 'tomato';
  public readonly sauceCanvas: HTMLCanvasElement;
  public readonly sauceCtx: CanvasRenderingContext2D;
  public sauceDone = false;
  public choppedCounts: Record<ToppingType, number>;
  public toppings: PlacedTopping[] = [];
  public bakeProgress = 0;

  constructor() {
    this.sauceCanvas = document.createElement('canvas');
    this.sauceCanvas.width = 512;
    this.sauceCanvas.height = 512;
    const ctx = this.sauceCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not create sauce offscreen canvas');
    }
    this.sauceCtx = ctx;
    this.choppedCounts = {
      pepperoni: 0,
      tomato: 0,
      cheese: 0,
      mushroom: 0,
      olive: 0
    };
  }

  public reset(): void {
    this.sauceType = 'tomato';
    this.sauceCtx.clearRect(0, 0, this.sauceCanvas.width, this.sauceCanvas.height);
    this.sauceDone = false;
    this.choppedCounts = {
      pepperoni: 0,
      tomato: 0,
      cheese: 0,
      mushroom: 0,
      olive: 0
    };
    this.toppings = [];
    this.bakeProgress = 0;
  }

  public fillAllSauce(type: SauceType): void {
    this.sauceType = type;
    const w = this.sauceCanvas.width;
    const h = this.sauceCanvas.height;
    this.sauceCtx.clearRect(0, 0, w, h);
    this.sauceCtx.fillStyle = getSauceColor(type);
    this.sauceCtx.beginPath();
    this.sauceCtx.arc(w * 0.5, h * 0.5, w * 0.44, 0, Math.PI * 2);
    this.sauceCtx.fill();

    // Add gentle herb/shine speckles so auto-filled sauce looks rich
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 + (i % 3) * 0.3;
      const dist = ((i * 37) % 100) / 100 * w * 0.36;
      const sx = w * 0.5 + Math.cos(angle) * dist;
      const sy = h * 0.5 + Math.sin(angle) * dist;
      this.sauceCtx.fillStyle = type === 'tomato' ? 'rgba(255, 160, 120, 0.35)' : 'rgba(255, 255, 255, 0.5)';
      this.sauceCtx.beginPath();
      this.sauceCtx.arc(sx, sy, 8 + (i % 4) * 3, 0, Math.PI * 2);
      this.sauceCtx.fill();
    }
    this.sauceDone = true;
  }
}

export function getSauceColor(type: SauceType): string {
  return type === 'tomato' ? '#E24A3B' : '#FFF1C9';
}

export function getSauceHighlight(type: SauceType): string {
  return type === 'tomato' ? '#F26B5B' : '#FFF9E6';
}
