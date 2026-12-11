export type PancakeToppingType = 'syrup' | 'butter' | 'strawberry' | 'blueberry' | 'banana';

export const PANCAKE_TOPPINGS: PancakeToppingType[] = [
  'syrup',
  'butter',
  'strawberry',
  'blueberry',
  'banana'
];

export interface PlacedPancakeTopping {
  type: 'strawberry' | 'blueberry' | 'banana';
  nx: number;
  ny: number;
  rot: number;
  bounce: number;
}

export class PancakeState {
  public pancakesCooked = 0;
  public hasSyrup = false;
  public hasButter = false;
  public toppings: PlacedPancakeTopping[] = [];

  public reset(): void {
    this.pancakesCooked = 0;
    this.hasSyrup = false;
    this.hasButter = false;
    this.toppings = [];
  }
}
