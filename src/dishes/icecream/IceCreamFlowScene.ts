import { IdleHint } from '../../engine/hint';
import { ParticleSystem } from '../../engine/particles';
import { Viewport } from '../../engine/viewport';
import { DishFlowScene } from '../shared/DishFlowScene';
import { IceCreamState } from './iceCreamState';
import { ConePickStep, IceCreamEatStep, IceCreamTopStep, ScoopStep } from './IceCreamSteps';

export function createIceCreamScene(
  viewport: Viewport,
  particles: ParticleSystem,
  hint: IdleHint,
  onGoHome: () => void
): DishFlowScene {
  const state = new IceCreamState();

  return new DishFlowScene(viewport, particles, hint, onGoHome, (restart, goHome) => {
    state.reset();
    return [
      new ConePickStep(state),
      new ScoopStep(state),
      new IceCreamTopStep(state),
      new IceCreamEatStep(state, restart, goHome)
    ];
  });
}
