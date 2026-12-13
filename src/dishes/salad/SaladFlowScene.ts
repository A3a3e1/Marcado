import { IdleHint } from '../../engine/hint';
import { ParticleSystem } from '../../engine/particles';
import { getSprite } from '../../engine/sprites';
import { Viewport } from '../../engine/viewport';
import { drawBorschtVeggieSlice, drawBorschtVeggieWhole } from '../borscht/borschtRenderer';
import { drawBurgerIngredientWhole } from '../burger/burgerRenderer';
import { drawSlicedIngredient, drawWholeIngredient } from '../pizza/pizzaRenderer';
import { DishFlowScene } from '../shared/DishFlowScene';
import { GenericChopStep } from '../shared/GenericChopStep';
import { SaladState } from './saladState';
import { SaladBowlStep, SaladEatStep, SaladTossStep } from './SaladSteps';

export function createSaladScene(
  viewport: Viewport,
  particles: ParticleSystem,
  hint: IdleHint,
  onGoHome: () => void
): DishFlowScene {
  const state = new SaladState();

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
          id: 'cabbage',
          particleColors: ['#95D5B2', '#52B788'],
          drawWhole: (ctx, x, y, s) => drawBorschtVeggieWhole(ctx, 'cabbage', x, y, s),
          drawSlice: (ctx, x, y, s, rot) => drawBorschtVeggieSlice(ctx, 'cabbage', x, y, s, rot)
        },
        {
          id: 'carrot',
          particleColors: ['#FF7B00', '#FFB703'],
          drawWhole: (ctx, x, y, s) => drawBorschtVeggieWhole(ctx, 'carrot', x, y, s),
          drawSlice: (ctx, x, y, s, rot) => drawBorschtVeggieSlice(ctx, 'carrot', x, y, s, rot)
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
        },
        {
          id: 'olive',
          particleColors: ['#2D3142', '#7D8296'],
          drawWhole: (ctx, x, y, s) => drawWholeIngredient(ctx, 'olive', x, y, s),
          drawSlice: (ctx, x, y, s, rot) => drawSlicedIngredient(ctx, 'olive', x, y, s, rot)
        }
      ]
    });

    return [
      chopStep,
      new SaladBowlStep(state),
      new SaladTossStep(state),
      new SaladEatStep(state, restart, goHome)
    ];
  });
}
