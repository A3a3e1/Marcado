import { IdleHint } from '../../engine/hint';
import { ParticleSystem } from '../../engine/particles';
import { Viewport } from '../../engine/viewport';
import { DishFlowScene } from '../shared/DishFlowScene';
import { MixStep } from '../shared/MixStep';
import { CakeState } from './cakeState';
import { CakeBakeStep, CakeDecorateStep, CakeEatStep, CakeFrostStep } from './CakeSteps';

export function createCakeScene(
  viewport: Viewport,
  particles: ParticleSystem,
  hint: IdleHint,
  onGoHome: () => void
): DishFlowScene {
  const state = new CakeState();

  return new DishFlowScene(viewport, particles, hint, onGoHome, (restart, goHome) => {
    state.reset();
    return [
      new MixStep({
        batterColorStart: '#FFF5DC',
        batterColorEnd: '#FFE39E',
        rimColor: '#FF8FAB'
      }),
      new CakeBakeStep(state),
      new CakeFrostStep(state),
      new CakeDecorateStep(state),
      new CakeEatStep(state, restart, goHome)
    ];
  });
}
