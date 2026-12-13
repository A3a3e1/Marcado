export type VehicleId = 'firetruck' | 'tractor' | 'police' | 'dumptruck';

export const VEHICLE_LIST: VehicleId[] = ['firetruck', 'tractor', 'police', 'dumptruck'];

export interface MudSpot {
  ox: number;
  oy: number;
  r: number;
  rot: number;
  clean: number; // 0 = muddy, 1 = completely washed
}

export interface FoamPuff {
  ox: number;
  oy: number;
  r: number;
  rot: number;
  rinsed: number; // 0 = foamy, 1 = rinsed away
}

export class CarWashState {
  public vehicleId: VehicleId = 'firetruck';
  public mudSpots: MudSpot[] = [];
  public foamPuffs: FoamPuff[] = [];

  public reset(vehicleId: VehicleId = 'firetruck'): void {
    this.vehicleId = vehicleId;
    this.foamPuffs = [];
    this.mudSpots = [
      { ox: -145, oy: 6, r: 30, rot: 0.25, clean: 0 },
      { ox: -125, oy: 42, r: 28, rot: -0.6, clean: 0 },
      { ox: -112, oy: -24, r: 32, rot: 1.1, clean: 0 },
      { ox: -78, oy: -52, r: 28, rot: -1.3, clean: 0 },
      { ox: -68, oy: 12, r: 34, rot: 0.75, clean: 0 },
      { ox: -30, oy: 46, r: 32, rot: -0.3, clean: 0 },
      { ox: -14, oy: -26, r: 34, rot: 2.1, clean: 0 },
      { ox: 12, oy: -64, r: 26, rot: 0.5, clean: 0 },
      { ox: 28, oy: 10, r: 36, rot: -1.8, clean: 0 },
      { ox: 52, oy: -42, r: 30, rot: 1.4, clean: 0 },
      { ox: 74, oy: 44, r: 30, rot: -0.9, clean: 0 },
      { ox: 102, oy: -12, r: 34, rot: 2.6, clean: 0 },
      { ox: 118, oy: -48, r: 28, rot: -2.2, clean: 0 },
      { ox: 128, oy: 36, r: 30, rot: 0.4, clean: 0 },
      { ox: 145, oy: 2, r: 28, rot: -1.1, clean: 0 },
      { ox: -98, oy: 48, r: 26, rot: 1.7, clean: 0 }
    ];
  }
}
