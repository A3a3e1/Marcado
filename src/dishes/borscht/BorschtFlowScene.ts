import { IdleHint } from '../../engine/hint';
import { ParticleSystem } from '../../engine/particles';
import { Viewport } from '../../engine/viewport';
import { DishFlowScene } from '../shared/DishFlowScene';
import { GenericChopStep } from '../shared/GenericChopStep';
import { drawBorschtVeggieSlice, drawBorschtVeggieWhole } from './borschtRenderer';
import { BORSCHT_VEGGIES, BorschtState, BorschtVeggieType } from './borschtState';
import { BorschtEatStep, BorschtPotStep, BorschtStirStep } from './BorschtSteps';

const VEGGIE_COLORS: Record<BorschtVeggieType, string[]> = {
  beet: ['#A4133C', '#FF758F'],
  carrot: ['#FF7B00', '#FFB703'],
  potato: ['#FCE19C', '#D9A76A'],
  cabbage: ['#95D5B2', '#52B788'],
  tomato: ['#EF473A', '#FF7A6B']
};

export function createBorschtScene(
  viewport: Viewport,
  particles: ParticleSystem,
  hint: IdleHint,
  onGoHome: () => void
): DishFlowScene {
  const state = new BorschtState();

  return new DishFlowScene(viewport, particles, hint, onGoHome, (restart, goHome) => {
    state.reset();

    const chopStep = new GenericChopStep({
      items: BORSCHT_VEGGIES.map((type) => ({
        id: type,
        particleColors: VEGGIE_COLORS[type],
        drawWhole: (ctx, x, y, s) => drawBorschtVeggieWhole(ctx, type, x, y, s),
        drawSlice: (ctx, x, y, s, rot) => drawBorschtVeggieSlice(ctx, type, x, y, s, rot)
      }))
    });

    return [
      chopStep,
      new BorschtPotStep(state),
      new BorschtStirStep(state),
      new BorschtEatStep(state, restart, goHome)
    ];
  });
}
