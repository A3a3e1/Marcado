export type SandwichLayerType =
  | 'cheese'
  | 'pepperoni'
  | 'tomato'
  | 'lettuce'
  | 'pickle'
  | 'olive';

export const SANDWICH_LAYERS: SandwichLayerType[] = [
  'cheese',
  'pepperoni',
  'tomato',
  'lettuce',
  'pickle',
  'olive'
];

export interface PlacedSandwichLayer {
  type: SandwichLayerType;
  bounce: number;
}

export class SandwichState {
  public toasted = false;
  public layers: PlacedSandwichLayer[] = [];

  public reset(): void {
    this.toasted = false;
    this.layers = [];
  }
}
