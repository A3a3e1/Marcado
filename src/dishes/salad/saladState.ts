export type SaladItemType = 'lettuce' | 'tomato' | 'carrot' | 'pickle' | 'olive' | 'cheese';

export const SALAD_ITEMS: SaladItemType[] = [
  'lettuce',
  'tomato',
  'carrot',
  'pickle',
  'olive',
  'cheese'
];

export interface PlacedSaladItem {
  type: SaladItemType;
  angle: number;
  dist: number;
  rot: number;
  bounce: number;
}

export class SaladState {
  public inBowl: PlacedSaladItem[] = [];
  public hasOil = false;

  public reset(): void {
    this.inBowl = [];
    this.hasOil = false;
  }
}
