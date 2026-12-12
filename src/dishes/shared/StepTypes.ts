import { IdleHint } from '../../engine/hint';
import { InputListener, PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';

export interface FlowContext {
  particles: ParticleSystem;
  hint: IdleHint;
  advance: () => void;
}

export interface DishStep extends InputListener {
  enter(ctx: FlowContext): void;
  exit(): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  isReadyToAdvance(): boolean;
  getNextButtonIcon?(): 'arrow' | 'oven';
  /** Optional hook before advancing; return true to handle transition asynchronously and call done(). */
  onBeforeAdvance?(done: () => void): boolean;
  onPointerDown(p: PointerState): void;
  onPointerMove(p: PointerState): void;
  onPointerUp(p: PointerState): void;
}
