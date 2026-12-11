import { IdleHint } from '../../engine/hint';
import { ParticleSystem } from '../../engine/particles';
import { Viewport } from '../../engine/viewport';
import { DishFlowScene } from '../shared/DishFlowScene';
import { MixStep } from '../shared/MixStep';
import { PancakeState } from './pancakeState';
import { PancakeEatStep, PancakeFryStep, PancakeTopStep } from './PancakeSteps';

export function createPancakeScene(
  viewport: Viewport,
  particles: ParticleSystem,
  hint: IdleHint,
  onGoHome: () => void
): DishFlowScene {
  const state = new PancakeState();

  return new DishFlowScene(viewport, particles, hint, onGoHome, (restart, goHome) => {
    state.reset();
    return [
      new MixStep({
        batterColorStart: '#FFF9E6',
        batterColorEnd: '#FFE082',
        rimColor: '#F59E0B'
      }),
      new PancakeFryStep(state),
      new PancakeTopStep(state),
      new PancakeEatStep(state, restart, goHome)
    ];
  });
}
