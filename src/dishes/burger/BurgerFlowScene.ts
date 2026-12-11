import { IdleHint } from '../../engine/hint';
import { ParticleSystem } from '../../engine/particles';
import { Viewport } from '../../engine/viewport';
import { DishFlowScene } from '../shared/DishFlowScene';
import { GenericChopStep } from '../shared/GenericChopStep';
import { drawBurgerIngredientSlice, drawBurgerIngredientWhole } from './burgerRenderer';
import { BurgerState } from './burgerState';
import { BurgerEatStep, BurgerStackStep, FryPattyStep } from './BurgerSteps';

export function createBurgerScene(
  viewport: Viewport,
  particles: ParticleSystem,
  hint: IdleHint,
  onGoHome: () => void
): DishFlowScene {
  const state = new BurgerState();

  return new DishFlowScene(viewport, particles, hint, onGoHome, (restart, goHome) => {
    state.reset();

    const chopStep = new GenericChopStep({
      items: [
        {
          id: 'tomato',
          particleColors: ['#EF473A', '#FF7A6B'],
          drawWhole: (ctx, x, y, s) => drawBurgerIngredientWhole(ctx, 'tomato', x, y, s),
          drawSlice: (ctx, x, y, s, r) => drawBurgerIngredientSlice(ctx, 'tomato', x, y, s, r)
        },
        {
          id: 'lettuce',
          particleColors: ['#6BCB54', '#A8E6CF'],
          drawWhole: (ctx, x, y, s) => drawBurgerIngredientWhole(ctx, 'lettuce', x, y, s),
          drawSlice: (ctx, x, y, s, r) => drawBurgerIngredientSlice(ctx, 'lettuce', x, y, s, r)
        },
        {
          id: 'cheese',
          particleColors: ['#FFD15C', '#FFE28A'],
          drawWhole: (ctx, x, y, s) => drawBurgerIngredientWhole(ctx, 'cheese', x, y, s),
          drawSlice: (ctx, x, y, s, r) => drawBurgerIngredientSlice(ctx, 'cheese', x, y, s, r)
        },
        {
          id: 'pickle',
          particleColors: ['#62B249', '#B7E4C7'],
          drawWhole: (ctx, x, y, s) => drawBurgerIngredientWhole(ctx, 'pickle', x, y, s),
          drawSlice: (ctx, x, y, s, r) => drawBurgerIngredientSlice(ctx, 'pickle', x, y, s, r)
        }
      ]
    });

    return [
      new FryPattyStep(state),
      chopStep,
      new BurgerStackStep(state),
      new BurgerEatStep(state, restart, goHome)
    ];
  });
}
