export type AnimalKind =
  | 'teddy'
  | 'bunny'
  | 'cat'
  | 'duck'
  | 'frog'
  | 'puppy'
  | 'fox'
  | 'owl';

export type VehicleHiderKind =
  | 'firetruck'
  | 'tractor'
  | 'police'
  | 'dumptruck'
  | 'rocket'
  | 'train';

export type HiderKind = AnimalKind | VehicleHiderKind;

export type SpotKind =
  | 'bush'
  | 'tree'
  | 'gift'
  | 'hay'
  | 'tent'
  | 'flowers'
  | 'mushroom'
  | 'basket';

export type HideSeekMode = 'classic' | 'night' | 'double' | 'vehicles';

export type DecoyKind = 'butterfly' | 'ladybug' | 'apple' | 'bird' | 'firefly';

export type RoundPhase =
  | 'mode_pick'
  | 'intro'
  | 'hiding'
  | 'pre_shuffle'
  | 'shuffling'
  | 'searching'
  | 'round_clear'
  | 'celebrate';

export interface HidingSpot {
  id: number;
  kind: SpotKind;
  x: number;
  y: number;
  r: number;
  checked: boolean;
  shakeAnim: number;
  peekLevel: number; // 0 = hidden, 1 = half-peek, 2 = found/revealed
  occupant: HiderKind | null;
  isTarget: boolean;
  found: boolean;
  litGlow: number;
  clueSoundCooldown: number;
}

export interface ShuffleMove {
  spotIdx: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  arcDir: number;
}

export interface DecoyEntity {
  kind: DecoyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  phase: number;
}

export interface CelebrateFriend {
  hider: HiderKind;
  x: number;
  y: number;
  bounce: number;
  phase: number;
}

export interface ModeCardSpec {
  id: HideSeekMode;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
  stars: number;
}

export const ALL_ANIMALS: AnimalKind[] = [
  'teddy',
  'bunny',
  'cat',
  'duck',
  'frog',
  'puppy',
  'fox',
  'owl'
];

export const ALL_VEHICLES: VehicleHiderKind[] = [
  'firetruck',
  'tractor',
  'police',
  'dumptruck',
  'rocket',
  'train'
];

export const ALL_SPOTS: SpotKind[] = [
  'bush',
  'tree',
  'gift',
  'hay',
  'tent',
  'flowers',
  'mushroom',
  'basket'
];

export const HIDER_COLORS: Record<HiderKind, string> = {
  teddy: '#C9854B',
  bunny: '#F48FB1',
  cat: '#FFAB40',
  duck: '#FFD54F',
  frog: '#66BB6A',
  puppy: '#E6A756',
  fox: '#FF7043',
  owl: '#8D6E63',
  firetruck: '#EF5350',
  tractor: '#66BB6A',
  police: '#42A5F5',
  dumptruck: '#FFCA28',
  rocket: '#E53935',
  train: '#26A69A'
};

export const MODE_CARDS: ModeCardSpec[] = [
  { id: 'classic', x: 410, y: 235, w: 390, h: 215, bg: '#F2FAED', border: '#66BB6A', stars: 1 },
  { id: 'night', x: 870, y: 235, w: 390, h: 215, bg: '#EFF3FF', border: '#5C6BC0', stars: 2 },
  { id: 'double', x: 410, y: 475, w: 390, h: 215, bg: '#FFF7EA', border: '#FF9800', stars: 2 },
  { id: 'vehicles', x: 870, y: 475, w: 390, h: 215, bg: '#FFF1F0', border: '#EF5350', stars: 3 }
];

export function isVehicleHider(hider: HiderKind): hider is VehicleHiderKind {
  return (ALL_VEHICLES as string[]).includes(hider);
}
