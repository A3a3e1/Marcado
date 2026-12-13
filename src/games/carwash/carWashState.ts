export type VehicleId = 'firetruck' | 'tractor' | 'police' | 'dumptruck';

export const VEHICLE_LIST: VehicleId[] = ['firetruck', 'tractor', 'police', 'dumptruck'];

export interface MudSpot {
  ox: number;
  oy: number;
  r: number;
  clean: number; // 0 = muddy, 1 = completely washed
}

export interface FoamPuff {
  ox: number;
  oy: number;
  r: number;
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
      { ox: -165, oy: 12, r: 30, clean: 0 },
      { ox: -135, oy: 48, r: 28, clean: 0 },
      { ox: -120, oy: -18, r: 32, clean: 0 },
      { ox: -80, oy: -48, r: 28, clean: 0 },
      { ox: -72, oy: 18, r: 34, clean: 0 },
      { ox: -32, oy: 56, r: 32, clean: 0 },
      { ox: -18, oy: -24, r: 34, clean: 0 },
      { ox: 8, oy: -70, r: 26, clean: 0 },
      { ox: 28, oy: 14, r: 36, clean: 0 },
      { ox: 52, oy: -42, r: 30, clean: 0 },
      { ox: 74, oy: 56, r: 30, clean: 0 },
      { ox: 105, oy: -6, r: 34, clean: 0 },
      { ox: 122, oy: -50, r: 28, clean: 0 },
      { ox: 132, oy: 46, r: 32, clean: 0 },
      { ox: 165, oy: 8, r: 28, clean: 0 },
      { ox: -112, oy: 64, r: 26, clean: 0 }
    ];
  }
}
