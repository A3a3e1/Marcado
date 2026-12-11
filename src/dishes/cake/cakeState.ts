export type FrostingFlavor = 'strawberry' | 'chocolate' | 'vanilla' | 'blueberry';
export type CakeDecorType = 'strawberry' | 'cherry' | 'sprinkles' | 'star' | 'candle';

export const FROSTING_FLAVORS: FrostingFlavor[] = [
  'strawberry',
  'chocolate',
  'vanilla',
  'blueberry'
];

export const CAKE_DECORS: CakeDecorType[] = [
  'strawberry',
  'cherry',
  'sprinkles',
  'star',
  'candle'
];

export interface PlacedCakeDecor {
  type: CakeDecorType;
  /** Normalized X across cake top (-0.85 .. 0.85) */
  nx: number;
  /** Normalized Y across cake top (-0.65 .. 0.65) */
  ny: number;
  rot: number;
  bounce: number;
}

export class CakeState {
  public frostingFlavor: FrostingFlavor = 'strawberry';
  public frostingProgress = 0; // 0..1 coverage
  public decors: PlacedCakeDecor[] = [];
  public candlesLit = true;
  public bakeRise = 0; // 0..1

  public reset(): void {
    this.frostingFlavor = 'strawberry';
    this.frostingProgress = 0;
    this.decors = [];
    this.candlesLit = true;
    this.bakeRise = 0;
  }
}

export function getFrostingColor(flavor: FrostingFlavor): string {
  switch (flavor) {
    case 'strawberry':
      return '#FF8FAB';
    case 'chocolate':
      return '#6D4C41';
    case 'vanilla':
      return '#FFF6E5';
    case 'blueberry':
      return '#9D8DF1';
  }
}

export function getFrostingShade(flavor: FrostingFlavor): string {
  switch (flavor) {
    case 'strawberry':
      return '#FB6F92';
    case 'chocolate':
      return '#4E342E';
    case 'vanilla':
      return '#FFE8C2';
    case 'blueberry':
      return '#7B68EE';
  }
}
