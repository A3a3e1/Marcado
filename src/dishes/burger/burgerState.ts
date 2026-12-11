export type BurgerLayerType = 'patty' | 'cheese' | 'tomato' | 'lettuce' | 'pickle' | 'sauce';

export const BURGER_LAYERS: BurgerLayerType[] = [
  'patty',
  'cheese',
  'tomato',
  'lettuce',
  'pickle',
  'sauce'
];

export interface PlacedBurgerLayer {
  type: BurgerLayerType;
  bounce: number;
}

export class BurgerState {
  public pattyFlipped = false;
  public pattyCooked = 0; // 0..1
  public layers: PlacedBurgerLayer[] = [];

  public reset(): void {
    this.pattyFlipped = false;
    this.pattyCooked = 0;
    this.layers = [];
  }
}
