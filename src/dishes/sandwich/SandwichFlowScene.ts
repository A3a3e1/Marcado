import { IdleHint } from '../../engine/hint';
import { ParticleSystem } from '../../engine/particles';
import { getSprite } from '../../engine/sprites';
import { Viewport } from '../../engine/viewport';
import { drawBurgerIngredientWhole } from '../burger/burgerRenderer';
import { drawSlicedIngredient, drawWholeIngredient } from '../pizza/pizzaRenderer';
import { DishFlowScene } from '../shared/DishFlowScene';
import { GenericChopStep } from '../shared/GenericChopStep';
import { SandwichState } from './sandwichState';
import { SandwichEatStep, SandwichStackStep, ToastBreadStep } from './SandwichSteps';

export function createSandwichScene(
  viewport: Viewport,
  particles: ParticleSystem,
  hint: IdleHint,
  onGoHome: () => void
): DishFlowScene {
  const state = new SandwichState();

  return new DishFlowScene(viewport, particles, hint, onGoHome, (restart, goHome) => {
    state.reset();

    const chopStep = new GenericChopStep({
      items: [
        {
          id: 'tomato',
          particleColors: ['#EF473A', '#FF7A6B'],
          drawWhole: (ctx, x, y, s) => drawWholeIngredient(ctx, 'tomato', x, y, s),
          drawSlice: (ctx, x, y, s, rot) => drawSlicedIngredient(ctx, 'tomato', x, y, s, rot)
        },
        {
          id: 'cheese',
          particleColors: ['#FFD15C', '#FFE28A'],
          drawWhole: (ctx, x, y, s) => drawWholeIngredient(ctx, 'cheese', x, y, s),
          drawSlice: (ctx, x, y, s, rot) => drawSlicedIngredient(ctx, 'cheese', x, y, s, rot)
        },
        {
          id: 'pepperoni',
          particleColors: ['#D83B2E', '#F7C9B6'],
          drawWhole: (ctx, x, y, s) => drawWholeIngredient(ctx, 'pepperoni', x, y, s),
          drawSlice: (ctx, x, y, s, rot) => drawSlicedIngredient(ctx, 'pepperoni', x, y, s, rot)
        },
        {
          id: 'pickle',
          particleColors: ['#62B249', '#B7E4C7'],
          drawWhole: (ctx, x, y, s) => drawBurgerIngredientWhole(ctx, 'pickle', x, y, s),
          drawSlice: (ctx, x, y, s, rot) => {
            const spr = getSprite('ing-pickle');
            if (spr) {
              ctx.save();
              ctx.translate(x, y);
              ctx.rotate(rot);
              ctx.scale(s, s);
              ctx.drawImage(spr, -23, -23, 46, 46);
              ctx.restore();
            } else {
              drawBurgerIngredientWhole(ctx, 'pickle', x, y, s * 0.6);
            }
          }
        }
      ]
    });

    return [
      new ToastBreadStep(state),
      chopStep,
      new SandwichStackStep(state),
      new SandwichEatStep(state, restart, goHome)
    ];
  });
}
