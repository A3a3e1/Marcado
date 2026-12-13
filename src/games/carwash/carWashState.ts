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
      { ox: -135, oy: 18, r: 34, clean: 0 },
      { ox: -80, oy: -25, r: 30, clean: 0 },
      { ox: -40, oy: 36, r: 36, clean: 0 },
      { ox: 12, oy: -18, r: 32, clean: 0 },
      { ox: 55, oy: 32, r: 34, clean: 0 },
      { ox: 115, oy: -12, r: 32, clean: 0 },
      { ox: 155, oy: 35, r: 30, clean: 0 },
      { ox: -105, oy: 52, r: 28, clean: 0 },
      { ox: 0, oy: -62, r: 28, clean: 0 },
      { ox: 92, oy: 52, r: 30, clean: 0 }
    ];
  }
}
