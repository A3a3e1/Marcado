import { IdleHint } from '../../engine/hint';
import { InputListener, PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { PizzaState } from './pizzaState';

export interface StepContext {
  state: PizzaState;
  particles: ParticleSystem;
  hint: IdleHint;
  advance: () => void;
}

export interface PizzaStep extends InputListener {
  enter(ctx: StepContext): void;
  exit(): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  isReadyToAdvance(): boolean;
  getNextButtonIcon?(): 'arrow' | 'oven';
  onPointerDown(p: PointerState): void;
  onPointerMove(p: PointerState): void;
  onPointerUp(p: PointerState): void;
}
