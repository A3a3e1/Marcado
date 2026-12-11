export type BorschtVeggieType = 'beet' | 'carrot' | 'potato' | 'cabbage' | 'tomato';

export const BORSCHT_VEGGIES: BorschtVeggieType[] = [
  'beet',
  'carrot',
  'potato',
  'cabbage',
  'tomato'
];

export interface PotVeggie {
  type: BorschtVeggieType;
  angle: number;
  dist: number;
  rot: number;
}

export class BorschtState {
  public inPot: PotVeggie[] = [];
  public rubyLevel = 0; // 0 = golden broth, 1 = deep ruby red
  public hasSourCream = false;
  public hasDill = false;

  public reset(): void {
    this.inPot = [];
    this.rubyLevel = 0;
    this.hasSourCream = false;
    this.hasDill = false;
  }
}
