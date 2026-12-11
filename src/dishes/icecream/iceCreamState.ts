export type ConeType = 'waffle' | 'choco' | 'cup';
export type ScoopFlavor = 'strawberry' | 'vanilla' | 'chocolate' | 'mint' | 'mango';
export type IceToppingType = 'syrup' | 'cherry' | 'sprinkles' | 'wafer' | 'marshmallow';

export const CONE_TYPES: ConeType[] = ['waffle', 'choco', 'cup'];
export const SCOOP_FLAVORS: ScoopFlavor[] = [
  'strawberry',
  'vanilla',
  'chocolate',
  'mint',
  'mango'
];
export const ICE_TOPPINGS: IceToppingType[] = [
  'syrup',
  'cherry',
  'sprinkles',
  'wafer',
  'marshmallow'
];

export interface PlacedScoop {
  flavor: ScoopFlavor;
  bounce: number;
}

export interface PlacedIceTopping {
  type: Exclude<IceToppingType, 'syrup'>;
  nx: number;
  ny: number;
  bounce: number;
}

export class IceCreamState {
  public coneType: ConeType = 'waffle';
  public scoops: PlacedScoop[] = [];
  public hasSyrup = false;
  public toppings: PlacedIceTopping[] = [];

  public reset(): void {
    this.coneType = 'waffle';
    this.scoops = [];
    this.hasSyrup = false;
    this.toppings = [];
  }
}

export function getScoopColors(flavor: ScoopFlavor): { main: string; shade: string } {
  switch (flavor) {
    case 'strawberry':
      return { main: '#FF8FAB', shade: '#FB6F92' };
    case 'vanilla':
      return { main: '#FFF5CC', shade: '#F4DF9B' };
    case 'chocolate':
      return { main: '#8D5B4C', shade: '#633A2E' };
    case 'mint':
      return { main: '#8CE0B8', shade: '#52B788' };
    case 'mango':
      return { main: '#FFB703', shade: '#E59400' };
  }
}
